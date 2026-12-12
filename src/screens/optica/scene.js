/* SPDX-License-Identifier: MIT */
import {
  T,
  uniforms,
  put,
  sceneQuad,
  lightField,
  mesh,
  lit,
  mount,
  pose,
  V,
  join,
} from '../../shared/prism/objects.js';
import { build } from './barrel.js';

export function create(ctx) {
  const { scene } = ctx;
  const U = uniforms({ bench: 0, spread: 0, macro: 0 });
  sceneQuad(
    scene,
    `uniform float bench,spread,macro;
 void main(){vec3 D=normalize(ray);vec3 C=mix(vec3(.66,.736,.827),vec3(.969,.988,1.),st.y);
    if(D.y<-.001&&cameraPosition.y> -2.7){
     vec3 p=cameraPosition+D*(-2.6-cameraPosition.y)/D.y;
     float d=length(vec2(p.x*.23,p.z*.72));
     float sh=.49*exp(-d*d*.64)+.32*exp(-d*d*2.2);
     C*=1.-(1.-macro)*sh;
    }
    vec3 dark=vec3(.009,.021,.043)+vec3(.014,.024,.042)*sin(st.y*3.14);
    gl_FragColor=vec4(mix(C,dark,bench),1.);
 }`,
    U,
  );
  Object.assign(ctx.settings, {
    exposure: 1.11,
    bloom: 0.104,
    threshold: 1.06,
    vignette: 0.33,
    ao: 0.88,
    grain: 0.28,
  });
  lightField(scene, true);
  scene.environmentIntensity = 1.04;
  scene.add(new T.HemisphereLight(0xffffff, 0xd6dfff, 1.48));
  const key = new T.DirectionalLight(0xffffff, 3.15);
  key.position.set(-4, 7, 5);
  scene.add(key);
  const rim = new T.DirectionalLight(0xffebe3, 3.78);
  rim.position.set(3, 3, -5);
  scene.add(rim);
  const { root, cells, iris, update } = build(ctx);
  const pathGroup = mount(scene);

  const teal = lit(0x48eaff, 1.84),
    amber = lit(0xff6531, 1.31);
  const traces = Array.from({ length: 25 }, (_, i) =>
    mesh(pathGroup, new T.BufferGeometry(), teal, 0, 0, 0, false),
  );
  const plane = mesh(
    pathGroup,
    new T.PlaneGeometry(3.69, 3.69),
    new T.MeshBasicMaterial({
      color: 0xa9e4ee,
      transparent: true,
      opacity: 0.157,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    5.2,
    0,
    0,
    false,
  );
  plane.rotation.y = 1.57;
  let spread = 0,
    last = '';
  return {
    camera(s, m) {
      return [
        pose([-9.93, 3.65, 12.68], [0, 0, 0], 35),
        pose([-7.3, 4.6, 16.32 + s.split * 0.215], [0, 0, 0], 34),
        pose([-9, 1.12, 0.85], [0, 0, 0], 42),
        pose([5.11, 1.87, 27.76], [0.24, 0, 0], 33),
        pose([-12.14, 1.99, 2.5], [-3.1, 0, 0], 42),
      ][s.view];
    },
    limits: () => [-1.4, 1.4],
    dissolve: (a, b) => a > 1 || b > 1,
    fit: (s, m, a) =>
      s.compact
        ? Math.max(1, Math.min(s.view === 2 || s.view === 4 ? 1.58 : 2.58, 1.19 / a))
        : Math.max(1, 1.64 / a),
    frame(s, m, dt) {
      const target = s.view === 1 ? s.split / 31 : 0;
      spread +=
        s.paused || Math.abs(target - spread) < 0.003
          ? target - spread
          : (target - spread) * (1 - Math.exp(-4.63 * dt));
      update(s, m, spread);
      const bench = s.view === 3;
      put(U, { bench: +bench, macro: +(s.view > 1), spread });
      pathGroup.visible = bench;
      root.rotation.x = s.view === 3 ? 0 : 0.072 * Math.sin(s.t * 0.51);
      ctx.settings.bloom = bench ? 0.335 : 0.087;
      if (!bench) return;
      const status = [s.tilt, m.aperture].join('/');
      if (status === last) return;
      last = status;
      traces.forEach((tr, i) => {
        const info = m.rays[i],
          pts = info.pts.map(V);
        const segments = [];
        for (let j = 1; j < pts.length; j++) {
          const delta = pts[j].clone().sub(pts[j - 1]);
          const r = info.blocked ? 0.006 : 0.012;
          const g = new T.CylinderGeometry(r, r, delta.length(), 5, 1, true);
          g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V([0, 1, 0]), delta.normalize()));
          const point = pts[j]
            .clone()
            .add(pts[j - 1])
            .multiplyScalar(0.5);
          g.translate(...point.toArray());
          segments.push(g);
        }
        tr.geometry.dispose();
        tr.geometry = join(segments);
        tr.material = info.blocked ? amber : teal;
      });
    },
    pick(ray, s) {
      if (s.view > 1) return;
      for (const [object, cmd] of [
        [iris, 'view:2'],
        [cells[0], 'view:4'],
        [cells[5], 'view:3'],
      ]) {
        if (ray.intersectObject(object, true).length) return cmd;
      }
      if (ray.intersectObject(root, true).length) return s.view === 0 ? 'view:1' : 'view:0';
    },
  };
}

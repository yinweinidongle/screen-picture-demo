/* SPDX-License-Identifier: MIT */
import {
  T,
  uniforms,
  put,
  noise,
  sceneQuad,
  lightField,
  mount,
  mesh,
  metal,
  keyLight,
  lathe,
  tau,
} from '../../shared/prism/objects.js';
import { pieces } from './ceramic.js';
import { vertex, fragment, motif } from './glaze.js';

export function create(ctx) {
  const { scene } = ctx;
  const root = mount(scene);
  const U = uniforms({ clock: 0, angle: 0, paint: motif(), polish: 1, dye: 0, scan: 0, match: 1 });
  const all = pieces().map((p) => {
    const geo = new T.BufferGeometry();
    for (const [key, arr, itemSize] of [
      ['position', p.coords, 3],
      ['normal', p.normals, 3],
      ['uv', p.uv, 2],
      ['edge', p.mask, 2],
    ]) {
      geo.setAttribute(key, new T.Float32BufferAttribute(arr, itemSize));
    }
    const m = mesh(
      root,
      geo,
      new T.ShaderMaterial({
        uniforms: { ...U, picked: { value: 0 } },
        side: T.DoubleSide,
        vertexShader: vertex,
        fragmentShader: fragment,
      }),
    );
    m.userData.piece = p.i;
    return { mesh: m, info: { i: p.i, dir: p.dir, center: p.center, az: p.az } };
  });
  lightField(scene, true);
  const plinth = mount(scene);
  mesh(
    plinth,
    lathe(
      [
        [0.01, -3.32],
        [2.47, -3.32],
        [2.47, -3.1],
        [2.34, -3.07],
        [2.33, -2.958],
        [2.23, -2.91],
        [2.23, -2.862],
        [2.16, -2.783],
        [0.008, -2.783],
      ],
      128,
    ),
    metal(0x362318, 0.26, 0.35),
  );
  for (const [r, y] of [
    [2.344, -3.043],
    [2.467, -3.219],
    [2.236, -2.885],
  ])
    mesh(
      plinth,
      new T.TorusGeometry(r, 0.019, 8, 124),
      metal(0xc38d4b, 0.72, 0.31),
      0,
      y,
      0,
    ).rotation.x = tau / 4;
  mesh(
    root,
    new T.CylinderGeometry(0.86, 0.854, 0.087, 88),
    metal(0x184640, 0.13, 0.35),
    0,
    -2.759,
  );
  const cap = mesh(
    root,
    new T.TorusGeometry(0.757, 0.056, 12, 120),
    metal(0xb7894b, 0.79, 0.246),
    0,
    2.79,
  );
  cap.rotation.x = tau / 4;
  const sun = keyLight(ctx, {
    pos: [-6, 7, 3.5],
    target: [0, 0, 0],
    radius: 0,
    color: 0xffd19e,
    strength: 3.44,
  });
  scene.add(new T.HemisphereLight(0xffeabd, 0x97714d, 0.594));
  sceneQuad(
    scene,
    noise +
      `void main(){
    vec2 p=st-vec2(.5,.53);p.x*=1.52;
    float falloff=exp(-dot(p,p)*4.96);
    float floor=1.-smoothstep(.034,.34,st.y);
    float dust=fb2(st*5.77);
    vec3 body=mix(vec3(.008,.005,.0032),vec3(.16,.086,.037),falloff*(.74+.41*dust));
    body+=vec3(.086,.059,.028)*pow(st.y,2.)*exp(-54.*pow(abs(p.x+.053-.326*p.y),2.))*dust;
    body+=floor*vec3(.032,.027,.021)*dust;
    gl_FragColor=vec4(body,1.);
 }`,
  );
  Object.assign(ctx.settings, {
    exposure: 1.12,
    bloom: 0.22,
    threshold: 0.86,
    grain: 1,
    ao: 1.32,
    vignette: 1.14,
  });
  let split = 0;
  return {
    camera(s, m) {
      const item = all[s.index].info;
      return [
        [0, -0.17, 0, 0.13 + 0.19 * Math.sin(s.t * 0.19), 0.168, 13.99, 34.4],
        [0, 0, 0, -0.23, 0.19, 14.98 + 1.7 * m.v, 38.4],
        [0, -0.16, 0, 0.241, 0.143, 14.1, 35.1],
        [...item.center, item.az, 0.095, 3.16, 35.4],
        [0, 0, 0, -0.43, 0.09, 13.44, 35],
      ][s.view];
    },
    limits: () => [-0.44, 1.37],
    dissolve: (a, b) => a === 3 || b === 3,
    fit: (s, m, a) =>
      s.compact ? Math.max(0.92, Math.min(1.45, (s.view === 1 ? 0.68 : 0.54) / a)) : 1,
    frame(s, m, dt) {
      const desired = s.view === 1 ? m.v : 0;
      split +=
        s.paused || Math.abs(split - desired) < 0.001
          ? desired - split
          : (desired - split) * (1 - Math.exp(-dt * 4.22));
      const a = (s.keyLight * Math.PI) / 180;
      put(U, {
        angle: a,
        polish: s.polish / 100,
        dye: s.hue,
        clock: s.t,
        scan: +(s.view === 4),
        match: +s.gold,
      });
      sun.position.set(6 * Math.sin(a), 7, 6 * Math.cos(a));
      cap.visible = plinth.visible = s.view !== 1 && s.view !== 3;
      for (const { mesh: m, info: p } of all) {
        const chosen = p.i === s.index;
        const open = s.view === 2 && s.gaps.includes(p.i);
        m.visible = !open;
        const spread = split * (chosen ? 1.45 : 1);
        m.position.set(...p.dir).multiplyScalar(spread * 1.19);
        m.rotation.set(
          0.104 * Math.sin(p.az) * split,
          0.052 * Math.sin(p.i) * split,
          0.182 * Math.cos(p.az - 0.7) * split,
        );
        m.material.uniforms.picked.value = +(s.view === 1 && chosen);
      }
    },
    pick(ray, s) {
      const hit = ray.intersectObjects(
        all.filter((o) => o.mesh.visible).map((o) => o.mesh),
        false,
      )[0];
      if (hit) return 'piece:' + hit.object.userData.piece;
    },
  };
}

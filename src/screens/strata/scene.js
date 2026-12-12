/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, metal, lit } from '../../shared/voyage/fabric.js';
import { lightField, keyLight } from '../../shared/voyage/atmosphere.js';
import { mix } from '../../shared/voyage/math.js';
import { formation } from './formation.js';
import { surface } from './surface.js';
import { adits } from './tunnels.js';
import { X, Z, levels, points } from './geology.js';
function plinth(ctx) {
  const root = mount(ctx.scene);
  const b = ctx.fabric.batch(root, false);
  b.box(0, -53, 0, X * 2 + 4, 1.95, Z * 2 + 4, metal(0x242831));
  b.box(0, -54.54, 0, X * 2 + 0.33, 1.41, Z * 2 + 0.33, metal(0x131820));
  const line = lit(0xff933e, 1.47);
  for (let i = -65; i <= 65; i += 2.5) {
    b.box(i, -51.89, 43.27, 0.077, 0.071, i % 10 ? 0.62 : 1.56, line);
  }
  for (const a of [-1, 1]) {
    b.box(a * (X + 1.17), -51.98, 0, 0.065, 0.04, 85, line);
    b.box(0, -51.98, a * (Z + 1.06), 134, 0.04, 0.079, line);
  }
  b.flush();
  const ground = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec3 pos;void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 pos;
   void main(){
    vec2 cell=pos.xz*.1;
    vec2 n=abs(fract(cell-.5)-.5)/fwidth(cell);
    float grid=1.-smoothstep(.0,1.,min(n.x,n.y));
    float r=length(pos.xz);
    vec3 bg=vec3(.021,.023,.027)+vec3(.027,.023,.017)*exp(-length(pos.xz+vec2(45.,70.))*.007);
    bg+=vec3(.042,.042,.04)*grid*exp(-r*.007);
    bg*=.42+.58*smoothstep(48.,98.,r);
    gl_FragColor=vec4(bg,1.);
   }`,
  });
  const o = mesh(root, new T.PlaneGeometry(2950, 2950), ground, 0, -56.73, 0, false);
  o.rotation.x = -Math.PI / 2;
  return root;
}
export function create(ctx, s) {
  const { scene } = ctx;
  lightField(scene, true);
  scene.background = new T.Color(0x25272b);
  ctx.settings.exposure = 1.03;
  ctx.settings.bloom = 0.216;
  ctx.settings.ao = 1.32;
  scene.environmentIntensity = 0.34;
  keyLight(ctx, {
    pos: [-132, 131, 77],
    radius: 94,
    target: [0, -9, 0],
    normalBias: 0.083,
    strength: 2.21,
  });
  const hemi = new T.HemisphereLight(0xc6e4ff, 0xffb576, 0.93);
  scene.add(hemi);
  const rim = new T.DirectionalLight(0xff7539, 2.47);
  rim.position.set(34, 23, -73);
  scene.add(rim);
  const earth = formation(ctx),
    plant = surface(ctx),
    base = plinth(ctx),
    mine = adits(ctx);
  const plane = new T.Plane(new T.Vector3(0, 0, -1), 10.1);
  ctx.display.localClippingEnabled = true;
  const pointsToClip = [];
  for (const group of [plant, mine.root]) {
    group.traverse((o) => {
      if (o.isPoints) {
        const pos = o.geometry.getAttribute('position');
        const glow = o.geometry.getAttribute('lamp');
        const size = Array.from({ length: pos.count }, (_, i) => glow.getW(i));
        let last;
        pointsToClip.push(() => {
          if (plane.constant === last) return;
          last = plane.constant;
          const origin = o.getWorldPosition(new T.Vector3()).z;
          for (let i = 0; i < pos.count; i++)
            glow.setW(i, pos.getZ(i) + origin <= last ? size[i] : 0);
          glow.needsUpdate = true;
        });
      }
      if (o.isMesh && !o.material.isShaderMaterial) {
        o.material.clippingPlanes = [plane];
        o.material.clipShadows = true;
      }
    });
  }
  let heat = 0,
    phase = 0,
    time = s.t;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    dissolve: (from, to) => (from === 2 || from === 3) !== (to === 2 || to === 3),
    transition: 1.46,
    camera(s, m) {
      const yaw = 0.366 + 0.075 * Math.sin(s.t * 0.17);
      if (s.view === 1) return [0, 7, -2, 0.55 + Math.sin(s.t * 0.11) * 0.13, 0.418, 174, 39];
      if (s.view === 2)
        return [m.x - 4, m.level + 1.71, 8, 0.46 + 0.25 * Math.sin(s.t * 0.15), 0.119, 21, 40];
      if (s.view === 3) return [-1, -17, -1, -0.46, 0.297, 162, 40];
      if (s.view === 4) return [-2, -21, s.slice, 0.14, 0.112, 139, 38];
      return [0, -11, -1, yaw, 0.297, 224, 39];
    },
    limits: (s) => (s.view === 2 ? [-0.1, 0.33] : [0.046, 1.47]),
    clip: (s, m, p) => [Math.max(0.038, p[5] * 0.0012), 1750],
    pick(ray, s) {
      if (s.view === 2) return;
      if (ray.intersectObject(plant).length && plant.visible) return 'view:1';
      if (ray.intersectObject(mine.train).length) return 'view:2';
      const hit = ray.intersectObject(earth.root)[0];
      if (hit && hit.point.y < 0)
        return (
          'level:' +
          levels.reduce(
            (n, v, i) => (Math.abs(hit.point.y - v) < Math.abs(hit.point.y - levels[n]) ? i : n),
            0,
          )
        );
    },
    frame(s, m, dt) {
      const on = +(s.view === 4 || s.heat);
      heat = mix(heat, on, reduced.matches ? 1 : 1 - Math.exp(-dt * 5));
      if (Math.abs(heat - on) < 0.002) heat = on;
      const overview = s.view === 0 || s.view === 4;
      mine.root.visible = !overview || s.slice > 4.77;
      plane.constant = overview ? s.slice : 46;
      earth.root.visible = plant.visible = overview || s.view === 1;
      base.visible = s.view !== 2;
      earth.update(overview ? s.slice : Z, s.load, heat);
      phase += (s.t - time) * s.fan * 0.00089;
      time = s.t;
      s.gasTime = phase;
      mine.update(s, m);
      pointsToClip.forEach((fn) => fn());
      ctx.settings.exposure = s.view === 2 ? 0.91 : 1.04;
      rim.intensity = s.view === 2 ? 0.88 : 1.95;
      return heat !== on;
    },
    labels(s, m) {
      if (s.view === 1)
        return [
          { id: 'mill', at: [-14, 10.51, 5.94], cmd: 'view:0', name: '选矿厂' },
          { id: 'head', at: [35, 26.7, 6], cmd: 'view:3', name: '提升井 · 东', tone: 'gold' },
        ];
      if (s.view === 3)
        return [
          { id: 'in', name: '新风井', cmd: 'vent', at: [-42, 4, 6] },
          { id: 'out', name: '回风井', cmd: 'vent', at: [35, 4, 8], tone: 'gold' },
        ];
      if (s.view === 4)
        return points.map(([x, y], i) => ({
          id: 'load' + i,
          at: [x, y, s.slice + 1],
          name: 'P0' + (i + 1),
          sub: (m.readings[i] * 100).toFixed(0) + '%',
          cmd: 'probe:' + i,
          tone: 'gold',
        }));
      if (s.view === 0 && Math.abs(s.slice - 8) < 2.54)
        return [
          {
            id: 'train',
            at: [m.x, m.level + 3.75, 10],
            cmd: 'view:2',
            name: '矿车 07',
            tone: 'gold',
          },
        ];
      return [];
    },
  };
}

/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, canvasMap } from '../../shared/voyage/fabric.js';
import { outside } from '../../shared/voyage/atmosphere.js';
import { mix, pose, clamp, blendPose, seed, smooth } from '../../shared/voyage/math.js';
import { terminal, spot, mast } from './aerodrome.js';
import { plane } from './airliner.js';
function reflected(ctx) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { amount: { value: 1 } },
    vertexShader: `varying vec3 pos;void main(){vec4 v=modelMatrix*vec4(position,1.);pos=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}`,
    fragmentShader: `varying vec3 pos;uniform float amount;
 void main(){
   float z=abs(pos.z)-26.5;
   float col=abs(mod(pos.x+15.,30.)-15.);
   vec2 dir=normalize(cameraPosition.xz-pos.xz);
   vec2 dv=vec2(mod(pos.x+15.,30.)-15.,z*sign(pos.z));
   float l=dot(dv,dir);
   float w=length(dv-dir*l);
   float flicker=.66+.32*sin(pos.x*13.27+pos.z*18.6)*sin(pos.z*.99);
   float a=exp(-abs(l)*.192-abs(w)*3.6)*smoothstep(-.3,.5,l)*flicker;
   gl_FragColor=vec4(1.9,1.4,.76,amount*a);
 }`,
    blending: T.AdditiveBlending,
  });
  const o = mesh(ctx.scene, new T.PlaneGeometry(3600, 62), material, 0, 0.105, 0, false);
  o.rotation.x = -Math.PI / 2;
  return material.uniforms.amount;
}
// A short tyre-smoke trail stays in runway space after touchdown.
function contact(ctx) {
  const random = seed(984),
    pos = [],
    puffs = [];
  for (let i = 0; i < 165; i++) {
    const t = random() ** 2 * 1.23;
    pos.push(-872 + 76 * t, 0.1, (i % 2 ? -1 : 1) * 2.65);
    puffs.push(t, random() * 7 - 5, random() * 3, random() * 2 - 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('motion', new T.Float32BufferAttribute(puffs, 4));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { age: { value: 0 }, size: ctx.pixels },
    vertexShader: `attribute vec4 motion;uniform float age,size;varying float alpha;
     void main(){
      float t=age-motion.x;
      vec3 p=position+motion.yzw*t;
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;gl_PointSize=clamp(size*(.5+min(2.,t)*2.2)/max(.1,-eye.z),1.,135.);
      alpha=smoothstep(0.,.09,t)*exp(-t*1.34-motion.x*1.8)*.42;
    }`,
    fragmentShader: `varying float alpha;void main(){vec2 d=2.*gl_PointCoord-1.;gl_FragColor=vec4(vec3(.73,.79,.84),alpha*exp(-dot(d,d)*3.9));}`,
  });
  const smoke = new T.Points(geometry, material);
  smoke.frustumCulled = false;
  ctx.scene.add(smoke);
  return (s, m) => {
    smoke.visible = !!s.inbound && m.q > 24 && m.q < 31;
    material.uniforms.age.value = m.q - 24;
  };
}
export function create(ctx, s) {
  const air = outside(ctx, {
    style: 0.21,
    radius: 158,
    heading: -1.99,
    altitude: 0.082,
    density: 0.00091,
    center: [0, 0, -240],
  });
  const field = terminal(ctx),
    jet = plane(ctx),
    spec = reflected(ctx),
    smoke = contact(ctx);
  const map = canvasMap(256, 128, (c, w, h) => {
    c.scale(2, 1);
    const gradient = c.createRadialGradient(64, 64, 9, 64, 64, 64);
    gradient.addColorStop(0, '#060a10cb');
    gradient.addColorStop(0.62, '#04091278');
    gradient.addColorStop(1, '#00000000');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
  });
  const shade = mesh(
    ctx.scene,
    new T.PlaneGeometry(52, 28),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    0,
    0.114,
    0,
    false,
  );
  shade.rotation.x = -Math.PI * 0.5;
  let night = s.night ? 1 : 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dir = air.sun.position.clone().sub(air.sun.target.position);
  const cabinFill = new T.PointLight(0xb3d4ff, 0, 49, 1.69);
  cabinFill.position.set(12, 12, -11);
  jet.jet.add(cabinFill);
  function camera(s, m, aspect) {
    const dx = m.x,
      y = m.y + 4;
    const sway = 0.1 * Math.sin(0.161 * s.t) * (s.tour ? 1.5 : 1);
    if (s.view === 1) return [8, 14, -231, 0.39 + sway, 0.51, 614, 36];
    if (s.view === 2)
      return [spot[0] - 3 + (s.gate - 7) * 52, 5, spot[1], 0.67 + sway, 0.4, 74, 40];
    if (s.view === 3) {
      const eye = [mast[0], 62, mast[1] + 16.6],
        goal = [m.x, m.y + 4, 0];
      const dist = Math.hypot(...goal.map((p, i) => p - eye[i]));
      return pose(eye, goal, Math.max(1.63, Math.min(33, (aspect < 0.88 ? 5500 : 3450) / dist)));
    }
    if (s.view === 4) return pose([dx + 12.65, y + 1.18, 2.47], [dx - 1.53, y - 1.57, 8.04], 63);
    return [dx - 1.22, y + 0.44, 0, 1.04 + sway, 0.137 + sway * 0.39, 67.12, 36];
  }
  return {
    dissolve: (from, to) => from >= 3 || to >= 3,
    camera,
    fit: (s, m, a) =>
      s.view >= 3 ? 1 : s.compact ? Math.max(1, 0.855 / a) : Math.max(0.98, 1.65 / a),
    limits: (s, m) => (s.view === 3 ? [-0.38, 1.31] : [0.018, 1.365]),
    clip: (s, m, p) => [clamp(p[5] * 0.0017, 0.065, 0.6), 7000],
    blend(a, b, t) {
      const p = blendPose(a, b, t);
      p[4] += 0.22 * Math.sin(Math.PI * t);
      return p;
    },
    pick(ray) {
      if (ray.intersectObject(jet.jet).length) return 'view:4';
      if (ray.intersectObject(field.root).length) return 'view:2';
    },
    frame(s, m, dt) {
      night = mix(night, m.night, reduced.matches ? 1 : 1 - Math.exp(-dt * 3));
      if (Math.abs(night - m.night) < 0.001) night = m.night;
      air.update(s.t, night);
      cabinFill.intensity = 94 * night;
      smoke(s, m);
      // Keep the long lens readable even with the aircraft at the far threshold.
      ctx.scene.fog.density =
        s.view === 3
          ? Math.min(0.00053, 0.34 / Math.max(1, Math.abs(m.x - mast[0])))
          : s.view === 1
            ? 0.00055
            : 0.00091;
      ctx.settings.ao = 0.72;
      ctx.settings.bloom = 0.135 + (s.view === 3 ? 0.065 : 0.21) * night;
      if (s.view !== 1 && s.view !== 2 && !s.paused) {
        ctx.settings.exposure *= 0.004 + 0.996 * (1 - smooth(53.3, 54, m.q)) * smooth(0, 0.57, m.q);
      }
      air.sun.target.position.set(
        s.view === 1 ? 0 : s.view === 2 ? spot[0] + (s.gate - 7) * 52 : m.x,
        s.view === 1 || s.view === 2 ? 0 : m.y * 0.59,
        s.view === 1 || s.view === 2 ? -243 : 0,
      );
      air.sun.position.copy(air.sun.target.position).add(dir);
      field.update(s.t, night);
      jet.update(s.t, m, night);
      shade.position.x = m.x + 2.61 + m.y * 0.63;
      shade.material.opacity = 0.87 * Math.exp(-m.y / 33);
      spec.value = 0.3 + 0.57 * night;
      return m.night !== night;
    },
    labels(s, m) {
      if (s.view === 1)
        return [
          { id: 't2', at: [78, 39, -326], cmd: 'view:2', name: 'T2 · 航站楼', sub: '12 座廊桥' },
          { id: 'tower', at: [mast[0], 69, mast[1]], cmd: 'view:3', name: '西塔台' },
          { id: 'runway', at: [126, 0, -119], cmd: 'view:0', name: '09 / 27', tone: 'gold' },
        ];
      if (s.view === 2)
        return [
          {
            id: 'car',
            at: [spot[0] - 14 + (s.gate - 7) * 52, 11.57, spot[1] - 22],
            cmd: 'view:1',
            name: 'A' + String(s.gate + 1).padStart(2, '0') + ' · 登机中',
          },
        ];
      return [];
    },
  };
}

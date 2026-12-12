/* SPDX-License-Identifier: MIT */
import {
  T,
  mount,
  mesh,
  metal,
  shape,
  join,
  randomField,
  seed,
  uniforms,
  put,
  pose,
  clamp,
  glints,
} from '../../shared/prism/objects.js';
import { ocean } from '../../shared/voyage/sea.js';
import { keyLight, lightField, sceneQuad, noise } from '../../shared/prism/objects.js';
function sunset(ctx) {
  const { scene } = ctx;
  const u = uniforms({
    sunVec: new T.Vector3(-0.672, 0.059, -0.757).normalize(),
    time: 0,
    dark: 0,
  });
  sceneQuad(
    scene,
    noise +
      `uniform float dark,time;uniform vec3 sunVec;
 void main(){
   vec3 d=normalize(ray);float h=max(.0,d.y);
   float delta=length(d-sunVec);
   vec3 high=mix(vec3(.113,.172,.411),vec3(.72,.386,.264),exp(-h*6.35));
   vec2 p=d.xz/(h+.058)+vec2(time*.005,0.);
   float field=fb2(p*.49+1.64*fb2(p*.216));
   float mask=smoothstep(.38,.72,field)*smoothstep(.0,.174,h);
   vec3 cloud=mix(vec3(.817,.419,.286),vec3(.18,.14,.236),smoothstep(.1,.54,h)*field*1.33);
   high=mix(high,cloud,mask);
   high+=vec3(1.,.51,.167)*(1.28*exp(-delta*5.88)+3.*exp(-delta*55.)+13.*(1.-smoothstep(.013,.015,delta)));
   vec3 night=mix(vec3(.001,.006,.042),vec3(.018,.062,.175),exp(-h*5.7));
   vec3 st=d*348.;float sparkle=smoothstep(.997,.9999,hash31(floor(st)))*exp(-27.*dot(fract(st)-.5,fract(st)-.5));
   night+=vec3(sparkle*.78)*smoothstep(.0,.17,h)+vec3(.025,.037,.061)*mask;
   gl_FragColor=vec4(mix(high,night,dark),1.);
 }`,
    u,
  );
  lightField(scene);
  const sun = keyLight(ctx, {
    pos: [-173, 113, -199],
    radius: 85,
    target: [0, 7, 0],
    normalBias: 0.047,
    color: 0xffbf8b,
    strength: 3.58,
  });
  const ambient = new T.HemisphereLight(0xb4d8fb, 0x586272, 1.22);
  scene.add(ambient);
  const fill = new T.DirectionalLight(0xe1c3b5, 0.85);
  fill.position.set(54, 32, 78);
  scene.add(fill);
  const night = new T.Color(0x244774),
    day = new T.Color(0xd1a496);
  scene.fog = new T.FogExp2(0xd1a496, 0.00228);
  return {
    uniforms: u,
    update(t, dark) {
      put(u, { time: t, dark });
      scene.fog.color.copy(day).lerp(night, dark);
      sun.intensity = 3.51 - 3.03 * dark;
      fill.intensity = 0.86 - 0.56 * dark;
      ambient.intensity = 1.03 - 0.58 * dark;
      scene.environmentIntensity = 0.52 - 0.39 * dark;
    },
  };
}
import { bridge, traffic } from './bridge.js';
import { cable, wave, deck, locate, vehicles } from './loads.js';
function coast(ctx) {
  const f = randomField(6, 95),
    rand = seed(77);
  const b = ctx.fabric.batch(ctx.scene, false),
    all = [],
    lights = [];
  const dark = metal(0x344a49, 0.06, 0.94, { side: T.DoubleSide });
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? -1 : 1;
    let X = side * (154 + 113 * rand()),
      Z = (rand() - 0.57) * 402;
    if (i < 2) {
      X = side * 168;
      Z = 0;
    }
    if (i > 22) {
      X = (rand() - 0.5) * 486;
      Z = -307 + rand() * 104;
    }
    const g = shape(
      46,
      37,
      (u, v) => {
        const x = (u - 0.5) * 171,
          z = (v - 0.5) * 151,
          d = Math.sqrt(x * x * 0.81 + z * z * 1.3);
        const h =
          (1 - d / 74) *
          (12 + 33 * f(x * 0.031 + i * 8, z * 0.034) + 6 * f(x * 0.163 + i, z * 0.211));
        const y = h * clamp(Math.abs(z) / 17 + 0.04) + Math.min(1, h * 0.44) - 1.4;
        return [x + X, y, z + Z];
      },
      true,
    );
    all.push(g);
  }
  mesh(ctx.scene, join(all), dark, 0, 0, 0, false);
  for (let i = 0; i < 338; i++) {
    const x = (i % 2 ? -1 : 1) * (137 + rand() * 84),
      z = -24 + rand() * 65;
    const h = 2 + rand() ** 2 * 21;
    b.box(
      x,
      h * 0.5 - 1,
      z,
      2 + rand() * 3,
      h + 2,
      2 + rand() * 4,
      rand() > 0.5 ? 0xaabac5 : 0x557384,
    );
    for (let j = 0; j < 3; j++)
      lights.push([
        x + Math.sign(-x) * 1.67,
        h * (0.36 + 0.22 * j),
        z,
        1.3,
        rand() < 0.78 ? 0xffce8e : 0x50baff,
      ]);
  }
  b.flush();
  return glints(ctx.scene, lights, ctx.pixels);
}
function ferry(ctx) {
  const group = mount(ctx.scene, 0.1, 0.18, 21);
  const b = ctx.fabric.batch(group, false);
  b.box(0, 0.18, 0, 7.72, 0.72, 1.47, 0x1c3f5b);
  b.box(0.22, 0.617, 0, 7.1, 0.237, 1.49, 0xc13c29);
  b.box(-2.39, 1.32, 0, 1.11, 1.23, 1.32, 0xcbd4df);
  b.box(-2.34, 1.879, 0, 1.36, 0.416, 1.56, 0xe9e3d9);
  b.box(-2.34, 1.91, 0, 1.38, 0.19, 1.57, 0x223849);
  b.disc(-2.36, 2.34, 0, 0.071, 0.931, 0x988375);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 2; k++)
        b.box(
          -0.93 + j * 1.24,
          0.896 + 0.31 * k,
          (i - 1) * 0.435,
          1.185,
          0.293,
          0.401,
          [0x4f778c, 0xa0492c, 0xb0b5ac, 0xe9be84][(j + i + 3 * k) % 4],
        );
  b.flush();
  return group;
}
export function create(ctx) {
  const sky = sunset(ctx);
  const sea = ocean(ctx, sky, { roughness: 0.76 });
  const quay = coast(ctx),
    vessel = ferry(ctx);
  const U = uniforms({ scaleMode: 0, heat: 0, air: 0, modeN: 0, clockTime: 0, traffic: 0 });
  const { tower, deckGroup, sparkle } = bridge(ctx, U);
  const drive = traffic(ctx);
  let dark = 0;
  return {
    resize: sea.resize,
    dispose: sea.dispose,
    camera(s, m) {
      const dx = Math.sin(s.t * 0.048);
      const follow = locate(vehicles[12], s.t * 0.31) - 19;
      return [
        pose([107 + dx * 5, 37, 84], [15, 12, 0], 42),
        pose([74 + dx * 4, 21.88, 18.27], [58, 18.22, 0], 56),
        pose([follow, 9.21, 1.04], [follow + 24, 8.01, 0.01], 61),
        pose([-63.15, 34, 21.83], [8, 12, 1.66], 52),
        pose([0.5, 22.43, 141], [0.2, 11.46, 0], 45),
      ][s.view];
    },
    limits: () => [-0.05, 1.38],
    clip: () => [0.088, 1880],
    fit(s, m, a) {
      return s.compact && s.view !== 2 ? Math.min(1.88, Math.max(1, 0.89 / a)) : 1;
    },
    dissolve: (a, b) => a === 2 || b === 2 || b >= 3 || a >= 3,
    frame(s, m, dt) {
      dark +=
        s.paused || Math.abs(s.night - dark) < 0.003
          ? s.night - dark
          : (s.night - dark) * (1 - Math.exp(-dt * 3.1));
      sky.update(s.t, dark);
      ctx.settings.ao = 0.88;
      ctx.settings.bloom = 0.241 + dark * 0.31;
      ctx.settings.exposure = 1.003 + dark * 0.52;
      const analysis = s.view === 4;
      put(U, {
        scaleMode: analysis ? 4.1 : 0,
        heat: s.view === 3 || analysis ? 0.94 : 0,
        air: s.wind,
        clockTime: s.t,
        modeN: s.mode,
        traffic: s.traffic,
      });
      drive(s);
      sparkle.visible = !analysis;
      sparkle.material.uniforms.power.value = 0.35 + dark * 1.44;
      quay.material.uniforms.power.value = dark * 0.91;
      sea.sea.value = 0.15 + s.wind / 45;
      vessel.position.set(Math.sin(0.026 * s.t) * 89, 0.14 + 0.146 * Math.sin(s.t * 1.54), 21);
      vessel.rotation.set(
        Math.sin(s.t * 1.16) * 0.041,
        Math.cos(s.t * 0.026) < 0 ? 3.14159 : 0,
        0.014 * Math.sin(s.t * 0.693),
      );
      sea.wake.set(
        vessel.position.x - 4 * Math.sign(Math.cos(s.t * 0.026)),
        21,
        Math.sign(Math.cos(s.t * 0.026)),
        0,
      );
    },
    pick(ray) {
      if (ray.intersectObject(tower).length) return 'view:1';
      if (ray.intersectObject(deckGroup).length) return 'view:2';
    },
    labels(s, m) {
      if (s.view === 4 || s.view === 3) {
        const x = m.x;
        return [
          {
            id: 'sensor',
            at: [x, s.view === 4 ? deck + wave(x, s.t, s) * 4.1 : cable(x), 2.3],
            name: 'S' + String(1 + Math.round((x + 54) / 9)).padStart(2, '0'),
            sub:
              s.view === 4
                ? m.shift.toFixed(1) + ' mm'
                : Math.round(m.stress * 100) + ' % 相对荷载',
            cmd: 'sample',
          },
        ];
      }
      return [];
    },
  };
}

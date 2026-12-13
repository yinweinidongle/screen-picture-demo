/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  cos,
  sin,
  seed,
  cloud,
  uniforms,
  shade,
  lightBlend,
  generate,
  mix,
  orbit,
  trace,
  lit,
  mesh,
} from '../../shared/frontier/world.js';
import { lake } from '../../shared/dimensions/lake.js';
import { point, show } from './score.js';
export function create(ctx) {
  const tick = lake(ctx, true),
    { scene } = ctx;
  Object.assign(ctx.settings, { bloom: 0.48, threshold: 0.23, ao: 0, vignette: 0.7 });
  const n = 10000,
    rand = seed(17),
    dest = generate(4, () => new Float32Array(n * 3));
  for (let i = 0; i < n; i++) {
    const a = (tau * (i % 100)) / 100,
      t = (Math.floor(i / 100) + 0.5) / 100,
      x = 2 * t - 1,
      r = Math.sqrt(1 - x * x) * (1.3 - 0.68 * x),
      j = rand();
    // Allocate distinct lamps to the flukes, pectoral fins and the eye.
    let p = [4.6 * x, 0.94 * r * cos(a) + 0.73 * x * x - 0.5 * x, r * sin(a)];
    if (i % 11 === 0) {
      const f = t;
      p = [
        -1.56 + 1.72 * f + 0.38 * cos(a) * sin(f * Math.PI),
        -0.74 - 1.52 * f + 0.21 * cos(a),
        (i % 2 ? 1 : -1) * (1.21 + f),
      ];
    } else if (i % 7 === 0) {
      const f = t;
      p = [
        4.19 + f * 1.21 + (0.31 + 0.28 * f) * cos(a),
        0.27 + (i % 2 ? 1 : -1) * f * 1.34 + 0.15 * cos(a),
        0.44 * sin(a),
      ];
    } else if (i % 101 === 0) p = [-3 + 0.1 * cos(a), 0.51 + 0.1 * sin(a), 1.48];
    else if (i % 23 === 0)
      p = [
        0.6 + 1.48 * t,
        1.1 - 0.48 * t + 0.65 * sin(Math.PI * t) * Math.abs(cos(a)),
        0.09 * sin(a),
      ];
    dest[0].set(p, 3 * i);
    const side = i % 2 ? 1 : -1,
      b = a * 0.5,
      wing = (0.34 + 2.87 * Math.sin(b) * (0.74 + 0.31 * cos(3 * b))) * Math.sqrt(t);
    dest[1].set(
      [side * (wing * 1.51 + 0.045), wing * 1.12 * cos(b) * 2 - 0.18, 0.42 * cos(b) + wing * 0.39],
      3 * i,
    );
    const phi = Math.acos(x);
    dest[2].set(
      j > 0.65
        ? [(3.41 + rand() * 1.3) * cos(a), -0.85 * cos(a) + 0.56 * sin(a), 3.78 * sin(a)]
        : [2.32 * cos(a) * sin(phi), 2.32 * x, 2.32 * sin(a) * sin(phi)],
      3 * i,
    );
    const v = tau * t,
      rad = 2.36 + 0.83 * cos(a + v * 3);
    dest[3].set([rad * cos(v * 2), rad * sin(v * 2), 1.64 * sin(a + v * 3)], 3 * i);
  }
  const u = uniforms({ moment: 0, phase: 0, gain: 1, mirror: 0 });
  u.pixels = ctx.pixels;
  const shader = shade(
    u,
    `attribute vec3 b,c,d;uniform float phase,gain,moment,pixels,mirror;varying vec3 rgb;
 void main(){
 float f=fract(phase);
 vec3 p=phase<1.?mix(position,b,f):phase<2.?mix(b,c,f):phase<3.?mix(c,d,f):mix(d,position,f);
 p.y+=.17*sin(moment*1.3+p.x);p.y+=.08*p.x;
 rgb=mix(vec3(.011,.69,1.),vec3(.81,.088,.87),smoothstep(-1.6,1.6,p.y+sin(moment+p.x*.58)));
 rgb=mix(rgb,vec3(1.,.59,.1),pow(abs(cos(phase*.74+p.x*.6+p.y*.3)),13.));
 if(mirror>.5){p.y=-8.-p.y;p.x+=.22*sin(moment+p.x*67.+p.y);rgb*=.15;}
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(.047*pixels/max(.1,-mv.z)*projectionMatrix[1][1],2.,32.);
 rgb*=gain*(1.1+.38*sin(float(gl_VertexID)*4.87+moment*3.));
 }`,
    `varying vec3 rgb;void main(){vec2 uv=gl_PointCoord-.5;float r=dot(uv,uv);gl_FragColor=vec4(rgb*(2.4*exp(-61.*r)+.18*exp(-17.*r)),1.);}`,
    lightBlend,
  );
  const lights = cloud(scene, shader, dest[0], {
    b: [dest[1], 3],
    c: [dest[2], 3],
    d: [dest[3], 3],
  });
  const reflection = lights.clone();
  reflection.material = shader.clone();
  reflection.material.uniforms = { ...u, mirror: { value: 1 } };
  scene.add(reflection);
  const at = (m, i = 525) => point(dest, m, i);
  const tracker = mesh(scene, new T.TorusGeometry(0.16, 0.016, 8, 36), lit(0xffffff, 4));
  const ribbon = trace(
    scene,
    generate(15, () => [0, 0, 0]),
    0xffbb55,
    0.83,
  );
  ribbon.frustumCulled = false;
  return {
    camera(s, m) {
      return orbit(
        [
          [0, -0.26, 0, 0.08, 0.025, 17.3, 38],
          [0, 0, 0, 1.09, 0.18, 14.6, 40],
          [0, 0, 0, 0.15, 1.27, 17.4, 43],
          [...at(m), 0.22, 0.17, 2.98, 51],
          [0, -1, 0, -0.37, 0.02, 24, 40],
        ],
        s,
        { yaw: 0.13 },
      );
    },
    frame(s, m) {
      tick(s.t);
      u.moment.value = s.t;
      u.phase.value = m.i + m.k;
      u.gain.value = s.glow / 100;
      tracker.visible = ribbon.visible = s.follow || s.view === 3;
      if (tracker.visible) {
        tracker.position.set(...at(m));
        tracker.quaternion.copy(ctx.cam.quaternion);
        const a = ribbon.geometry.attributes.position;
        // Sample a single lamp backwards along its actual flight through the score.
        for (let i = 0; i < a.count; i++) {
          const t = s.t - (a.count - 1 - i) * 0.16;
          a.setXYZ(i, ...at(show({ t, offset: s.offset })));
        }
        a.needsUpdate = true;
      }
    },
  };
}

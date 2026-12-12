/* SPDX-License-Identifier: MIT */
import {
  T,
  sceneQuad,
  uniforms,
  put,
  mount,
  mesh,
  spine,
  lit,
  mistTexture,
} from '../../shared/prism/objects.js';
import { lensShader } from './lens.js';
import { orbit } from './geodesic.js';

function trajectories(scene, U) {
  const diagram = mount(scene);
  const body = mesh(
    diagram,
    new T.SphereGeometry(1, 64, 32),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 N,V;void main(){N=normalMatrix*normal;vec4 e=modelViewMatrix*vec4(position,1.);V=-e.xyz;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `varying vec3 N,V;void main(){float a=max(.0,1.-dot(normalize(N),normalize(V)));gl_FragColor=vec4(vec3(2.5,.85,.353)*pow(a,5.),1.);}`,
    }),
  );
  const grid = mesh(
    diagram,
    new T.PlaneGeometry(48, 48, 1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;void main(){float r=length(p);float d=abs(fract(r)-.5);
   float arc=(1.-smoothstep(.0,.018,d))*.24;
   vec2 xy=abs(fract(p+.5)-.5);
   float k=(1.-smoothstep(.0,.019,min(xy.x,xy.y)))*.082;
   gl_FragColor=vec4(vec3(.315,.45,.708),max(k,arc)*(1.-smoothstep(5.,13.,r)));}`,
    }),
    0,
    0,
    -0.23,
    false,
  );
  grid.renderOrder = -1;
  const material = new T.ShaderMaterial({
    uniforms: { clockT: U.clockT },
    vertexShader: `varying float a;
 void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clockT;varying float a;
 void main(){float tip=fract(a*3.1-clockT);
 gl_FragColor=vec4(mix(vec3(1.21,.52,.081),vec3(2.9,3.,3.9),pow(tip,8.)),1.);}`,
  });
  const traces = Array.from({ length: 13 }, (_, i) =>
    mesh(
      diagram,
      new T.BufferGeometry(),
      i === 6 ? material : lit(i < 6 ? 0x835446 : 0x40668a, 0.84),
      0,
      0,
      0,
      false,
    ),
  );
  traces.forEach((t) => (t.frustumCulled = false));
  let prev = '';
  return (s, m) => {
    diagram.visible = s.view === 4;
    const key = s.impact + '-' + m.mu;
    if (!diagram.visible || key === prev) return;
    prev = key;
    traces.forEach((tr, i) => {
      const { points } =
        i === 6 ? m.path : orbit(Math.max(0.22, s.impact + (i - 6) * 0.458), m.mu, 24, 0.03);
      tr.geometry.dispose();
      const path = points.map(([x, y]) => [-x, y, 0.012]);
      tr.geometry = spine(
        path,
        Math.min(384, points.length * 2),
        i === 6 ? 8 : 5,
        i === 6 ? 0.028 : 0.0092,
      );
    });
  };
}
function observatory(view, phase) {
  const a = 0.2 + 0.046 * Math.sin(phase * 0.183);
  return [
    [0, 0, 0, a, 0.115, 29.6, 25.4],
    [0, 0, 0, a + 0.74, 1.45, 34, 32],
    [0, 0, 0, a + 2, 0.027, 26, 27],
    [0, 0, 0, 1.17 + a, 0.25, 17.6, 24],
    [0, 0.46, 0, 0, 0, 22, 34],
  ][view];
}
const scaleFor = (aspect) => Math.max(1, Math.min(1.63, 0.692 / aspect));
const reading = (pose) => ({
  elev: ((pose[4] * 180) / Math.PI).toFixed(1),
  radius: pose[5].toFixed(1),
});
export function stillReading(view, portrait) {
  // Static images are captured at 486 x 810 in portrait or 1920 x 1080 in landscape.
  const pose = observatory(view, 0);
  if (portrait) pose[5] *= scaleFor(486 / 810);
  return reading(pose);
}
export function create(ctx) {
  const U = uniforms({
    clockT: 0,
    light: 1,
    mu: 1,
    doppler: 1,
    diagram: 0,
    blue: 0,
    stepSize: ctx.cheap ? 0.111 : 0.083,
    grain: mistTexture(256),
  });
  sceneQuad(ctx.scene, lensShader, U);
  const show = trajectories(ctx.scene, U);
  Object.assign(ctx.settings, { ao: 0, bloom: 0.38, grain: 0.64, threshold: 0.46, vignette: 0.88 });
  return {
    camera(s, m) {
      return observatory(s.view, m.phase);
    },
    dissolve: (a, b) => a === 4 || b === 4,
    limits: () => [-1.54, 1.54],
    fit(s, m, a) {
      return s.compact ? scaleFor(a) : 1;
    },
    frame(s, m, dt, pose) {
      if (s.view !== 4 && Math.abs(ctx.cam.position.y) < 0.006) ctx.cam.position.y = 0.006;
      show(s, m);
      put(U, {
        clockT: m.phase,
        mu: m.mu,
        light: m.heat,
        doppler: +s.boost,
        diagram: +(s.view === 4),
        blue: s.band,
      });
      ctx.ui.set(reading(pose));
    },
  };
}

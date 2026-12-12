/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, trace, glints } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
import { earthBasis, relative } from '../../shared/voyage/planet.js';
import { fix } from './forecast.js';
// Segments from a particle share a seed. The GPU evaluates their entire
// streamline and fades its tail, avoiding per-frame buffer uploads.
export function currents(ctx) {
  const rng = seed(7723),
    raw = [],
    coord = [];
  const count = ctx.cheap ? 850 : 2510;
  for (let i = 0; i < count; i++) {
    const z = [rng() * tau, rng(), rng(), rng()];
    for (let k = 0; k < 8; k++) {
      raw.push(...z, ...z);
      coord.push(k / 8, (k + 1) / 8);
    }
  }

  const shape = new T.BufferGeometry();
  shape.setAttribute(
    'position',
    new T.Float32BufferAttribute(new Float32Array(coord.length * 3), 3),
  );
  shape.setAttribute('seed', new T.Float32BufferAttribute(raw, 4));
  shape.setAttribute('along', new T.Float32BufferAttribute(coord, 1));
  const uniforms = {
    clock: { value: 0 },
    layer: { value: 1 },
    vol: { value: 1 },
    spin: { value: 1 },
    eye: { value: 0.7 },
    fade: { value: 1 },
    rain: { value: 1 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `attribute float along;attribute vec4 seed;
    uniform float layer,clock,spin,vol,eye,fade;
    varying vec4 c;
    void main(){
      float z=mix(layer,seed.z*14.,vol);
      float altitude=.17+z*.153;
      float phase=fract(seed.y+clock*.027);
      float r=eye+.1+16.*pow(phase,1.21);
      float s=pow(eye/r,.48);
      float omega=(.048+1.44*s/r)*(.87-z*.028);
      float a=seed.x+clock*.125+18.*log(r+.5)*.153+omega*(3.35+along*(.38+seed.w));
      float r0=r*.97+.089*along;
      vec3 p=vec3(cos(a)*r0,altitude+.31*seed.w-r*r/254.84,-sin(a)*r0);
      p.y+=vol*(.36+.73*sin(phase*9.-clock*.33));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      vec3 col=mix(vec3(.074,.59,.91),vec3(.16,1.28,.88),min(1.,s*2.1));
      col=mix(col,vec3(1.52,.68,.071),smoothstep(.35,.86,s));
      float light=smoothstep(.0,.056,phase)*(1.-smoothstep(.86,1.,phase));
      c=vec4(col,fade*light*(.16+.84*along)*(.44+.56*seed.w));
    }`,
    fragmentShader: 'varying vec4 c;void main(){gl_FragColor=c;}',
  });
  const wind = new T.LineSegments(shape, mat);
  wind.renderOrder = 6;
  wind.frustumCulled = false;
  ctx.scene.add(wind);
  const rain = new T.Points(
    shape,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 seed;attribute float along;uniform float clock,eye,rain;varying vec4 color;
     void main(){
      float k=fract(seed.z+along*.78+clock*.94);
      float r=eye+seed.y*9.;
      float a=seed.x+clock*.11;
      float h=1.42-.06*r;
      vec3 p=vec3(sin(a)*r,h*(1.-k)-r*r/254.84,-abs(cos(a)*r));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      float c=rain*exp(-r*.36);
      gl_PointSize=.82+1.26*c;
      color=vec4(mix(vec3(.04,.37,.92),vec3(1.,.42,.05),c),.7*(1.-k)*(.3+c));
     }`,
      fragmentShader: 'varying vec4 color;void main(){gl_FragColor=color;}',
    }),
  );
  rain.frustumCulled = false;
  rain.renderOrder = 5;
  ctx.scene.add(rain);
  return { uniforms, wind, rain };
}
export function history(ctx, radius) {
  const root = mount(ctx.scene);
  const points = Array.from({ length: 73 }, (_, i) => fix(i));
  const lines = [
    trace(
      root,
      points.map(() => [0, 0, 0]),
      0xffb96b,
    ),
    trace(
      root,
      points.map(() => [0, 0, 0]),
      0xa3ddff,
      0.76,
    ),
  ];
  const lights = glints(
    root,
    Array.from({ length: 13 }, (_, i) => [0, 0, 0, 0.77, i < 9 ? 0xffad57 : 0xaafcff]),
    ctx.pixels,
    1.56,
  );
  lights.frustumCulled = false;
  lights.renderOrder = 5;
  for (const l of lines) {
    l.frustumCulled = false;
    l.renderOrder = 4;
  }
  function update(m, full) {
    const basis = earthBasis(m.lat, m.lon);
    const past = Math.floor(m.hour);
    const positions = points.map(({ lat, lon }) =>
      relative(lat, lon, basis, radius, full ? 0.43 : 2.44),
    );
    for (const [j, line] of lines.entries()) {
      const a = line.geometry.getAttribute('position');
      for (let i = 0; i < 73; i++) {
        const v = positions[i];
        a.setXYZ(i, v.x, v.y, v.z);
        if (!j && i % 6 === 0) {
          const g = lights.geometry.attributes;
          g.position.setXYZ(i / 6, v.x, v.y, v.z);
          g.lamp.setW(i / 6, full ? 6.16 : 0.91);
        }
      }
      a.needsUpdate = true;
      line.geometry.setDrawRange(j === 0 ? 0 : past, j === 0 ? past + 1 : 73 - past);
    }
    lights.geometry.attributes.position.needsUpdate = true;
    lights.geometry.attributes.lamp.needsUpdate = true;
  }
  return { root, update };
}

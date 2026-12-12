/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, metal } from '../../shared/voyage/fabric.js';

const graphite = 0x344963,
  aluminium = 0xb2c1c9,
  white = 0xf0ede2;
const silicon = `varying vec2 st;
varying vec3 orient,eye;
uniform vec3 sun;
uniform float power;
float line(vec2 q,float width){
 vec2 d=abs(fract(q-.5)-.5);
 vec2 b=smoothstep(vec2(width),vec2(width)+max(vec2(.001),fwidth(q)*.68),d);
 return 1.-min(b.x,b.y);
}
void main(){
 vec3 n=normalize(orient),v=normalize(eye);
 if(dot(n,v)<0.)n=-n;
 vec2 m=st*vec2(7.,29.);
 float seed=fract(sin(dot(floor(m),vec2(43.1,618.46)))*71.31);
 float rim=pow(1.-abs(dot(n,v)),3.);
 vec3 r=reflect(-v,n);
 float sunspot=pow(max(0.,dot(r,sun)),64.);
 float grid=line(m,.018);
 float stripe=1.-smoothstep(.015,.118,abs(fract(m.x*5.)-.5));
 float fine=line(m*vec2(6.,8.),.003);
 vec3 film=mix(vec3(.007,.022,.087),vec3(.031,.094,.29),.28+.51*seed);
 film+=.047*cos(vec3(.24,1.51,.61)+r.x*7.+r.y*7.+1.23*seed);
 film=max(film,vec3(.008,.018,.061));
 film+=vec3(.17,.18,.24)*fine*.21+vec3(.055,.036,.015)*stripe;
 vec3 c=mix(film,vec3(.184,.145,.079),grid*.78);
 float edge=1.-smoothstep(.0,.007,min(st.x,1.-st.x));
 c+=edge*vec3(.63,.55,.36);
 c*=.12+power*.94;
 c+=vec3(.25,.41,.87)*rim*(power*.53+.23);
 c+=power*sunspot*vec3(.128,.144,.185);
 gl_FragColor=vec4(c,1.);
}`;
export function truss(ctx, parent) {
  const { fabric } = ctx;
  const group = mount(parent);
  const b = fabric.batch(group);
  const foil = metal(0xbc8037, 0.76, 0.47);
  const joints = [],
    u = { sun: { value: new T.Vector3() }, power: { value: 1 } };
  const cells = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `varying vec2 st;varying vec3 orient,eye;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      st=uv;orient=mat3(modelMatrix)*normal;eye=cameraPosition-p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: silicon,
  });
  const panel = new T.PlaneGeometry(4.07, 10.36);
  for (const d of [-1, 1]) {
    for (const y of [-0.48, 0.48])
      for (const z of [-0.48, 0.48]) b.pipe([d * 1.42, y, z], [d * 20.48, y, z], 0.081, aluminium);
    for (let i = 2; i <= 19; i++) {
      const x = d * i;
      for (const j of [-1, 1]) {
        b.beam([x, j * 0.48, -0.48], [x + d, j * 0.48, 0.48], 0.089, white);
        b.beam([x, j * 0.48, 0.48], [x + d, j * 0.48, -0.48], 0.072, aluminium);
        b.beam([x, -0.48, j * 0.48], [x + d, 0.48, j * 0.48], 0.076, aluminium);
        b.box(x, 0, j * 0.48, 0.084, 1, 0.089, white);
      }
    }
    b.disc(11.4 * d, 0, 0, 0.262, 17.77, graphite, 24, 0, 0, Math.PI / 2);
    for (const x of [4.9, 8.52, 18.88]) {
      b.disc(d * x, 0, 0, 0.81, 0.77, foil, 26, 0, 0, Math.PI / 2);
      b.disc(d * (x + 0.49), 0, 0, 0.86, 0.21, white, 28, 0, 0, Math.PI / 2);
    }
    for (let i = 0; i < 3; i++) {
      const x = d * (9.29 + i * 4.85);
      const yoke = mount(group, x, 0, 0),
        p = fabric.batch(yoke);
      joints.push(yoke);
      p.disc(0, 0, 0, 0.69, 2.3, aluminium, 28, 0, 0, Math.PI / 2);
      p.box(0, 0, 0, 1.44, 1.46, 1.46, white);
      for (const v of [-1, 1]) {
        p.box(0, 0.01, 6.11 * v, 0.17, 0.2, 11.89, graphite);
        p.box(0, 0.03, 1.1 * v, 4.36, 0.167, 0.196, aluminium);
        p.box(0, 0.03, 11.53 * v, 4.36, 0.16, 0.15, foil);
        const solar = mesh(yoke, panel, cells, 0, 0.032, 6.31 * v, false);
        solar.rotation.x = -Math.PI / 2;
        for (const j of [-1, 1]) {
          p.box(2.071 * j, 0.034, 6.3 * v, 0.082, 0.12, 10.42, foil);
          p.beam([0.36 * j, -0.1, 0.32 * v], [1.21 * j, -0.05, 1.09 * v], 0.133, white);
        }
        for (let j = 0; j < 6; j++)
          p.box(0, 0.037, (1.19 + 2.037 * j) * v, 4.14, 0.071, 0.049, aluminium);
      }
      p.flush();
    }
    for (const z of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const a = d * (3.27 + 0.49 * k);
        b.box(a, 1.95, 1.29 * z, 0.444, 3.86, 0.076, white, 0.31 * z);
        b.box(a, 2, 1.33 * z, 0.044, 3.84, 0.086, 0xb1b4b8, 0.31 * z);
      }
      b.box(d * 4.5, 3.87, 1.94 * z, 3.16, 0.089, 0.091, aluminium);
      b.box(d * 4.5, 0.54, 1.21 * z, 3.33, 0.12, 0.12, graphite);
    }
  }
  b.flush();
  return {
    group,
    update(m, sun) {
      u.sun.value.copy(sun);
      u.power.value = m.sunlight;
      for (const o of joints) o.rotation.x = m.tilt;
    },
  };
}

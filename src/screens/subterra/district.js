/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, lit, glints, batchMotion } from '../../shared/voyage/fabric.js';
import { tau, seed, mod } from '../../shared/voyage/math.js';
import { branches } from './network.js';
const ash = 0x9aa9b9,
  ink = 0x283d50;
function curtain(ctx) {
  const uniforms = {
    low: { value: new T.Color(0x125577) },
    high: { value: new T.Color(0xc3dbe2) },
  };
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 p,n,v;varying float offset;
   void main(){
     mat4 m=modelMatrix*instanceMatrix;
     vec4 a=m*vec4(position,1.);
     p=a.xyz;n=mat3(m)*normal;v=cameraPosition-p;
     offset=m[3].y;
     gl_Position=projectionMatrix*viewMatrix*a;
   }`,
    fragmentShader: `varying vec3 p,n,v;varying float offset;
 uniform vec3 low,high;
 float hash(vec2 p){
  vec3 a=fract(p.xyx*.1031);a+=dot(a,a.zxy+31.78);
  return fract((a.x+a.z)*a.y);
 }
 void main(){
    vec3 eye=normalize(v);
    vec3 norm=normalize(n);
    vec2 uv=vec2((p.z+p.x)*1.77,(p.y-offset)*1.58);
    vec2 f=abs(fract(uv)-.5);
    vec2 aa=max(vec2(.001),fwidth(uv)*.63);
    vec2 stroke=smoothstep(vec2(.362,.283)-aa,vec2(.42,.47)+aa,f);
    float edge=max(stroke.x,stroke.y);
    float lit=step(.763,hash(floor(uv)));
    vec3 r=reflect(-eye,norm);
    float spec=pow(max(0.,r.z*.54+r.x*.29-r.y*.52),5.);
    float haze=pow(1.-abs(dot(eye,norm)),4.);
    vec3 wall=mix(low,high,.052+.16*haze+spec*.28);
    wall*=.56+max(0.,dot(norm,vec3(-.74,.22,.42)));
    vec3 col=mix(wall*.8,mix(vec3(1.45,.73,.32),vec3(.29,.81,1.03),hash(floor(uv*.23))),lit*(1.-edge)*.88);
    col=mix(col,vec3(.022,.044,.064)+vec3(.12)*spec,edge*.56);
    gl_FragColor=vec4(mix(col,vec3(.124,.168,.2),abs(norm.y)),1.);
 }`,
  });
}
function car(fabric, parent, color, headlamp, tail) {
  const root = mount(parent),
    b = fabric.batch(root, false);
  b.round(0, 0.212, 0, 1.12, 0.26, 0.56, 0.078, color);
  b.round(-0.083, 0.391, 0, 0.63, 0.24, 0.534, 0.07, 0x1c2b3f);
  b.box(-0.087, 0.506, 0, 0.475, 0.048, 0.46, color);
  b.box(0.566, 0.24, 0, 0.028, 0.091, 0.44, headlamp);
  b.box(-0.574, 0.24, 0, 0.048, 0.097, 0.46, tail);
  for (const d of [-1, 1])
    for (const v of [-1, 1])
      b.disc(d * 0.342, 0.117, v * 0.27, 0.116, 0.09, 0x171d23, 8, Math.PI * 0.5);
  b.flush();
  return root;
}
export function district(ctx) {
  const root = mount(ctx.scene);
  const glass = curtain(ctx),
    rng = seed(723);
  const led = lit(0x77e5fa, 0.89),
    warm = lit(0xffd278, 1.28);
  const headlamp = lit(0xffefbc, 2),
    tail = lit(0xff2911, 1.47);
  const chunks = [],
    cars = [],
    sync = [];
  for (let half = 0; half < 2; half++) {
    const front = half === 1;
    const city = mount(root);
    chunks.push(city);
    const b = ctx.fabric.batch(city),
      lights = [];
    // The front block lifts away as a complete section; exposed shafts
    // and streets stay aligned with their underground connections.
    const dir = front ? 1 : -1;
    b.box(0, -0.39, dir * 11.5, 68, 0.68, 23, 0x546475);
    b.box(0, -0.65, dir * 11.5, 68.1, 0.099, 23.1, 0x93a3a9);
    b.box(0, -0.034, dir * 11.5, 68, 0.062, 23, 0x293241);
    for (const x of [-16, 0, 16]) {
      for (let j = 0; j < 21; j++) b.box(x, 0.012, dir * (j + 1), 0.067, 0.018, 0.55, 0x96a5a1);
      for (const d of [-1, 1])
        b.box(x + 1.36 * d, 0.012, dir * 11.37, 0.058, 0.016, 22.36, 0xa8a590);
    }
    for (const z of [dir * 12.37, dir * 0.79]) {
      for (let i = 0; i < 80; i++) b.box(-33.5 + 0.83 * i, 0.022, z, 0.463, 0.024, 0.043, 0xd7d3ac);
      for (const x of [-16, 0, 16])
        for (let j = 0; j < 9; j++) {
          b.box(x + (j - 4) * 0.253, 0.032, z + 1.41 * dir, 0.14, 0.02, 0.59, 0xe8e5ce);
        }
      for (let i = 0; i < 18; i++) {
        const x = -31.4 + i * 3.69;
        b.disc(x, 0.866, z + 0.97 * dir, 0.044, 1.67, ash, 7);
        b.pipe([x, 1.64, z + 0.97 * dir], [x, 1.79, z + 0.57 * dir], 0.039, ash);
        lights.push([x, 1.689, z + 0.575 * dir, 1.38, 0xffda9a]);
      }
    }
    for (let iz = 0; iz < 2; iz++)
      for (let k = 0; k < 4; k++) {
        const x = branches[k][0],
          z = (iz === 0 ? 6.64 : 18.31) * dir;
        const pond = k === 1 && !iz;
        b.box(x, 0.07, z, 12.59, 0.16, 8.44, 0x657680);
        b.box(x, 0.16, z, 12.16, 0.13, 8.04, 0x435f50);
        if (!pond) {
          b.box(x, 0.37, z, 10.2, 0.41, 5.99, 0x4a5c69);
          for (let j = 0; j < 2; j++) {
            const h = 2.8 + (iz ? 0.68 : 1.31) * rng() * 6.52 + (k === 2 && !iz ? 4.64 : 0);
            const w = 2.47 + rng() * 1.72,
              d = 2.75 + rng() * 1.96;
            const u = x + (j === 0 ? 2.38 : -2.38);
            b.box(u, 0.49 + h * 0.5, z, w, h, d, glass);
            b.box(u, 0.524 + h, z, w + 0.15, 0.248, d + 0.17, ash);
            b.box(u, 0.814 + h, z, w * 0.63, 0.41, d * 0.65, ink);
            for (const side of [-1, 1]) {
              b.box(u + w * 0.49 * side, 0.56 + h * 0.5, z, 0.16, h + 0.13, d + 0.073, 0x46677b);
              b.box(u, 0.61 + h, z + d * 0.51 * side, w, 0.079, 0.09, j ? warm : led);
              for (const a of [-1, 1])
                b.box(u + w * 0.504 * side, 0.54 + h * 0.5, z + d * 0.5 * a, 0.124, h, 0.119, ash);
            }
            for (let i = 0; i < 3; i++)
              b.box(u + w * (i - 1) * 0.23, 1.16 + h, z, w * 0.15, 0.33, d * 0.51, 0x8899a2);
            if (h > 8) {
              b.disc(u, 1.58 + h, z, 0.048, 2.56, ash, 8);
              lights.push([u, 2.9 + h, z, 1.79, 0xff3615]);
            }
          }
        } else {
          b.ball(x, 0.192, z, 3.84, 0.18, 2.24, 0x226b92, 34);
          b.hoop(x, 0.284, z, 2.74, 0.122, led, Math.PI * 0.5);
          for (let h = 0; h < 12; h++) {
            const a = (h * tau) / 12;
            b.disc(x + Math.sin(a), 0.43, z + Math.cos(a), 0.044, 0.41, led, 7);
          }
        }
        for (let i = 0; i < 20; i++) {
          const u = x + (rng() - 0.5) * 11.84,
            v = z + (i % 2 ? 1 : -1) * (3.07 + rng() * 0.85);
          const h = rng() * 0.66 + 0.6;
          b.disc(u, 0.56, v, 0.068, 0.78, 0x423838, 7);
          b.ball(u, h, v, 0.37, 0.57, 0.38, rng() > 0.62 ? 0x578867 : 0x337554, 8);
        }
      }
    b.flush();
    glints(city, lights, ctx.pixels, 0.98);
    for (let i = 0; i < 5; i++) {
      const auto = car(
        ctx.fabric,
        city,
        [0xced9dc, 0xa7b3c2, 0xe6a04e, 0x146883, 0xeff3fc][i],
        headlamp,
        tail,
      );
      const sign = i % 2 === 0 ? 1 : -1;
      auto.rotation.y = sign === 1 ? 0 : Math.PI;
      auto.position.z = dir * (12.37 + 0.53 * sign);
      cars.push({ auto, i, sign, dir });
    }
    // The near half lifts independently and can disappear on its own.
    sync.push(
      batchMotion(
        city,
        cars.filter((c) => c.dir === dir).flatMap((c) => c.auto.children),
        34,
      ),
    );
  }
  return {
    root,
    front: chunks[1],
    update(t, up, show) {
      root.position.y = up;
      chunks[1].visible = show;
      for (const { auto, i, sign, dir } of cars)
        auto.position.x = mod(sign * t * (2 + i * 0.19) + 13 * i + 7 * dir, 65) - 32.5;
      sync[0]();
      if (show) sync[1]();
    },
  };
}

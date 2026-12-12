/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  noise,
  randomField,
  tau,
  shape,
  join,
  seed,
  clamp,
  smooth,
} from '../../shared/prism/objects.js';
import { core } from './drift.js';
const f = randomField(6, 100);
const wide = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
function shelf(cx, cy, cz, rx, rz, h, d, steps = 42, rows = 16, main = false, chip = 0) {
  return shape(steps, rows, (a, b, i, j) => {
    const k = tau * a,
      sa = wide(Math.sin(k), 0.78),
      co = wide(Math.cos(k), 0.67);
    const n = f(sa * 5.7 + cx, co * 6.42, 4),
      m = f(3 * sa + 4.8 * b, co * 6, 5);
    const wood = 0.37 * (1 - smooth(0.04, 0.61, b));
    const base = 1 - Math.pow(Math.max(0, (b - 0.795) / 0.205), 1.98);
    const r =
      (0.98 + 0.096 * n + 0.055 * m + 0.059 * f(sa * 1.92, co * 2.61, 4) - wood) *
      base *
      smooth(0, 0.135, b);
    const x = r * rx * sa,
      z = r * rz * co;
    const deep = main ? core(x) : h + d;
    const ht = main ? deep * 0.16 : h;
    let y = ht - deep + smooth(0.0, 0.842, b) * deep;
    const crown =
      1 - 0.26 * Math.abs(sa) + 0.152 * Math.sin(sa * 8.7) + 0.29 * f(sa * 6.3, co * 4.5, 4);
    const cap = clamp(1 - smooth(0.79, 1, b));
    y +=
      smooth(0.42, 0.8, b) *
        ht *
        ((crown - 1 + 0.14 * m + 0.067 * n) * cap +
          0.22 * f(x * 0.231 + 1.32, z * 0.17 + 1.93, 4)) +
      0.26 * ht * m * smooth(0.0, 0.25, b) * (1 - smooth(0.48, 0.82, b));
    if (main)
      y +=
        Math.max(0, -z * 0.39) * smooth(0.68, 0.96, b) +
        2.36 * smooth(0.4, 1, -sa) * cap * smooth(0.65, 0.9, b);
    return [x + cx + (chip ? b * h * 0.21 : 0), y + cy, z + cz];
  });
}
const iceVertex = `varying vec3 p,n,w;void main(){p=position;n=mat3(modelMatrix)*normal;
 w=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const iceFragment =
  noise +
  `varying vec3 p,n,w;uniform float time,below,day;
void main(){
 vec3 V=normalize(cameraPosition-w);
 vec3 N=normalize(n),geo=normalize(cross(dFdx(w),dFdy(w)));
 N=normalize(mix(N,geo*sign(dot(N,geo)),.39));if(dot(V,N)<0.)N=-N;
 vec3 key=normalize(vec3(-.5,.55,.38));
 float r=fbm(p*.53);
 float layer=w.y+.89*sin(p.x*.31)+.5*sin(p.z*.69)+r*.84;
 float line=n2(vec2(layer*5.2,p.x*.044));
 float face=fb2(p.xz*vec2(2.,1.6)+p.y*.122+r*.39);
 float stripe=fb2(p.xz*vec2(4.,2.)+p.y*.66);
 float grain=fb2(vec2(p.x+p.z*.28,p.y)*15.3);
 float a=clamp(.58*r+.16*line+.42*face+.42*stripe-.21,0.,1.);
 float fissure=(1.-smoothstep(.0,.09,abs(face+.16*r-.375)))*smoothstep(.12,.47,stripe);
 float vein=.22+.76*a+.19*grain-.216*fissure;
 float sun=max(0.,dot(N,key));
 float bright=(.24+.69*sun)*(.86+.14*line);
 float rim=pow(1.-max(.0,dot(N,V)),2.5);
 vec3 deep=vec3(.004,.023,.061),aqua=vec3(.009,.152,.398);
 vec3 body=mix(deep,aqua,clamp(vein,0.,1.));
 body=mix(body,vec3(.65,.93,1.3),smoothstep(.51,1.19,vein));
 float snow=smoothstep(.37,.94,N.y+r*.62-.32+grain*.26);
 body=mix(body,vec3(.82,.96,1.17)*(.48+r+.18*grain),snow);
 vec3 K=mix(vec3(.52,.79,.97),vec3(1.32,1.07,1.),day);
 vec3 C=body*bright*K+vec3(.014,.144,.225)*rim;
 float T=pow(max(0.,dot(normalize(V+key),N)),32.);
 C+=vec3(.33,.54,.78)*T;
 float d=length(cameraPosition-w);
 if(below>.5){
    float caustic=.5+.5*sin(w.y*2.74+5.*fb2(p.xz*.27+time*.09)+r*6.);
    C=mix(C*vec3(.18,.94,.91)*(.61+caustic*.81),vec3(.004,.052,.096),.76*smoothstep(2.,67.,d));
    C*=exp(min(0.,(w.y+3.)*.059));C=mix(C,vec3(.001,.011,.028),.86*smoothstep(49.,110.,d));
 }else{
    vec3 air=mix(vec3(.035,.087,.174),vec3(.47,.64,.74),day);
    C=mix(C,air,.94*smoothstep(52.,164.,d));
    C*=.57+.43*smoothstep(-.55,1.8,w.y);
 }
 gl_FragColor=vec4(C,1.);
}`;
export function field(ctx, U) {
  const mat = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: iceVertex,
    fragmentShader: iceFragment,
    side: T.DoubleSide,
  });
  const { scene } = ctx,
    rand = seed(580);
  const parts = [
    shelf(0, 0, 0, 19.45, 9.65, 6, 26, ctx.cheap ? 152 : 272, ctx.cheap ? 52 : 89, true),
  ];
  for (let i = 0; i < 38; i++) {
    const a = (i * tau) / 38,
      r = 122 + 66 * rand(),
      h = 2 + 13 * rand();
    parts.push(
      shelf(Math.cos(a) * r, 0, Math.sin(a) * r, 8 + 37 * rand(), 15 + 35 * rand(), h, 19, 34, 16),
    );
  }
  for (let i = 0; i < 164; i++) {
    const a = rand() * tau,
      range = 19 + Math.pow(rand(), 1.64) * 90;
    let x = Math.sin(a) * range,
      z = Math.cos(a) * range;
    if ((z > 10 && z < 22 && x < 11 && x > -22) || (z > 22 && z < 30 && Math.abs(x) < 10)) continue;
    const k = 0.14 + Math.pow(rand(), 3) * 4;
    parts.push(shelf(x, -0.03, z, k * 1.5, k, k * (0.11 + 0.26 * rand()), k * 0.86, 14, 7));
  }
  const ice = mesh(scene, join(parts), mat);
  const chunks = [];
  for (let i = 0; i < 8; i++) {
    const size = 1 - Math.abs(i - 3.5) * 0.121;
    const h = size * 2.85 + rand() * 1.47;
    const g = shelf(0, 0, 0, 0.81 + rand() * 0.41, 0.9 + rand() * 0.62, h, 1.63, 42, 24, false, 1);
    const c = mesh(scene, g, mat, (i - 3) * 1.97, 1.26, 8.973);
    chunks.push(c);
  }
  const pool = [];
  for (let i = 0; i < 62; i++) {
    const k = rand() * 0.38 + 0.06;
    pool.push(shelf(-6 + 17 * rand(), 0, 9.2 + rand() * 3, k, k * 0.68, k * 0.66, k * 0.92, 8, 5));
  }
  mesh(scene, join(pool), mat);
  return (m, t) => {
    const w = m.wave;
    for (const [i, c] of chunks.entries()) {
      c.position.z = 8.81 + 0.54 * Math.sin(i * 2.53) + w.away * (0.84 + 0.33 * Math.cos(i * 2.4));
      c.position.y =
        1.43 +
        0.38 * Math.cos(i * 1.8) +
        w.y * (0.92 + 0.088 * Math.cos(i * 2.3)) +
        0.07 * Math.sin(i + t * 1.35);
      c.position.x = (i - 3) * 1.97 + w.away * 0.043 * (i - 3);
      c.rotation.x = w.tilt * (0.81 + 0.29 * Math.sin(i * 4.1));
      c.rotation.z = Math.sin(3.2 * i) * w.tilt * 0.23;
    }
  };
}

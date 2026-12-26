/* SPDX-License-Identifier: MIT */
import {
  T,
  shade,
  uniforms,
  color,
  shape,
  join,
  mesh,
  tau,
  cos,
  sin,
} from '../../shared/frontier/world.js';

// Curved strip softboxes and anisotropic machining marks in a virtual studio.
// The point on the hot section is specified in world coordinates, so reflections
// continue to follow the annulus while the engine is being separated.
export function finish(hex, heat, gloss = 0.74, grain = 0.04) {
  const u = uniforms({ albedo: color(hex), gloss, grain });
  u.fire = heat.power;
  u.originZ = heat.z;
  return shade(
    u,
    `
 varying vec3 n,p,local;
 void main(){
   local=position;vec4 pt=vec4(position,1.);vec3 N=normal;
   #ifdef USE_INSTANCING
    pt=instanceMatrix*pt;
    mat3 im=mat3(instanceMatrix);
    N=im*(N/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
   #endif
   p=(modelMatrix*pt).xyz;
   n=normalize(normalMatrix*N);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    `
 varying vec3 n,p,local;
 uniform vec3 albedo;
 uniform float gloss,grain,fire,originZ;
 float panel(float k,float w){ return exp(-k*k/(w*w)); }
 void main(){
   vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
   vec3 eye=normalize((viewMatrix*vec4(p,1.)).xyz);
   vec3 q=reflect(eye,N);
   float rim=1.-clamp(dot(-eye,N),0.,1.);
   float line=sin(local.z*1500.+2.*sin(local.y*5.));
   float brush=grain*line*(1.-smoothstep(.4,2.,fwidth(local.z)*750.));
   float v=q.y+.18*q.x+brush;
   float f=1.-gloss;
   vec3 ref=vec3(.12,.16,.22)*(.53+.48*v);
   ref+=vec3(.63,.8,1.06)*panel(v-.62,.088+.46*f);
   ref+=vec3(2.9,3.1,3.45)*panel(v-.735,.01+.079*f);
   ref+=vec3(.34,.62,.95)*panel(v+.5,.088+.22*f);
   ref+=vec3(1.13,1.27,1.4)*panel(v+.61,.009+.05*f);
   ref+=vec3(.89,.71,.52)*panel(q.x+.825,.023+.34*f)*smoothstep(-.5,.6,q.y);
   ref+=vec3(1.3,1.75,2.)*panel(q.x-.88,.027+.26*f);
   float diff=.174+.49*max(0.,dot(normalize(vec3(-.6,.8,.52)),N))+.21*max(0.,N.y);
   vec3 tint=albedo*(diff+brush);
   vec3 c=mix(tint,tint*.25+ref*(albedo+.029),gloss)+ref*rim*rim*.19;
   float d=length(vec2(p.z-originZ,length(p.xy)-.813));
   float occlusion=smoothstep(.1,1.5,length(p.xy));
   c*=.64+.36*occlusion;
   c+=vec3(1.6,.36,.047)*fire*(.25+gloss)*exp(-d*3.05)*(.35+.65*abs(q.x));
   gl_FragColor=vec4(c,1.);
 }`,
    { side: T.DoubleSide },
  );
}

// A revolved, stepped annular cross-section. Duplicate each corner that
// needs a hard edge, while keeping the long turned surfaces continuous.
export const polar = (r, a, z) => [r * cos(a), r * sin(a), z];
export function turned(profile, a = 0, b = tau, steps = 88) {
  const p = profile;
  const g = shape(steps, p.length - 1, (u, v, i, j) => polar(p[j][1], a + (b - a) * u, p[j][0]));
  const normal = g.attributes.normal;
  for (let j = 0; j < p.length; j++) {
    const l = p[Math.max(0, j - 1)],
      r = p[Math.min(p.length - 1, j + 1)];
    const dz = r[0] - l[0],
      dr = r[1] - l[1],
      d = Math.hypot(dz, dr) || 1;
    for (let i = 0; i <= steps; i++) {
      const t = a + ((b - a) * i) / steps;
      normal.setXYZ(j * (steps + 1) + i, (cos(t) * dz) / d, (sin(t) * dz) / d, -dr / d);
    }
  }
  return g;
}
export const ring = (front, back, inner, outer, bevel = 0.01) => [
  [front, inner],
  [front, outer - bevel],
  [front - bevel, outer],
  [back + bevel, outer],
  [back, outer - bevel],
  [back, inner],
  [front, inner],
];
export function lathe(root, mat, profile, start, end, steps) {
  return mesh(root, turned(profile, start, end, steps), mat);
}
export function pack(root, mat, geoms) {
  if (geoms.length) return mesh(root, join(geoms), mat);
}
export function fasteners(batch, mat, z, r, n, length = 0.042, size = 0.022, a = 0, b = tau) {
  for (let i = 0; i < n; i++) {
    const t = a + ((b - a) * (i + 0.5)) / n;
    batch.pipe(polar(r, t, z), polar(r, t, z + length), size, mat, 6);
  }
}

// Closed, twisted blades. Stations move aft and sweep back as radius increases.
export function blade(fan = false, stator = false) {
  const chord = fan ? 32 : 10;
  return shape(chord, fan ? 27 : 5, (u, v) => {
    const x = 0.5 - 0.5 * cos(u * tau),
      z = 0.5 - x;
    const scale = fan ? 0.48 + 0.66 * v ** 0.78 : 0.79 + 0.19 * v;
    const a = fan ? 0.88 - v * 0.49 : stator ? -0.77 : 0.68;
    const camber =
      (stator ? -1 : 1) * (0.137 * sin(Math.PI * x) + sin(tau * u) * (0.025 - 0.017 * x));
    const y = scale * (z * cos(a) - camber * sin(a)) + (fan ? v * (v - 0.53) * 0.52 : 0.082 * v);
    const axial =
      scale * (z * sin(a) + camber * cos(a)) + (fan ? 0.18 * sin(3.9 * v) - 0.08 * v * v : 0);
    return [v, y, axial];
  });
}
export function vanes(batch, g, mat, z, inner, outer, count, chord, offset = 0) {
  for (let i = 0; i < count; i++) {
    const a = (tau * (i + offset)) / count;
    batch.custom(g, ...polar(inner, a, z), outer - inner, chord, chord, mat, 0, 0, a);
  }
}

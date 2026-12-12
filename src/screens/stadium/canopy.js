/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { metal, mesh, lit, mount, contour, glints, sign } from '../../shared/voyage/fabric.js';
import { tau } from '../../shared/voyage/math.js';
import { oval, zones } from './attendance.js';
import { band } from './stands.js';
function skin(uniforms, roof) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    defines: roof ? { CANOPY: 1 } : {},
    vertexShader: `varying vec2 st;
    varying vec3 pos;
    void main(){
     pos=position;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 st;varying vec3 pos;
    uniform float time,level,festival,day;
    float seam(float v,float w){
      float fw=max(.0001,fwidth(v)*.45);
      return 1.-smoothstep(w-fw,w+fw,abs(fract(v+.5)-.5));
    }
    void main(){
       float t=st.x*6.283185;
       float w=.5+.5*sin(t*3.+st.y*1.6-time*.61);
       float ribbon=smoothstep(.54,1.,sin(t*4.-st.y*4.+time*.65));
       vec3 tint=mix(vec3(.017,.39,1.),vec3(.47,.085,1.),w);
       tint=mix(tint,vec3(1.,.10,.406),ribbon*(.36+.62*festival));
       vec3 c=vec3(0.);
       #ifdef CANOPY
         float facet=fract(st.x*96.);
         float arch=.31+.62*pow(max(0.,sin(facet*3.14159)),.4);
         float rib=seam(st.x*96.,.015);
         float hoop=seam(st.y*12.,.024);
         float lit=pow(1.-st.y,7.)+pow(st.y,6.);
         vec3 silk=mix(vec3(.35,.43,.61),vec3(.59,.66,.78),.5+.5*sin(t*2.6+.8));
         c=silk*(.38+.49*day)*arch+tint*(.077+.83*lit)*level;
         c=mix(c,vec3(.077,.104,.18),max(.76*rib,.39*hoop));
         c+=.096*vec3(.46,.61,1.)*seam(st.x*96.+.04,.012);
       #else
         float gate=seam(st.x*144.,.045);
         float slats=seam(st.y*23.,.065);
         float panel=seam(st.y*24.+st.x*48.,.029);
         float pulse=pow(.5+.5*sin(t*7.+st.y*3.4-time*1.04),2.);
         c=vec3(.028,.04,.075)+tint*(.32+.8*pulse)*level;
         c*=1.-.61*max(slats,gate);c+=panel*tint*.14;
       #endif
       gl_FragColor=vec4(c,1.);
    }`,
  });
}
function membrane(root, uniforms, d) {
  const grid = [];
  for (let i = 0; i < 25; i++) {
    const f = i / 24;
    grid.push(
      Array.from({ length: 101 }, (_, j) => {
        const v = j / 50 - 1;
        const z = 50.86 * (1 - Math.abs(v) ** 2.71) ** (1 / 2.71);
        return [v * 70.72, 41.29 + (1 - v * v) * 4.16 * (1 - f * f), d * z * f];
      }),
    );
  }
  const g = contour(grid, false);
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;uniform float opening;
 void main(){
    vec3 p=position;st=uv;
    float r=opening*(1.-uv.y);
    float k=pow(max(0.,1.-pow(abs(uv.x*2.-1.),2.71)),1./2.71);
    p.z+=${d.toFixed(1)}*50.86*k*r;
    p.y=mix(p.y,41.26+.25*abs(sin(uv.y*37.699)),opening);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `varying vec2 st;
 uniform float level,time;
 void main(){
   vec2 f=st*vec2(24.,12.);
   vec2 e=abs(fract(f+.5)-.5)/max(fwidth(f),vec2(.001));
   float ribs=1.-smoothstep(.33,1.13,min(e.x,e.y));
   vec3 col=mix(vec3(.53,.56,.69),vec3(.09,.13,.255),ribs*.83);
   col+=.032*cos(6.283*f.y)+vec3(.04,.035,.1)*level;
   if(st.y<.017)col=vec3(.66,1.5,2.7)*level;
   gl_FragColor=vec4(col,1.);
 }`,
  });
  const panel = mesh(root, g, mat, 0, 0, 0, false);
  panel.frustumCulled = false;
  return panel;
}
export function canopy(ctx) {
  const { scene, fabric } = ctx;
  const roof = mount(scene),
    envelope = mount(scene);
  const u = {
    level: { value: 1 },
    day: { value: 0 },
    festival: { value: 0 },
    time: { value: 0 },
    opening: { value: 1 },
  };
  const steel = metal(0xc3cddd, 0.39, 0.32);
  const neon = lit(0x7763ff, 2.21),
    cool = lit(0x7adfff, 2.46),
    white = lit(0xe8f1ff, 3.55);
  const truss = fabric.batch(roof, false),
    frame = fabric.batch(envelope, false);
  const side = band(
    envelope,
    [
      [35.6, 7.8],
      [38.83, 11.54],
      [42.51, 21.6],
      [41, 31.71],
      [40.83, 32.16],
    ],
    skin(u, false),
    192,
  );
  band(
    envelope,
    [
      [32, -0.3],
      [35.8, 8.51],
    ],
    metal(0x334360, 0.64, 0.23),
  );
  band(
    envelope,
    [
      [34.81, 6.9],
      [35.95, 7.95],
    ],
    cool,
  );
  band(
    envelope,
    [
      [40.41, 32.11],
      [41.17, 33.05],
    ],
    neon,
  );
  band(
    envelope,
    [
      [40.78, 33.09],
      [40.74, 33.76],
    ],
    steel,
  );
  const roofSurface = band(
    roof,
    [
      [1.6, 40.98],
      [9.83, 41.38],
      [18.85, 40.51],
      [27.8, 38.91],
      [36.5, 36.29],
      [40.79, 33.5],
    ],
    skin(u, true),
    192,
  );
  band(
    roof,
    [
      [1.53, 38.84],
      [1.68, 41.19],
    ],
    metal(0x192235),
  );
  band(
    roof,
    [
      [1.44, 40.3],
      [1.56, 41.16],
    ],
    cool,
  );
  band(
    roof,
    [
      [1.49, 38.7],
      [1.52, 38.98],
    ],
    white,
  );
  band(
    roof,
    [
      [37.41, 35.71],
      [37.92, 35.43],
    ],
    white,
  );
  const lamps = [];
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96;
    const x = oval(a, 41.55, 33.55);
    const foot = oval(a - 0.028, 35.83, 8.27),
      knee = oval(a + 0.023, 43.1, 21.08);
    frame.beam(foot, knee, 0.46, steel, 0.69);
    frame.beam(knee, x, 0.49, steel, 0.71);
    if (i % 2 === 0) {
      frame.beam(oval(a + 0.074, 35.87, 8.27), knee, 0.32, 0x95adc8);
      frame.beam(knee, oval(a + 0.087, 41.68, 33.5), 0.36, 0xb2bed5);
    }
    frame.box(...oval(a, 34.87, 4.03), 0.34, 8.09, 0.67, steel, 0, a);
    frame.box(...oval(a, 34.05, 3.45), 2.16, 6.29, 0.97, 0x2e3a55, 0, a);
    frame.box(...oval(a, 35.08, 6.33), 3.07, 0.21, 0.88, white, 0, a);
    const top = oval(a, 19.4, 40.76);
    truss.pipe(x, top, 0.159, steel, 6);
    truss.pipe(top, oval(a, 1.56, 41.21), 0.148, steel, 6);
    truss.beam(oval(a, 35.05, 33.03), oval(a, 1.6, 38.79), 0.42, steel);
    truss.box(...oval(a, 1.57, 37.95), 2.94, 1.07, 1.01, 0x303447, 0.38, a);
    truss.box(...oval(a, 1.14, 37.57), 2.84, 0.79, 0.59, white, 0.42, a);
    if (i % 2 === 0) lamps.push([...oval(a, 0.86, 37.51), 12.22, 0xa7d8ff]);
  }
  const mainLights = glints(roof, lamps, ctx.pixels, 1.3);
  const gateLights = [];
  for (const { a, id } of zones) {
    for (const d of [-1, 1]) {
      frame.box(...oval(a + d * 0.058, 36.6, 3.71), 1.02, 7.41, 2.33, steel, 0, a);
      frame.box(...oval(a + d * 0.058, 37.87, 3.71), 0.377, 7.2, 0.28, neon, 0, a);
      gateLights.push([...oval(a + d * 0.058, 37.9, 5.29), 14.6, 0x969aff]);
    }
    frame.box(...oval(a, 37.33, 8.74), 14.89, 3.69, 3.18, 0x26334f, 0, a);
    frame.box(...oval(a, 37.33, 10.43), 15.1, 0.37, 3.48, cool, 0, a);
    sign(envelope, 'GATE   ' + id, 8.94, 2.61, oval(a, 39.09, 8.61), a, '#f9f9ff', 0, true);
  }
  glints(envelope, gateLights, ctx.pixels, 0.53);
  truss.flush();
  frame.flush();
  const panels = [1, -1].map((k) => membrane(roof, u, k));
  return {
    roof,
    side,
    roofSurface,
    update(s, m) {
      u.time.value = s.t;
      u.level.value = (0.39 + (0.61 * s.level) / 100) * (s.light === 2 ? 0.41 : 1);
      u.opening.value = m.roof * 0.01;
      u.festival.value = +(s.light === 1);
      u.day.value = +s.day;
      panels.forEach((p) => (p.visible = m.roof < 99.96));
      white.color.set(0xc3e6ff).multiplyScalar(0.18 + m.brightness * 5.19);
      mainLights.material.uniforms.power.value = m.brightness * 1.27;
      cool.color.set(s.light === 1 ? 0xf97fff : 0x78deff).multiplyScalar(2.71 * u.level.value);
      neon.color.set(s.light === 1 ? 0xff5e92 : 0x7e68ff).multiplyScalar(2.67 * u.level.value);
    },
  };
}

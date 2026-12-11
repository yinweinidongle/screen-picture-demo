import * as T from 'three';
import { Kit, makeInstances } from './kit.js';
import { TAU, random, circuit } from './plan.js';

const asphalt = 0x293546,
  cream = 0xfde9b7,
  trim = 0xbbcbd6;
export function streets(k, { stamp }, lights, nameplate) {
  const rng = random(98);
  k.round(0, -0.23, 0, 646, 0.4, 586, 64, 0x162c39, 6);
  k.round(0, -0.007, 0, 182, 0.07, 122, 21, 0x6b7882, 3);
  k.round(0, 0.144, 0, 156, 0.238, 96, 8, 0x8594a1, 3);
  k.ring(0, 0.096, 0, 179, 119, 19.5, 11, 0.098, asphalt, 6, 15);
  for (const offset of [-5, 5])
    k.ring(
      0,
      0.163,
      0,
      168.2 + offset * 2,
      108.2 + offset * 2,
      14.1 + offset,
      0.176,
      0.027,
      0xe6debe,
      0,
      15,
    );
  const route = circuit(84, 54, 14);
  for (let i = 0; i < 102; i++) {
    const [x, z, angle] = route.at((route.length * i) / 102);
    k.box(x, 0.17, z, 2.93, 0.036, 0.16, 0xffda7b, angle);
  }
  for (const a of [-58, 13, 60])
    for (let j = -4; j <= 4; j++) {
      k.box(a, 0.176, 54 + j, 4.8, 0.04, 0.49, trim);
    }
  for (let i = 0; i < 30; i++) {
    const [x, z, ang] = circuit(84, 54, 14, -6).at((i * circuit(84, 54, 14, -6).length) / 30);
    const a = x + 2 * Math.sin(ang),
      b = z + 2 * Math.cos(ang);
    k.cylinder(x, 3.32, z, 0.087, 6.38, 0x94a4ab);
    k.beam([x, 6, z], [a, 6.84, b], 0.105, trim);
    k.box(a, 6.72, b, 0.41, 0.123, 1.12, 0xffedc2, ang, 1);
    stamp(a, b, 8.3, 8.3, 0.48, 1);
    lights.push([a, 6.58, b, 6, 0xffc974]);
  }
  // Arrival pavilion.
  k.round(2, 4.66, 44, 23, 0.72, 5, 0.92, 0x27384b);
  k.ring(2, 4.98, 44, 23.2, 5.2, 1, 0.25, 0.11, 0xffcd8b, 1);
  nameplate(2, 4.63, 46.56, 4.1);
  for (const s of [-1, 1]) {
    k.box(2 + s * 9.65, 2.22, 44, 1.54, 4.22, 3.55, 0x7d8586);
    k.box(2 + s * 9.65, 2.25, 45.82, 0.16, 4.1, 0.08, cream, 0, 1);
    k.box(2 + s * 3.5, 2.2, 44, 0.26, 4.2, 3.24, trim);
    k.box(2 + s * 3.5, 2.14, 45.65, 0.116, 4.16, 0.055, 0x78e9ff, 0, 1);
    for (let j = -1; j <= 1; j++)
      k.box(2 + s * (6.45 + j * 1.29), 0.79, 44, 0.24, 1.17, 1.22, 0x466976);
  }
  for (let j = 0; j < 9; j++) k.box(2, 5.043, 42.23 + 0.42 * j, 21.8, 0.061, 0.094, 0x50707f);
  for (const s of [-1, 1]) {
    const a = 2 + s * 9.65;
    k.box(a, 2.6, 44, 1.68, 1.88, 3.63, 0x133949, 0, 4);
    k.box(a, 1.63, 44, 1.72, 0.152, 3.72, 0xb6c3cd);
    for (let i = -1; i < 2; i++) k.box(a, 2.56, 44 + 1.67 * i, 1.72, 1.91, 0.097, 0x49647a);
    for (let j = 0; j < 7; j++) k.box(a, 0.96, 42.5 + j * 0.499, 1.63, 1.15, 0.111, 0x546d7b);
    for (let m = -1; m <= 1; m++)
      k.box(2 + s * (6.45 + m * 1.29), 1.401, 44.47, 0.242, 0.046, 0.28, 0x2cffdd, 0, 1);
  }
  for (let j = 0; j < 11; j++) k.box(-7.5 + 1.9 * j, 4.286, 44, 0.059, 0.052, 4.1, cream, 0, 1);
  stamp(2, 44, 16, 6, 0.39, 1);
  k.round(46, 0.283, 18.8, 36, 0.116, 29, 2, 0x384654, 6);
  k.ring(46, 0.37, 18.8, 35.7, 28.77, 1.77, 0.13, 0.03, trim);
  for (let row = 0; row < 4; row++) {
    const z = [7.32, 16.12, 21.55, 30.4][row];
    for (let j = 0; j < 13; j++) k.box(29.2 + j * 2.8, 0.357, z, 0.095, 0.034, 4.92, trim);
    k.box(46, 0.36, z + (row % 2 === 0 ? -2.41 : 2.41), 33.6, 0.034, 0.08, trim);
  }
  // Adjacent blocks with a finer skyline beyond the perimeter boulevard.
  for (let a = -6; a <= 6; a++)
    for (let b = -6; b <= 6; b++) {
      const x = a * 43,
        z = b * 36;
      if (Math.abs(a) < 3 && Math.abs(b) < 3) continue;
      const far = Math.hypot(x, z),
        h = 6 + rng() ** 1.9 * Math.min(51, (far - 102) * 0.36);
      k.box(x, 0.049, z, 34, 0.14, 27, 0x34475c);
      k.box(x, 0.05, z + 16, 34, 0.029, 0.15, 0x688194);
      const w = 17 + rng() * 12,
        d = 14 + rng() * 9;
      k.box(x, h / 2, z, w, h, d, 0x435872, 0, 7);
      k.box(x, h + 0.22, z, w + 0.52, 0.51, d + 0.52, 0x1c344c);
      k.box(x - 2, h + 1, z, w * 0.5, 1.83, d * 0.5, 0x223a50);
      stamp(x, z, w, d);
      if (far < 210) {
        for (let j = -1; j <= 1; j++) {
          lights.push([x + j * 12, 1.76, z + 14.54, 4, 0xffbb6b]);
          stamp(x + 12 * j, z + 14, 6, 6, 0.61, 1);
        }
        if (rng() > 0.35) k.box(x, h - 0.25, z, w + 0.17, 0.16, d + 0.14, 0x38607d, 0, 1);
      }
    }
}

function tire(k, x, z, s) {
  for (let j = 0; j < 12; j++) {
    const wheel = (i, r, offset) => [
      x + r * Math.cos((i * TAU) / 12),
      0.394 + r * Math.sin((i * TAU) / 12),
      z + offset * s,
    ];
    const [a, b, c, d] = [
      wheel(j, 0.38, 0.152),
      wheel(j + 1, 0.38, 0.152),
      wheel(j + 1, 0.38, -0.152),
      wheel(j, 0.38, -0.152),
    ];
    k.face(
      a,
      b,
      c,
      d,
      [Math.cos(((j + 0.5) * TAU) / 12), Math.sin(((j + 0.5) * TAU) / 12), 0],
      0x142130,
    );
    const p = wheel(j, 0.24, 0.154),
      q = wheel(j + 1, 0.24, 0.154),
      center = wheel(0, 0, 0.154);
    k.face(a, b, q, p, [0, 0, s], 0x142130);
    k.face(p, q, center, center, [0, 0, s], j % 2 ? 0xc1d0d8 : 0x636f7c);
  }
}
function vehicle(color) {
  const k = new Kit();
  k.round(0, 0.67, 0, 4.32, 0.72, 1.85, 0.38, color, 0, 2);
  k.round(-0.17, 1.08, 0, 2.39, 0.58, 1.67, 0.39, 0x172938, 4, 2);
  for (const s of [-1, 1]) {
    const base = -0.17 + s * 1.65,
      top = -0.17 + s * 1.079;
    const a = [base, 0.987, -0.72],
      b = [base, 0.987, 0.72],
      c = [top, 1.412, 0.72],
      d = [top, 1.412, -0.72];
    k.face(a, b, c, d, [s * 0.618, 0.79, 0], 0x112337, 4);
    k.beam(a, d, 0.067, color);
    k.beam(b, c, 0.067, color);
  }
  k.box(2.171, 0.602, 0, 0.039, 0.269, 1.01, 0x182531);
  k.round(-0.21, 1.399, 0, 2.26, 0.126, 1.54, 0.44, color, 0, 2);
  k.box(-0.19, 1.466, 0, 1.43, 0.035, 1.12, 0x192735, 0, 4);
  for (const s of [-1, 1]) {
    k.box(-0.3, 1.17, s * 0.84, 0.12, 0.49, 0.042, color);
    k.box(0.887, 0.985, s * 0.917, 0.213, 0.102, 0.21, color);
    k.box(0.019, 0.43, s * 0.929, 1.78, 0.076, 0.047, 0x475566);
    k.box(2.128, 0.81, s * 0.587, 0.119, 0.15, 0.48, 0xeaffff, 0, 1);
    k.box(-2.127, 0.84, s * 0.587, 0.116, 0.135, 0.48, 0xff341f, 0, 1);
    for (const a of [-1, 1]) {
      tire(k, a * 1.35, s * 0.82, s);
    }
  }
  return k.build();
}
function beams(scene, uniforms, count) {
  const mat = new T.ShaderMaterial({
    uniforms,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;
 void main(){
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position.x*12.+1.6,.209,position.y*4.35,1.);
 }`,
    fragmentShader: `varying vec2 st;uniform float day;
 void main(){
   float p=st.x-.548;
   float side=abs(st.y-.5);
   float intensity=pow(max(0.,1.-abs(p)*2.3),2.);
   intensity*=1.-smoothstep(.046,.1+max(p,0.)*.7,abs(side-.144));
   vec3 col=mix(vec3(1.,.125,.04),vec3(.67,.89,1.),step(-.18,p));
   gl_FragColor=vec4(col,intensity*(1.-day*.9));
 }`,
  });
  return makeInstances(scene, new T.PlaneGeometry(), mat, count);
}
export function mobility(scene, { solid, stamp }, uniforms) {
  const colors = [0xcedde9, 0x667e96, 0x263447, 0x98a5b2, 0xc3734d, 0xf2e9e0];
  const groups = colors.map(() => []);
  const circuits = [-2.5, 2.5].map((lane) => circuit(84, 54, 14, lane));
  const rng = random(117);
  const spots = Array.from({ length: 48 }, (_, i) => i);
  for (let i = 0; i < 34; i++) {
    const j = spots.splice(Math.floor(rng() * spots.length), 1)[0],
      row = Math.floor(j / 12);
    const x = 30.6 + (j % 12) * 2.8,
      z = [7.32, 16.12, 21.55, 30.4][row];
    stamp(x, z, 1.92, 3.8, 0.92);
    groups[i % 6].push({ x, y: 0.33, z, yaw: row % 2 ? TAU / 4 : -TAU / 4 });
  }
  const count = 28;
  const lamps = beams(scene, uniforms, count);
  for (let i = 0; i < count; i++) {
    groups[i % 6].push({
      lane: i % 2,
      s: ((Math.floor(i / 2) + rng() * 0.65) * circuits[i % 2].length * 2) / count,
      id: i,
    });
  }
  const fleet = groups.map((g, j) => makeInstances(scene, vehicle(colors[j]), solid, g.length));
  groups.forEach((g, j) =>
    g.forEach(({ x, y, z, yaw, id }, i) => {
      if (id == null) fleet[j].put(i, x, y, z, yaw);
    }),
  );
  const arrows = new Kit();
  for (const s of [0, 1]) {
    const lane = circuits[s];
    for (let i = 0; i < 84; i++) {
      const [x, z, rot] = lane.at((lane.length * i) / 84);
      arrows.box(x, 0.206, z, 6.53, 0.046, 0.31, s ? 0x38ffdb : 0x47bdff, rot, 1);
    }
  }
  const guide = arrows.mesh(scene, solid);
  const walk = new Kit();
  walk.box(0, 0.92, 0, 0.47, 0.81, 0.31, 0xeaddcb);
  walk.cylinder(0, 1.54, 0, 0.203, 0.39, 0xb77b5a);
  for (const s of [1, -1]) walk.box(s * 0.142, 0.342, 0.096 * s, 0.152, 0.68, 0.196, 0x182a37);
  const people = makeInstances(scene, walk.build(), solid, 33);
  const path = circuit(14, 14, 13, 0);
  return (t, traffic) => {
    guide.visible = traffic;
    groups.forEach((group, j) => {
      group.forEach(({ lane, s, id }, i) => {
        if (id == null) return;
        let [x, z, rot] = circuits[lane].at(s + t * (lane === 0 ? -6.6 : 7.83));
        if (lane === 0) rot += Math.PI;
        fleet[j].put(i, x, 0.175, z, rot);
        lamps.put(id, x, 0, z, rot);
      });
      fleet[j].instanceMatrix.needsUpdate = true;
    });
    lamps.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 33; i++) {
      const [x, z, a] = path.at(i * 13 + t * (i % 2 ? 1.08 : -1.26));
      const b = i > 14;
      people.put(
        i,
        b ? x * 1.22 - 49 : x + 2,
        0.279 + 0.027 * Math.sin(t * 8 + i),
        b ? z * 1.16 + 17 : z + 22,
        a,
      );
    }
    people.instanceMatrix.needsUpdate = true;
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  V,
  lit,
  tau,
  cos,
  sin,
  seed,
  sign,
  glints,
  shade,
  uniforms,
  generate,
  currents,
} from '../../shared/frontier/world.js';
import { hubs } from './flow.js';
const dark = 0x172337,
  slate = 0x3e5265,
  silver = 0x94b4c4;
const p2 = Math.PI / 2;
const axis = [0, 1, 0];
const lamps = () => ({
  cyan: lit(0x52dfff, 2.6),
  ivory: lit(0xffdea7, 2.4),
  amber: lit(0xff8032, 2.9),
  mint: lit(0x4cbed2, 1.5),
});
function lighting(ctx, world) {
  const batch = ctx.fabric.batch(world, false),
    lights = [];
  function beam(a, b, w, c) {
    batch.beam(a, b, w, c);
  }
  function post(x, z, y, bend, length = 1.02) {
    const top = [x + bend * 0.115, y + length, z],
      head = [x + bend * 0.331, y + length + 0.039, z];
    batch.pipe([x, y, z], top, 0.019, slate, 6);
    batch.pipe(top, head, 0.026, silver, 6);
    lights.push([...head, 0.493, 0xffae65]);
  }
  function dot(x, y, z, size, c) {
    lights.push([x, y, z, size, c]);
  }
  function flush() {
    batch.flush();
    glints(world, lights, ctx.pixels, 6.8);
  }
  return { beam, post, dot, flush };
}
function district(ctx, world, light) {
  const b = ctx.fabric.batch(world, false),
    paint = lamps();
  const rand = seed(1520);
  for (const side of [-1, 1]) {
    b.box(side * 78, 0.18, 0, 142, 0.95, 280, 0x1a2839);
    b.box(side * 7.2, 0.19, 0, 0.41, 1.07, 170, slate);
    b.box(side * 7.06, 0.674, 0, 0.09, 0.14, 164, paint.cyan);
    b.box(side * 7.51, 0.773, 0, 0.76, 0.23, 149, 0x1a3c38);
    b.box(side * 16, 0.71, 0, 10.92, 0.14, 133, dark);
    for (let i = -58; i <= 58; i++) {
      const z = i * 0.931,
        x = side * (7.45 + 0.15 * rand());
      const r = 0.143 + 0.104 * rand();
      if (Math.abs(z - 3.4) < 1.75 || Math.abs(z - 18) < 1.75) continue;
      b.disc(x, 1.059, z, 0.022, 0.45, 0x0e161e, 5);
      b.ball(
        x,
        1.39,
        z,
        r * 0.85,
        r * 1.67,
        r,
        [0x053536, 0x175347, 0x305541][(i % 3) + 1] || 0x164431,
        6,
      );
      if (i % 3 === 0) light.post(side * 7.89, z, 0.84, side);
    }
    for (let j = 0; j < 5; j++) {
      const x = side * (10.9 + j * 5.4);
      b.box(x, 0.668, 0, 0.046, 0.019, 138, j % 2 ? paint.mint : paint.ivory);
    }
    for (let i = 0; i < 38; i++) {
      b.box(side * 37, 0.68, -86 + i * 4.6, 58, 0.038, 0.096, i % 2 ? 0x615756 : 0x685858);
      for (let j = 0; j < 9; j++)
        light.dot(side * (11 + j * 5.7), 0.717, -86 + i * 4.6, 0.51, 0xffaf65);
    }
  }
  for (const h of hubs) {
    const { x, z, height } = h;
    const base = h.code === 'CEN' ? 5.38 : 3.89;
    b.disc(x, 0.24, z, base, 1.05, dark, 56);
    b.disc(x, 0.615, z, base + 0.053, 0.082, paint.cyan, 56);
    b.disc(x, 0.827, z, base * 0.91, 0.359, slate, 56);
    for (let j = 0; j < 2; j++) {
      b.disc(x, 1.64 + j * 1.03, z, base * 0.84 - j * 0.18, 1.28, 0x163043, 48);
      b.disc(x, 2.179 + j * 1.03, z, base * 0.87 - j * 0.18, 0.17, slate, 48);
      b.disc(x, 2.28 + j * 1.03, z, base * 0.856 - j * 0.18, 0.043, paint.ivory, 56);
    }
    for (const y of [4.19, 8.14, 15.72]) {
      const rad = (y === 8.14 ? 1 : 0.77) * base;
      b.disc(x, y, z, rad, 0.331, 0x32435a, 64);
      b.disc(x, y + 0.182, z, rad + 0.04, 0.076, paint.mint, 64);
      b.disc(x, y - 0.387, z, rad * 0.87, 0.69, 0x1c2938, 64);
      b.disc(x, y + 0.343, z, rad * 0.872, 0.232, 0x253c45, 56);
      b.disc(x, y - 0.239, z, rad * 0.96, 0.084, paint.ivory, 64);
      for (let k = 0; k < 30; k++) {
        const a = (k * tau) / 30,
          dx = sin(a),
          dz = cos(a);
        b.beam(
          [x + dx * rad * 0.72, y - 1.484, z + dz * rad * 0.72],
          [x + dx * rad, y, z + dz * rad],
          0.079,
          0x557280,
        );
        light.dot(x + dx * rad, y + 0.427, z + dz * rad, 0.185, k % 3 ? 0x3de3ff : 0xffb351);
        const sz = 0.189 + 0.1 * rand();
        b.ball(
          x + dx * rad * 0.921,
          y + 0.49,
          z + dz * rad * 0.921,
          sz,
          sz * 1.54,
          sz,
          0x115143,
          5,
        );
      }
    }
    // Swept steel ribs follow the same twist and lean as the glass skin.
    const main = h.code === 'CEN',
      w = main ? 4.1 : 3.55;
    for (let j = 0; j < 8; j++) {
      const ang = (tau * (j + 0.5)) / 8,
        fx = 0.5 * Math.sign(cos(ang)) * Math.abs(cos(ang)) ** 0.74,
        fz = 0.5 * Math.sign(sin(ang)) * Math.abs(sin(ang)) ** 0.74;
      let last;
      for (let k = 0; k <= 21; k++) {
        const v = k / 21,
          a = 0.62 * v,
          r = w * (1.035 - 0.295 * v + 0.06 * cos(7.1 * v));
        const pt = [
          x + r * (fx * cos(a) + fz * sin(a)) + 0.194 * w * sin(v * Math.PI),
          0.78 + height * v,
          z + r * (fz * cos(a) - fx * sin(a)),
        ];
        if (last) b.beam(last, pt, j % 2 ? 0.074 : 0.051, j % 2 ? 0x728da6 : paint.mint);
        last = pt;
      }
    }
    const y = height + 0.74;
    b.disc(x, y, z, w * 0.39, 0.221, dark, 48);
    b.disc(x, y + 0.129, z, w * 0.39, 0.042, paint.cyan, 48);
    b.disc(x, y + 0.28, z, w * 0.33, 0.325, slate, 48);
    for (let j = 0; j < 5; j++)
      b.disc(
        x,
        y + 0.54 + j * 0.36,
        z,
        w * (0.294 - j * 0.043),
        0.32,
        j === 1 || j === 3 ? paint.ivory : 0x283b53,
        28,
      );
    b.disc(x, y + 2.17, z, 0.105, 3.92, silver, 8);
    b.disc(x, y + 3.87, z, 0.038, 1.94, paint.cyan, 8);
    light.dot(x, y + 4.86, z, 0.72, 0xff524b);
    for (let j = 0; j < 3; j++)
      b.hoop(
        x,
        y + 1.04 + j * 0.412,
        z,
        w * (0.53 - 0.075 * j),
        0.024,
        j === 0 ? paint.ivory : paint.cyan,
        p2,
        0,
        0,
        52,
      );
    // Landing pad, perimeter clearances and identification marks.
    const px = x + (h.x > 0 ? -1 : 1) * 2.915,
      pz = z + 2.001;
    b.disc(px, 16.18, pz, 1.681, 0.16, dark, 44);
    b.hoop(px, 16.305, pz, 1.491, 0.036, paint.cyan, p2, 0, 0, 44);
    b.hoop(px, 16.297, pz, 0.853, 0.022, paint.ivory, p2, 0, 0, 36);
    b.box(px, 16.31, pz, 0.561, 0.033, 0.105, paint.ivory);
    for (let d of [-1, 1]) b.box(px + d * 0.273, 16.31, pz, 0.105, 0.034, 0.841, paint.ivory);
  }
  b.flush();
}
function decks(ctx, world, light) {
  const b = ctx.fabric.batch(world, false),
    paint = lamps(),
    lanes = [];
  const roads = [
    [
      [-61, 1.41, 3.4],
      [61, 1.41, 3.4],
    ],
    [
      [-68, 1.13, 18],
      [68, 1.13, 18],
    ],
    ...[1, -1].map((s) => [
      [9.31 * s, 0.845, -74],
      [9.31 * s, 0.845, 74],
    ]),
  ];
  for (const [j, [p, q]] of roads.entries()) {
    const length = V(q).distanceTo(V(p));
    const dx = (q[0] - p[0]) / length,
      dz = (q[2] - p[2]) / length;
    const point = (l, y, w = 0) => [p[0] + dx * l - dz * w, p[1] + y, p[2] + dz * l + dx * w];
    const end = (c, i, w, d) => b.beam(point(0, i, w), point(length, i, w), d, c);
    // Define the deck by explicit world extents rather than a rotated cross-section.
    const wide = dx !== 0;
    const mid = point(length * 0.5, -0.151);
    b.box(...mid, wide ? length : 2.53, 0.271, wide ? 2.53 : length, 0x252f3d);
    for (let k = -2; k <= 2; k++)
      end(
        k === 0 ? 0xb19361 : Math.abs(k) === 2 ? paint.ivory : 0x8c9db1,
        0.023,
        k * 0.577,
        k % 2 ? 0.016 : 0.028,
      );
    for (const side of [-1, 1]) {
      end(slate, 0.072, 1.241 * side, 0.096);
      end(paint.mint, 0.11, 1.259 * side, 0.034);
      end(0x3c5064, -0.31, 0.96 * side, 0.179);
      for (let k = 0; k < length; k += 3.466)
        if (wide)
          light.post(point(k, 0, side * 1.15)[0], point(k, 0, side * 1.15)[2], p[1], -side, 0.863);
      for (let k = 0; k < 2; k++) {
        const shift = side * (0.315 + k * 0.511),
          a = point(0, 0.106, shift),
          z = point(length, 0.106, shift);
        lanes.push(side < 0 ? [a, z] : [z, a]);
      }
    }
    if (wide)
      for (let x of [-27, -16, -6.74, -3.8, 3.8, 6.74, 16, 27]) {
        b.disc(x, 0.38, p[2], 0.24, 1.44, slate, 10);
        for (const s of [-1, 1])
          b.pipe([x, 0.1, p[2]], [x + s * 0.614, 1.04, p[2]], 0.11, silver, 6);
      }
  }
  const paths = [];
  const routes = [
    [hubs[1], hubs[0]],
    [hubs[2], hubs[0]],
    [hubs[1], hubs[2]],
  ];
  for (const [j, [a, z]] of routes.entries()) {
    const A = V([a.x, 8.67, a.z]),
      B = V([z.x, 8.67, z.z]);
    const d = B.clone().sub(A).normalize(),
      ortho = V([-d.z, 0, d.x]);
    const L = A.distanceTo(B);
    const point = (t, y, w = 0) =>
      A.clone()
        .lerp(B, t)
        .addScaledVector(ortho, w)
        .add(V([0, y + 0.25 * sin(Math.PI * t), 0]))
        .toArray();
    const count = Math.round(L * 1.74);
    for (let i = 0; i < count; i++) {
      const s = i / count,
        t = (i + 1) / count;
      for (const side of [-1, 1]) {
        const w = side * 0.581;
        b.beam(point(s, 0, w), point(t, 0, w), 0.136, slate);
        b.beam(point(s, -0.072, w), point(t, -0.072, w), 0.049, paint.cyan);
        b.beam(point(s, 0.641, w), point(t, 0.641, w), 0.065, silver);
        b.pipe(point(s, 0.58, w), point(t, 0.58, w), 0.015, paint.ivory, 5);
        b.beam(point(s, i % 2 ? 0.0 : 0.66, w), point(t, i % 2 ? 0.66 : 0.0, w), 0.052, silver);
      }
      b.box(
        ...point((s + t) * 0.5, -0.032),
        L / count + 0.02,
        0.093,
        1.19,
        slate,
        0,
        -Math.atan2(d.z, d.x),
      );
      b.beam(point(s, 0.68, 0.626), point(s, 0.68, -0.626), 0.04, 0x647e88);
      if (i % 3 === 0) light.dot(...point(s, 0.61, 0.612), 0.265, 0xffce6a);
    }
    for (let sign of [-1, 1])
      paths.push(generate(26, (i) => point(sign > 0 ? i / 25 : 1 - i / 25, 0.29, sign * 0.275)));
  }
  b.flush();
  const link = currents(world, paths, {
    speed: 0.89,
    tint: 0x3bffdb,
    width: 3.16,
    radius: 0.061,
    segments: 26,
    glow: 2.14,
    base: 0.09,
  });
  const traffic = vehicles(world, lanes);
  return (s, m) => {
    link.tick(s.t);
    traffic(s.t, m.density);
  };
}
// Cars travel in the vertex shader. Lane direction and seed stay constant;
// moving hundreds of lights never rebuilds a matrix or a geometry buffer.
function vehicles(world, lanes) {
  const g = new T.BoxGeometry(1, 1, 1),
    n = lanes.length * 41;
  const u = uniforms({ tick: 0, density: 1 });
  const mat = shade(
    u,
    `uniform float tick,density;attribute vec3 start,journey;attribute vec2 route;
 varying vec3 tint;varying float signZ;
 void main(){
  float k=fract(route.x+tick*route.y);
  vec3 p=start+journey*k;
  vec3 facing=normalize(journey);
  vec3 right=vec3(facing.z,0.,-facing.x);
  vec3 local=vec3(.148,.1,.375);
  if(fract(route.x*83.71)>min(1.,density*1.48+.18))local=vec3(0.);
  p+=right*position.x*local.x+vec3(0.,position.y*local.y,0.)+facing*position.z*local.z;
  tint=vec3(.056,.076,.104)+vec3(.2)*fract(route.x*739.);
  signZ=position.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    `varying vec3 tint;varying float signZ;
 void main(){
  vec3 rgb=signZ>.32?vec3(2.6,2.81,3.41):signZ<-.32?vec3(3.9,.096,.016):tint;
  gl_FragColor=vec4(rgb,1.);
 }`,
  );
  const r = seed(114),
    start = [],
    journey = [],
    route = [];
  for (const [i, [a, b]] of lanes.entries())
    for (let k = 0; k < 41; k++) {
      start.push(...a);
      journey.push(...b.map((v, k) => v - a[k]));
      route.push((k + 0.52 * r()) / 41, (1.64 + (i % 2) * 0.44) / V(a).distanceTo(V(b)));
    }
  const obj = new T.InstancedMesh(g, mat, n);
  obj.frustumCulled = false;
  for (const [k, data, size] of [
    ['start', start, 3],
    ['journey', journey, 3],
    ['route', route, 2],
  ])
    g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(data), size));
  world.add(obj);
  return (t, d) => {
    u.tick.value = t;
    u.density.value = d;
  };
}
export function buildCity(ctx, world) {
  const light = lighting(ctx, world);
  district(ctx, world, light);
  const update = decks(ctx, world, light);
  light.flush();
  return update;
}

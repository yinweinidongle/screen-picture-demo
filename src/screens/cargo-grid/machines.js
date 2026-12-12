/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, lit, glints, sign } from '../../shared/voyage/fabric.js';
import { lane, base, packageAt, orders } from './dispatch.js';
const safety = 0xf5901c,
  steel = 0x899ca5,
  blue = 0x155595,
  iron = 0x2e3948,
  white = 0xeff6f6;
function stacker(ctx, root, idx) {
  const aisle = mount(root, 0, 0, lane * idx);
  const b = ctx.fabric.batch(aisle);
  const orange = lit(0xff8a17, 1.91);
  const led = lit(0x67ffff, 1.48);
  b.box(18.02, 0.25, 0, 3.03, 0.49, 3.38, blue);
  b.box(18.02, 11.86, 0, 3.01, 0.61, 3.48, steel);
  b.box(18.02, 12.23, 0, 3.21, 0.18, 3.5, safety);
  b.box(18.02, 11.56, 0, 2.14, 0.045, 2.69, led);
  for (const d of [-1, 1]) {
    const z = 1.527 * d;
    b.box(17.7, 6, z, 0.72, 11.77, 0.29, blue);
    b.box(17.7, 6, z + 0.16 * d, 0.41, 11.87, 0.11, safety);
    b.box(17.7, 6, z - 0.18 * d, 0.479, 11.31, 0.085, 0x8297a8);
    b.box(18.9, 6, z, 0.23, 11.47, 0.23, blue);
    b.box(18.93, 6, z - 0.116 * d, 0.119, 11.47, 0.069, white);
    b.box(17.93, 12.65, z, 0.94, 0.68, 0.39, iron);
    for (let i = 0; i < 7; i++) {
      b.box(18.38, 0.97 + i * 1.59, z, 1.1, 0.122, 0.126, 0x5988a9);
      b.beam([17.99, 0.94 + i * 1.59, z], [18.91, 2.43 + i * 1.59, z], 0.085, 0x678ca4);
    }
    for (let j = 0; j < 3; j++) {
      b.box(17.78, 0.692 + j * 0.25, z + 0.249 * d, 0.62, 0.11, 0.08, 0x28221d, 0, 0, -0.23);
    }
    b.disc(17.77, 12.97, z, 0.09, 0.42, orange, 8);
  }

  b.flush();
  sign(aisle, 'AS / RS    0' + (idx + 3), 2.28, 0.428, [19.538, 11.865, 0], Math.PI / 2, '#172b3d');
  const cage = mount(aisle, 18.02, 0, 0),
    p = ctx.fabric.batch(cage);
  p.round(0, -0.352, 0, 2.81, 0.441, 2.63, 0.073, safety);
  p.box(0, -0.512, 0, 2.68, 0.236, 2.45, iron);
  for (let k = 0; k < 13; k++)
    p.disc(-1.27 + k * 0.211, -0.101, 0, 0.096, 2.01, steel, 12, Math.PI / 2);
  for (const d of [-1, 1]) {
    p.box(0, -0.136, 1.12 * d, 2.76, 0.208, 0.18, iron);
    p.box(0, -0.104, 1.231 * d, 2.49, 0.095, 0.059, led);
    p.box(-0.32, 0.23, d * 1.272, 0.81, 1.11, 0.121, safety);
    p.box(0.93, 0.232, d * 1.272, 0.42, 1.13, 0.112, safety);
  }
  p.flush();
  const rider = mount(aisle);
  const car = ctx.fabric.batch(rider);
  car.round(0, -0.361, 0, 2.08, 0.418, 2.41, 0.091, 0xd8472b);
  car.box(0, -0.196, 0, 1.98, 0.117, 2.27, 0xcd571a);
  car.box(1.024, -0.357, 0, 0.074, 0.31, 1.64, 0x1f2c3a);
  car.box(1.079, -0.319, 0, 0.034, 0.074, 1.37, led);
  for (const v of [-1, 1]) {
    car.box(0, -0.38, v * 1.226, 1.44, 0.219, 0.116, iron);
    for (const j of [-1, 1])
      car.disc(0.814 * j, -0.31, 1.154 * v, 0.213, 0.248, 0x17212d, 16, Math.PI / 2);
  }
  car.flush();
  const fork = mount(rider),
    f = ctx.fabric.batch(fork);
  for (const a of [-1, 1]) f.box(0.63 * a, 0, 0, 0.24, 0.122, 1.57, steel);
  f.flush();
  const link = mount(rider),
    links = ctx.fabric.batch(link);
  for (const d of [-1, 1]) links.box(0.631 * d, -0.111, 0, 0.19, 0.071, 1.51, iron);
  links.flush();
  const placeholder = mount(aisle);
  if (idx !== 0) {
    const pack = ctx.fabric.batch(placeholder);
    pack.round(0, 0.41, 0, 1.67, 0.81, 1.27, 0.047, 0x4d91b7);
    pack.box(0, 0.829, 0, 1.76, 0.091, 1.37, 0x253953);
    pack.flush();
  }
  return {
    aisle,
    update(s, m) {
      const data = idx === 0 ? m : packageAt(s.t + idx * 13, Math.abs(idx) % 4);
      cage.position.y = data.mast;
      rider.position.set(data.shuttle, data.h, 0);
      fork.position.set(0, -0.071 + data.lift, data.fork);
      link.position.z = data.fork * 0.49;
      if (idx !== 0) {
        placeholder.position.set(data.x, data.y, data.z * (data.q > 40 ? 0 : 1));
        placeholder.visible = data.q < 41 && data.q > 4.41;
      }
    },
  };
}
function conveyors(ctx, root) {
  const frame = ctx.fabric.batch(root, false);
  const glow = lit(0x31f0bf, 1.64),
    bar = lit(0xff3b21, 3.11);
  const rollerGeom = ctx.cheap ? 8 : 12;
  function belt(x, z, length, alongX) {
    const width = alongX ? 1.96 : 2.36;
    frame.box(x, 0.82, z, alongX ? length : width, 0.266, alongX ? width : length, iron);
    for (const s of [-1, 1]) {
      const a = alongX ? x : x + width * 0.51 * s,
        b = alongX ? z + width * 0.51 * s : z;
      frame.box(a, 0.977, b, alongX ? length : 0.146, 0.248, alongX ? 0.142 : length, steel);
      frame.box(a, 1.101, b, alongX ? length : 0.047, 0.042, alongX ? 0.047 : length, 0xebaa3c);
      for (let i = 0; i <= length; i += 2.27) {
        const off = i - length * 0.5;
        frame.box(alongX ? a + off : a, 0.423, alongX ? b : b + off, 0.123, 0.83, 0.122, steel);
      }
    }
    const n = Math.ceil(length / 0.225);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * length) / n - length / 2;
      frame.disc(
        alongX ? x + u : x,
        base - 0.112,
        alongX ? z : z + u,
        0.101,
        width * 0.91,
        i % 6 === 0 ? 0x728996 : 0xbdc6cb,
        rollerGeom,
        alongX ? Math.PI / 2 : 0,
        0,
        alongX ? 0 : Math.PI / 2,
      );
    }
  }
  for (let i = -2; i <= 2; i++) {
    belt(20.97, i * lane, 2.89, true);
    if (i === 0) continue;
    belt(29.12, i * lane, 8.56, true);
    for (const d of [-1, 1]) {
      frame.disc(30.7, 2.12, i * lane + d * 1.247, 0.11, 2.28, safety, 12);
      frame.box(32.3, 0.46, i * lane + d * 1.22, 3.84, 0.088, 0.081, safety);
    }
    frame.box(30.7, 3.34, i * lane, 0.329, 0.422, 2.69, 0x192537);
    frame.box(30.71, 3.08, i * lane, 0.18, 0.074, 2.42, glow);
    sign(
      root,
      orders.find((o) => o[5] === i * lane)[6],
      1.39,
      0.339,
      [30.877, 3.33, i * lane],
      Math.PI / 2,
      '#fff',
      0,
      true,
    );
    frame.box(33.29, 1.27, i * lane, 0.28, 0.47, 2.32, 0x9c4a27);
  }

  belt(23.62, 0, 33.91, false);
  for (const x of [21.33]) {
    for (const d of [-1, 1]) {
      frame.box(x, 1.71, d * 1.109, 0.237, 3.36, 0.245, blue);
      frame.box(x, 2.624, d * 1.09, 0.44, 0.86, 0.295, steel);
      frame.box(x, 2.39, d * 1.302, 0.23, 0.19, 0.074, glow);
    }
    frame.box(x, 3.369, 0, 0.708, 0.387, 2.67, iron);
    frame.box(x, 3.084, 0, 0.476, 0.217, 0.69, 0x79848f);
    frame.box(x, 2.902, 0, 0.128, 0.101, 0.56, bar);
    frame.box(x, 1.151, 0, 0.035, 0.052, 1.987, bar);
  }
  frame.flush();
  const beam = mesh(
    root,
    new T.PlaneGeometry(1.984, 1.717),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 st;void main(){
      float a=1.-smoothstep(.0,.04,abs(st.x-.5)-.44*(1.-st.y*.76));
      gl_FragColor=vec4(1.,.05,.017,a*(.32+.27*st.y));
    }`,
    }),
    21.33,
    2.02,
    0,
    false,
  );
  beam.rotation.y = Math.PI / 2;
  const scan = glints(root, [[21.343, 2.882, 0, 0.947, 0xff2917]], ctx.pixels, 1.88);
  const push = mount(root);
  const e = ctx.fabric.batch(push);
  e.box(0, 1.42, 0, 0.14, 0.497, 1.24, safety);
  e.box(0, 1.6, 0, 0.19, 0.091, 1.19, glow);
  e.flush();
  return {
    update(m) {
      push.position.set(22.462 + 2.32 * Math.min(1, m.exit * 3.5), 0, m.target);
      push.visible = m.q > 51 && m.q < 58;
      scan.material.uniforms.power.value = m.scan > 0.37 && m.scan < 0.77 ? 3.53 : 1.07;
    },
  };
}
export function equipment(ctx) {
  const root = mount(ctx.scene);
  const rows = Array.from({ length: 5 }, (_, i) => stacker(ctx, root, i - 2));
  const system = conveyors(ctx, root);
  const box = mount(ctx.scene);
  const b = ctx.fabric.batch(box);
  b.round(0, 0.47, 0, 1.79, 0.924, 1.35, 0.07, 0xff9126);
  b.round(0, 0.974, 0, 1.884, 0.113, 1.437, 0.034, 0xfebd36);
  b.box(0, 0.1, 0, 1.794, 0.091, 1.376, 0x30425a);
  b.box(0, 0.775, 0, 1.819, 0.143, 1.368, 0x3d4050);
  b.box(0, 1.032, 0, 0.433, 0.011, 1.29, 0xbf6722);
  b.box(-0.359, 1.041, 0.18, 0.55, 0.012, 0.67, white);
  b.box(0.42, 0.439, 0, 0.543, 0.41, 1.369, white);
  b.box(0, 0.459, -0.166, 1.83, 0.43, 0.629, white);
  for (let i = 0; i < 17; i++) {
    const a = (i - 8) * 0.026;
    b.box(0.42 + a, 0.463, 0, 0.011 + (i % 3) * 0.004, 0.23, 1.38, iron);
    b.box(0, 0.5, a - 0.169, 1.839, 0.281, 0.014 + (i % 2) * 0.006, iron);
    b.box(-0.34 + a, 1.054, 0.166, 0.013 + (i % 3) * 0.004, 0.007, 0.492, iron);
  }
  b.flush();

  const labels = orders.map((o) =>
    sign(box, o[0], 0.869, 0.33, [-0.32, 0.451, 0.688], 0, '#1b2b3f'),
  );
  return {
    root,
    box,
    rows,
    update(s, m) {
      rows.forEach((r) => r.update(s, m));
      system.update(m);
      box.position.set(m.x, m.y, m.z);
      labels.forEach((l, i) => (l.visible = s.order === i));
    },
  };
}

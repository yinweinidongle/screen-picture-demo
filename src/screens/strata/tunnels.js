/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, glints, lit, metal, sign, tiled } from '../../shared/voyage/fabric.js';
import { stream } from '../../shared/voyage/current.js';
import { levels, stations, railZ as z } from './geology.js';
import { seed } from '../../shared/voyage/math.js';
const yellow = 0xfbb42d,
  steel = 0x66737b,
  iron = 0x1d2531,
  copper = 0xaa4b28;
function rolling(ctx, parent) {
  const root = mount(parent);
  const b = ctx.fabric.batch(root);
  const random = seed(466),
    cars = [],
    loads = [];
  const lamp = lit(0xffeca7, 5);
  for (let k = 0; k < 4; k++) {
    const x = -k * 3.81;
    b.box(x, 0.82, 0, 3.43, 0.4, 1.76, iron);
    b.box(x, 0.99, 0, 3.51, 0.21, 1.84, steel);
    b.box(x + 1.91, 0.84, 0, 0.82, 0.21, 0.38, 0x858389);
    for (const side of [-1, 1])
      for (const d of [-1, 1]) {
        b.disc(x + 0.98 * side, 0.51, 0.68 * d, 0.318, 0.28, 0x23303b, 16, Math.PI / 2);
        b.disc(x + 0.98 * side, 0.51, 0.84 * d, 0.167, 0.069, steel, 16, Math.PI / 2);
      }
    if (k) {
      const tub = mount(root, x, 1.11, 0);
      cars.push(tub);
      const batch = ctx.fabric.batch(tub);
      batch.box(0, 0.08, 0, 2.81, 0.16, 1.47, yellow);
      for (const v of [-1, 1]) {
        batch.box(0, 0.62, v * 0.87, 3.13, 1.25, 0.1, 0x8d4926, v * 0.244);
        batch.box(v * 1.49, 0.62, 0, 0.12, 1.27, 1.85, yellow, 0, 0, -v * 0.22);
        batch.box(0, 1.2, v * 1.04, 3.31, 0.1, 0.139, yellow);
        for (let i = -1; i <= 1; i++)
          batch.box(i, 0.62, 0.976 * v, 0.18, 1.21, 0.1, 0xca7731, v * 0.24);
      }
      batch.flush();
      const ore = mount(tub, 0, 0.1, 0);
      loads.push(ore);
      const bin = ctx.fabric.batch(ore);
      for (let j = 0; j < 42; j++) {
        const a = random() * 2.52 - 1.26,
          d = random() * 1.42 - 0.71;
        bin.ball(
          a,
          0.96 + random() * 0.35 - 0.29 * (a * a * 0.35 + d * d),
          d,
          0.34,
          0.36,
          0.28,
          random() < 0.7 ? 0x332f2e : 0x5c5049,
          7,
        );
      }
      bin.flush();
      continue;
    }
    b.round(0.72, 1.43, 0, 1.85, 0.92, 1.76, 0.14, yellow);
    b.box(-0.72, 1.9, 0, 1.63, 1.77, 1.78, yellow);
    b.box(-0.72, 2.19, 0, 1.68, 0.86, 1.83, 0x12324b);
    b.box(-0.72, 2.89, 0, 1.92, 0.18, 1.99, iron);
    for (const d of [-1, 1]) {
      b.box(-1.43, 2.22, d * 0.91, 0.108, 0.99, 0.12, yellow);
      b.box(0.022, 2.22, d * 0.91, 0.108, 0.99, 0.12, yellow);
      b.disc(1.64, 1.62, 0.64 * d, 0.142, 0.13, lamp, 12, 0, 0, Math.PI / 2);
      for (let i = 0; i < 8; i++)
        b.box(0.35 + i * 0.146, 1.41, 0.899 * d, 0.069, 0.39, 0.045, iron);
      b.pipe([-1.74, 0.92, d * 0.97], [-1.74, 1.88, d * 0.97], 0.054, yellow);
    }
  }
  b.flush();
  sign(root, 'M - 07', 1.13, 0.31, [-0.73, 1.41, 0.909], 0, '#19222f');
  glints(
    root,
    [
      [1.88, 1.65, 0.72, 2.64, 0xffe7ab],
      [1.88, 1.65, -0.72, 2.64, 0xffe7ab],
      [-0.69, 3.11, 0, 2.58, 0xff742c],
    ],
    ctx.pixels,
    1.8,
  );
  const point = new T.PointLight(0xffbe68, 10, 7, 1.67);
  point.position.set(3.13, 1.76, 0);
  root.add(point);
  return {
    root,
    update(m) {
      root.position.set(m.x, m.level, z);
      cars.forEach((g) => (g.rotation.x = -m.tip * 0.73));
      loads.forEach((g) => {
        g.visible = m.fill > 0.015;
        g.scale.y = m.fill;
      });
    },
  };
}
export function adits(ctx) {
  const root = mount(ctx.scene),
    shells = mount(root),
    pipework = mount(root);
  const b = ctx.fabric.batch(shells);
  const random = seed(12);
  const mat = metal(0x827a76, 0.04, 0.94, {
    map: tiled(ctx.texture('rock'), 16, 1),
    side: T.DoubleSide,
  });
  const wall = metal(0x73675c, 0.04, 0.91, { map: tiled(ctx.texture('rock'), 1, 8) });
  const warm = lit(0xffce88, 2.05),
    white = lit(0x8ce2ff, 2);
  const lightPoints = [],
    flows = [],
    exhaust = [];
  for (let k = 0; k < levels.length; k++) {
    const y = levels[k];
    b.box(0, y - 0.34, z, 102, 0.68, 6.54, 0x564c46);
    b.box(0, y + 2.46, z - 3.37, 103, 5.53, 0.51, mat);
    b.box(0, y + 5.26, z, 102, 0.48, 6.5, mat);
    for (const dir of [-1, 1]) {
      b.box(50.22 * dir, y + 2.43, z, 0.64, 5.36, 6.62, iron);
      b.box(0, y + 0.208, z + 0.68 * dir, 99, 0.134, 0.122, 0x8d9293);
      b.box(0, y + 0.302, z + 0.68 * dir, 98, 0.043, 0.169, 0xc6c9c3);
      b.pipe(
        [-49, y + 4.73, z + dir * 1.27],
        [49, y + 4.73, z + dir * 1.27],
        0.19,
        dir < 0 ? 0x25535f : 0x7f523a,
      );
    }
    for (let i = -49; i <= 49; i++) {
      b.box(i, y + 0.084, z, 0.27, 0.17, 2.3, 0x4c3724);
      if (i % 4 === 0) {
        b.box(i, y + 1.87, z - 2.97, 0.17, 3.75, 0.21, steel);
        b.box(i, y + 4.86, z, 0.17, 0.26, 5.44, steel);
        b.beam([i, y + 3.3, z - 2.89], [i, y + 4.85, z - 1.63], 0.21, steel);
        b.box(i, y + 4.67, z - 1.78, 1.74, 0.12, 0.24, k === 1 ? warm : white);
        lightPoints.push([i, y + 4.44, z - 1.62, 2.22, k === 1 ? 0xffb044 : 0x77e2ff]);
        b.box(i, y + 1.45, z - 2.81, 0.43, 0.65, 0.26, i % 3 ? iron : copper);
        b.box(i, y + 0.36, z - 2.62, 0.83, 0.7, 0.77, 0x5c5042);
      }
      if (i % 8 === -1 || i % 8 === 7) {
        b.box(i, y + 1.74, z + 2.97, 0.22, 3.53, 0.19, steel);
        b.box(i, y + 1.23, z + 2.96, 0.25, 0.29, 0.22, yellow);
        b.beam([i, y + 3.42, z + 2.96], [i, y + 4.93, z + 1.74], 0.21, steel);
      }
      if (i % 7 === 0) {
        b.box(i, y + 2.26, z - 3.08, 1.48, 1.42, 0.12, 0x8f5f21);
        for (let w = 0; w < 3; w++)
          b.box(i - 0.44 + 0.43 * w, y + 2.28, z - 2.98, 0.17, 1.24, 0.14, iron, 0, 0, -0.29);
      }
    }
    for (let q = 0; q < 4; q++) {
      const x = -50 + random() * 92;
      for (let i = 0; i < 24; i++)
        b.ball(
          x + random() * 5,
          y + 0.24,
          z - 2.51 + random() * 0.88,
          0.62 * random(),
          0.85 * random(),
          0.49 * random(),
          0x4a3d38,
          6,
        );
    }
    flows.push([
      [-42, 3, z - 1.84],
      [-42, y + 5, z - 1.84],
      [-40, y + 3, z - 1.84],
      [2, y + 3, z - 1.84],
      [6, y + 3, z - 2],
      [18, y + 3, z - 19],
    ]);
    exhaust.push([
      [18, y + 3, z - 19],
      [28, y + 3, z - 18],
      [30, y + 3, z + 0.6],
      [33, y + 3, z + 0.6],
      [35, y + 5, z + 0.6],
      [35, 4, z + 0.6],
    ]);
  }
  for (const x of stations) {
    b.box(x, -19, z - 2.66, 5.43, 47, 0.53, wall);
    for (let j = 0; j < 2; j++) {
      b.box(x + 4.86 * (j - 0.5), -19, z - 1.44, 0.24, 47, 2.36, steel);
      b.pipe(
        [x + (j - 0.5) * 1.7, -42, z - 0.62],
        [x + (j - 0.5) * 1.7, 15, z - 0.62],
        0.063,
        0x8097a4,
      );
    }
    for (let y = -41; y < 4; y += 2) {
      b.box(x, y, z - 2.35, 5.34, 0.138, 0.18, steel);
      b.box(x - 1.84, y, z - 2.23, 0.45, 0.17, 0.12, warm);
    }
  }
  b.flush();
  glints(shells, lightPoints, ctx.pixels, 1.17);
  const inbound = stream(pipework, flows, { color: 0x29efff, loops: 11, r: 0.38, gain: 1.2 });
  const outbound = stream(pipework, exhaust, { color: 0xff6721, loops: 8, r: 0.38, gain: 1.16 });
  const lift = mount(shells, 35, 0, z);
  const c = ctx.fabric.batch(lift);
  for (let j = 0; j <= 4; j++) c.box(0, j * 0.89, 0, 2.7, 0.25, 2.22, steel);
  for (const i of [-1, 1]) {
    c.box(1.31 * i, 1.77, 0, 0.11, 3.83, 2.21, yellow);
    c.box(1.14 * i, 1.77, 1.12, 0.078, 3.82, 0.16, warm);
  }
  c.flush();
  const train = rolling(ctx, shells);
  return {
    root,
    shells,
    train: train.root,
    update(s, m) {
      train.update(m);
      lift.position.y = m.hoist;
      pipework.visible = s.view === 3 || s.vent;
      inbound.seek(s.gasTime, 0.95);
      outbound.seek(s.gasTime, 0.97);
    },
  };
}

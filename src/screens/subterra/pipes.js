/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, lit, metal, sign, glints } from '../../shared/voyage/fabric.js';
import { stream } from '../../shared/voyage/current.js';
import { branches, types } from './network.js';
import { tau } from '../../shared/voyage/math.js';
const steel = 0x92afbd,
  gun = 0x2a4859;
export const offsetOf = (k) => [0, 0.94, -1.21][k];
export const zOf = (k) => [6.3, 9.88, 13.81][k];
function network(ctx, k) {
  const parent = mount(ctx.scene);
  const [, , color, y] = types[k];
  const b = ctx.fabric.batch(parent);
  const displacement = offsetOf(k);
  const wall = metal(0x3f6071, 0.66, 0.3);
  const rim = lit(color, 1.12);
  const z = zOf(k),
    loop = k !== 2;
  const spine = [
    [-32, y, z],
    [31.8, y, z],
    [32.24, y, z - 0.48],
    [32.24, y, -15.96],
    [31.8, y, -16.39],
    [-31.74, y, -16.39],
    [-32.17, y, -16.08],
    [-32.17, y, z - 0.61],
    [-32, y, z],
  ];
  const org = stream(parent, [k === 2 ? spine.reverse() : spine], {
    r: 0.461,
    sides: 16,
    color,
    loops: 21,
    steps: 224,
  });
  const parts = [],
    shafts = [];
  for (let x = -30; x <= 30; x += 3) {
    b.disc(x, y, z, 0.506, 0.16, steel, 20, 0, 0, Math.PI / 2);
    b.disc(x, y, -16.39, 0.516, 0.23, gun, 20, 0, 0, Math.PI / 2);
    if (x % 6 === 0) {
      b.box(x, y - 0.582, z, 0.59, 0.23, 0.88, gun);
      b.box(x, y - 0.78, z, 0.84, 0.18, 1.07, steel);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = branches[i][0] + displacement;
    const paths = [];
    for (const end of [-16.47, 18.12]) {
      let pts = [
        [x, y, z],
        [x, y, end],
      ];
      if (k === 2 && i === 3 && end < 0) {
        pts = [
          [x, y, z],
          [x, y, 12.42],
          [26.76, y, 12.42],
          [26.76, y, 1.25],
          [x, y, 1.25],
          [x, y, end],
        ];
      }
      paths.push(loop ? pts : pts.reverse());
    }
    b.disc(x, y, z, 0.693, 0.588, wall, 20);
    b.disc(x, y + 0.376, z, 0.562, 0.27, rim, 20);
    b.disc(x, y + 0.513, z, 0.393, 0.057, 0x0d2431, 20);
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      b.disc(x + 0.492 * Math.cos(a), y + 0.525, z + 0.492 * Math.sin(a), 0.061, 0.034, steel, 8);
    }
    for (const zz of [-13, -7, 0.4, 11.64, 18.09]) {
      if (k === 2 && i === 3 && zz === 11.64) continue;
      if (Math.abs(zz - z) < 1) continue;
      b.disc(x, y, zz, 0.356, 0.19, 0x9caeb5, 16, Math.PI / 2);
    }
    for (const zz of [-14.43, -5.44, 1.25, 17.1]) {
      const side = zz < 0 ? -1 : 1;
      for (const d of [-1, 1]) {
        const v = x + d * 4.96;
        if (k === 2 && zz === 1.25 && i >= 2) {
          if (d === 1)
            paths.push([
              [x, y, zz],
              [x, y, -0.63],
            ]);
          else {
            const px = i === 2 ? 16.83 : 21.99;
            paths.push([
              [px, -8.52, 3.19],
              [px, -8.52, 2.52],
              [px, y, 1.25],
              [x, y, 1.25],
            ]);
          }
          continue;
        }
        const pts = [
          [x, y, zz],
          [v - d * 0.37, y, zz],
          [v, y, zz + side * 0.31],
          [v, y, zz + side * 1.68],
          [v, y + 0.46, zz + side * 2.08],
        ];
        paths.push(loop ? pts : pts.reverse());
        shafts.push({ x: v, z: zz + side * 2.08, side });
        b.disc(v, y + 0.66, zz + side * 2.08, 0.201, 0.31, steel, 12);
      }
      b.ball(x, y, zz, 0.381, 0.384, 0.411, wall, 12);
    }
    const main = stream(parent, paths.slice(0, 2), {
      color,
      r: 0.298,
      sides: 14,
      loops: 6,
      steps: 132,
    });
    const out = stream(parent, paths.slice(2), { color, r: 0.147, sides: 11, loops: 3 });
    parts.push([main, out]);
  }
  // Every riser in this system shares its moving top. Store the rear
  // shafts first so the cutaway only needs to change the instance count.
  shafts.sort((a, b) => a.side - b.side);
  const rear = shafts.filter((o) => o.side < 0).length;
  const risers = new T.InstancedMesh(
    new T.CylinderGeometry(0.139, 0.139, 1, 10),
    rim,
    shafts.length,
  );
  const placement = new T.Matrix4();
  shafts.forEach(({ x, z }, i) => risers.setMatrixAt(i, placement.makeTranslation(x, 0, z)));
  risers.computeBoundingSphere();
  parent.add(risers);
  const structure = b.flush();
  return {
    parent,
    structure,
    parts,
    update(s, m, age, up, mode) {
      const visible = mode === 'all' || mode === k;
      parent.visible = visible;
      if (!visible) return;
      const h = up - 0.73 - y - 0.42;
      risers.scale.y = h;
      risers.position.y = y + 0.4 + h * 0.5;
      risers.count = s.view === 1 ? shafts.length : rear;
      org.seek(age, s.selected === k ? 1.16 : 0.61);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const gain = i === s.zone ? 1.5 : s.selected === k ? 0.94 : 0.48;
        p[0].seek(age * 2.1 * (1 + m.ratios[i]), gain);
        p[1].seek(age * 4.5 * (1 + m.ratios[i]), gain);
      }
    },
  };
}
export function pipeGallery(ctx) {
  const mains = types.map((_, k) => network(ctx, k));
  const bench = mount(ctx.scene),
    b = ctx.fabric.batch(bench, false);
  const blue = lit(0x4f829c, 0.45);
  b.box(0, -12.84, 0, 70, 0.79, 47, metal(0x1b3347, 0.55, 0.37));
  b.box(0, -13.37, 0, 69.21, 0.39, 46.53, 0x436177);
  for (let i = -34; i <= 34; i += 2) b.box(i, -12.41, 0, 0.032, 0.021, 46, blue);
  for (let i = -22; i <= 22; i += 2) b.box(0, -12.41, i, 69, 0.024, 0.034, blue);
  for (const d of [-1, 1]) {
    b.box(34.89 * d, -12.343, 0, 0.081, 0.078, 46.83, 0x387e9c);
    b.box(0, -12.341, 23.33 * d, 69.91, 0.073, 0.078, 0x387e9c);
    for (let j = 0; j < 84; j++)
      b.box(-33.3 + j * 0.8, -12.35, 22.78 * d, 0.046, 0.056, j % 5 === 0 ? 0.74 : 0.32, 0x6799aa);
  }
  for (const x of [-28, -18, -12, 1, 13, 18, 26, 30]) {
    for (const z of [-15.8, 7.13]) {
      if (z > 0 && x >= 12 && x <= 25) continue;
      b.box(x, -7.9, z, 0.26, 9, 0.34, gun);
      b.box(x, -12.12, z, 0.95, 0.47, 0.93, steel);
      for (const k of [0, 1, 2]) {
        const y = types[k][3];
        const end = z < 0 ? -16.39 : zOf(k);
        b.box(x, y - 0.593, (z + end) * 0.5, 0.37, 0.231, Math.abs(z - end) + 0.84, 0x4e7287);
      }
    }
  }
  b.flush();
  const ages = [0, 0, 0];
  let last = 0;
  return {
    bench,
    mains,
    update(s, m, up) {
      const mode = s.view === 2 ? s.selected : s.view === 3 ? 0 : s.view === 4 ? 2 : 'all';
      mains.forEach((p, k) => {
        ages[k] += (s.t - last) * (0.014 + (0.026 * m.gross[k]) / 900);
        p.update(s, m, ages[k], up, mode);
      });
      last = s.t;
    },
  };
}
export function house(ctx) {
  const root = mount(ctx.scene, -24, -5.92, 14.55);
  const b = ctx.fabric.batch(root);
  const chrome = metal(0xb5d6df, 0.79, 0.23);
  const fan = [],
    dots = [];
  b.box(0, 0, 0, 12.11, 0.53, 8.14, 0x4c6879);
  b.box(0, 0.28, 0, 11.81, 0.095, 7.87, 0x283e51);
  for (let i = 0; i < 28; i++) b.box(-5.68 + i * 0.423, 0.345, 0, 0.041, 0.028, 7.57, 0x527589);
  const paths = [];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.46;
    b.box(x, 0.62, -0.28, 2.42, 0.51, 4.12, 0x516479);
    b.box(x, 0.932, -0.28, 2.17, 0.14, 3.87, steel);
    b.disc(x, 1.79, -0.83, 0.688, 2.02, 0x115786, 30, Math.PI / 2);
    for (let k = 0; k < 20; k++) {
      const a = (tau * k) / 20;
      b.box(
        x + 0.699 * Math.sin(a),
        1.79 + 0.699 * Math.cos(a),
        -0.81,
        0.044,
        0.13,
        1.74,
        0x35749e,
        0,
        0,
        -a,
      );
    }
    b.disc(x, 1.79, 0.31, 0.47, 0.37, chrome, 30, Math.PI / 2);
    b.disc(x, 1.79, 0.94, 0.912, 0.93, 0x197bac, 36, Math.PI / 2);
    b.hoop(x, 1.79, 1.426, 0.836, 0.087, chrome);
    b.disc(x, 1.79, 1.432, 0.757, 0.13, 0x071d2b, 36, Math.PI / 2);
    const g = mount(root, x, 1.79, 1.53),
      p = ctx.fabric.batch(g);
    for (let k = 0; k < 7; k++) {
      const a = (k * tau) / 7;
      p.box(
        0.413 * Math.sin(a),
        0.413 * Math.cos(a),
        0,
        0.23,
        0.54,
        0.105,
        0x84bfd9,
        0,
        0,
        -a - 0.24,
      );
    }
    p.disc(0, 0, 0.071, 0.196, 0.24, chrome, 20, Math.PI / 2);
    p.flush();
    fan.push(g);
    b.round(x, 2.72, -0.72, 1.08, 0.53, 0.91, 0.071, 0xadbdc4);
    b.box(x, 2.71, -0.24, 0.74, 0.262, 0.034, 0x081c2a);
    dots.push([x + 0.24, 2.7, -0.186, 0.43, 0x50ffd2]);
    sign(root, 'P-0' + (i + 1), 1.02, 0.32, [x, 0.609, 1.79], 0);
    paths.push([
      [x, 1.79, -3.07],
      [x, 1.79, -1.81],
    ]);
    paths.push([
      [x, 2.23, 0.91],
      [x, 3.32, 0.91],
      [x, 3.83, 1.29],
      [x, 3.85, 2.36],
    ]);
    b.disc(x, 3.12, 0.91, 0.33, 0.13, chrome, 16);
    b.disc(x, 2.89, 0.91, 0.341, 0.13, chrome, 16);
    b.hoop(x, 3.03, 1.36, 0.24, 0.048, 0xee6f26);
    b.pipe([x, 3.03, 1.07], [x, 3.03, 1.38], 0.062, 0xee6e29);
  }
  b.flush();
  paths.push([
    [-7, 1.79, -3.07],
    [4.4, 1.79, -3.07],
  ]);
  paths.push([
    [-4.55, 3.85, 2.36],
    [5.16, 3.85, 2.36],
    [6.42, 3.85, 1.36],
    [6.42, 3.85, -7.02],
    [6.42, 2.75, -8.25],
  ]);
  const feed = stream(root, paths, { color: 0x17aaff, r: 0.226, loops: 5, sides: 18, steps: 76 });
  glints(root, dots, ctx.pixels, 1.22);
  return {
    root,
    update(s, m) {
      feed.seek(s.t * 0.073);
      fan.forEach((f, j) => {
        f.rotation.z = s.t * (j < m.pump ? 8.85 : 0);
      });
    },
  };
}

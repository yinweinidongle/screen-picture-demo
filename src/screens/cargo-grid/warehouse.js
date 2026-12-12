/* SPDX-License-Identifier: MIT */
import { mount, metal, lit, sign, canvasMap, tiled } from '../../shared/voyage/fabric.js';
import { seed, pad } from '../../shared/voyage/math.js';
import { shelfX, height, spacing, lane, levels, cols, stock, cross, orders } from './dispatch.js';
const steel = 0x617481,
  graphite = 0x21334a,
  navy = 0x1b538d,
  orange = 0xff7f24,
  ivory = 0xdee6ed;
export function crateTexture() {
  const map = canvasMap(256, 160, (c, w, h) => {
    c.fillStyle = '#ddad77';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#c0975c';
    c.fillRect(108, 0, 44, 160);
    c.fillStyle = '#e0be89';
    c.fillRect(109, 0, 40, 160);
    c.fillStyle = '#b59976';
    c.fillRect(0, 2, 256, 3);
    c.fillStyle = '#f7f2e5';
    c.fillRect(22, 34, 76, 79);
    const rand = seed(931);
    c.fillStyle = '#171d29';
    for (let x = 25; x < 95; x += 4) c.fillRect(x, 39, 1 + rand() * 3, 39);
    c.font = 'bold 11px monospace';
    c.fillText('LOT 09-48', 29, 99);
    c.font = 'bold 29px sans-serif';
    c.fillText('↑↑', 184, 109);
    c.fillRect(182, 116, 34, 4);
    c.strokeStyle = '#514331';
    c.strokeRect(174, 77, 49, 53);
  });
  return metal(0xffffff, 0.036, 0.75, { map });
}
export function building(ctx) {
  const { scene, fabric } = ctx;
  const room = mount(scene);
  const shell = fabric.batch(room, false);
  const light = lit(0xffe4c9, 2.12),
    strip = lit(0xb1e5ff, 2);
  const map = tiled(
    canvasMap(512, 512, (c, w, h) => {
      c.fillStyle = '#95a9b2';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#4a5f6c';
      c.fillRect(0, 0, w, 3);
      c.fillRect(0, 0, 3, h);
      const rng = seed(77);
      for (let i = 0; i < 3300; i++) {
        c.fillStyle = rng() > 0.45 ? '#42536624' : '#f4f6ff20';
        c.fillRect(rng() * w, rng() * h, 3, 1);
      }
    }),
    24,
    18,
  );
  shell.box(
    3,
    -0.29,
    0,
    89,
    0.52,
    68,
    metal(0x94a5b4, 0.42, 0.36, { map, bumpMap: map, bumpScale: 0.021 }),
  );
  for (let i = -2; i <= 2; i++) {
    const z = lane * i;
    shell.box(-0.06, 0.024, z, 32.38, 0.023, 2.53, 0x334c62);
    for (const d of [-1, 1]) {
      shell.box(1.51, 0.029, z + d * 1.56, 35.7, 0.034, 0.097, 0xffb648);
      shell.box(18.9, 0.036, z + d * 1.19, 6.09, 0.04, 0.07, 0xffb648);
      shell.box(25.21, 0.019, z + d * 2.34, 10.31, 0.017, 0.11, 0xe8b23c);
      shell.box(0, 0.052, z + d * 0.73, 30.42, 0.073, 0.127, steel);
    }
    for (let k = -12; k <= 13; k++) shell.box(k * 1.16, 0.066, z, 0.55, 0.033, 0.067, 0xabbbc9);
  }
  for (let i = -28; i < 42; i += 4.54) {
    shell.box(i, 7.22, -21, 0.3, 14.47, 0.5, steel);
    shell.box(i + 2.27, 7.2, -21.47, 4.53, 14.51, 0.38, 0x44576b);
    shell.box(i + 2.27, 9.23, -21.23, 4.27, 3.76, 0.26, 0x6995ab);
    shell.box(i + 2.27, 8.34, -21.01, 4.24, 0.13, 0.09, strip);
    for (let j = 0; j < 4; j++)
      shell.box(i + 0.64 + j * 0.94, 9.21, -20.86, 0.067, 3.93, 0.083, graphite);
  }
  const front = mount(room),
    facade = fabric.batch(front, false);
  for (let k = -3; k <= 3; k++) {
    const z = k * 6;
    shell.box(-23.69, 7.38, z, 0.58, 14.9, 6, 0x314456);
    shell.box(-23.28, 5.21, z, 0.24, 9.77, 4.93, 0x7693a9);
    for (let j = 0; j < 12; j++) shell.box(-23.14, 0.54 + j * 0.81, z, 0.12, 0.083, 4.83, graphite);
    shell.box(-23.08, 10.66, z, 0.2, 0.33, 4.44, light);
    shell.box(-22.78, 6.3, z - 2.86, 0.34, 13.14, 0.33, steel);
    facade.box(36, 6.37, z, 0.7, 12.83, 6, 0x354c60);
    facade.box(35.56, 2.43, z, 0.19, 4.91, 5.18, 0x98a7b2);
    facade.box(35.38, 5.26, z, 0.13, 0.3, 5.2, light);
    facade.box(35.43, 8.72, z, 0.2, 3.92, 5.33, 0x7c9aa6);
    for (let j = 0; j < 4; j++)
      facade.box(35.26, 8.82, z - 1.99 + j * 1.31, 0.18, 4.33, 0.12, graphite);
  }
  shell.flush();
  facade.flush();
  const roof = mount(room);
  const top = fabric.batch(roof, false);
  top.box(0, 16.32, 0, 81, 0.26, 55, 0x405469);
  for (let j = -4; j <= 4; j++) {
    const z = 4.62 * j;
    top.box(0, 15.78, z, 70, 0.26, 0.27, ivory);
    top.box(0, 14.77, z, 70, 0.26, 0.27, steel);
    for (let i = -12; i < 12; i++) {
      top.beam([3 * i, 14.77, z], [3 * i + 3, 15.78, z], 0.12, 0x8aa0ac);
      top.beam([3 * i, 15.78, z], [3 * i + 3, 14.77, z], 0.101, 0x8aa0ac);
      top.box(i * 3.15, 14.53, z, 2.88, 0.16, 0.48, (i + j) % 5 ? strip : light);
    }
  }
  for (let i = -2; i < 3; i++) {
    top.pipe([i * 8, 14.34, -20], [i * 8, 14.34, 20], 0.146, i % 2 ? 0x7b9199 : 0xbd5c2c);
  }
  top.flush();
  const zones = [];
  for (let aisle = -2; aisle <= 2; aisle++) {
    const z = aisle * lane;
    for (const d of [-1, 1]) {
      const rack = mount(room, 0, 0, z + cross * d);
      const b = fabric.batch(rack);
      for (let j = 0; j <= cols; j++) {
        const x = shelfX(j) - spacing * 0.5;
        for (const v of [-1, 1]) {
          b.box(x, 5.65, v * 0.874, 0.124, 11.3, 0.124, navy);
          b.box(x, 0.36, v * 0.872, 0.22, 0.75, 0.24, orange);
        }
        for (let k = 0; k < levels; k++) {
          const a = height(k) - 0.4;
          b.beam([x, a, -0.87], [x, a + 0.82, 0.87], 0.066, 0x406f98);
          b.beam([x, a + 0.82, 0.87], [x, a + 1.57, -0.87], 0.066, 0x406f98);
        }
      }
      for (let k = 0; k < levels; k++) {
        const y = height(k);
        b.box(0, y - 0.21, 0, 31.15, 0.12, 1.77, steel);
        for (const a of [-1, 1]) {
          b.box(0, y - 0.18, a * 0.879, 31.16, 0.179, 0.133, orange);
          b.box(0, y - 0.087, a * 0.837, 31.16, 0.061, 0.14, 0xedaa59);
        }
        b.box(0, y - 0.386, -d * 0.994, 31.23, 0.12, 0.224, 0x68859e);
        b.box(0, y - 0.273, -d * 1.082, 31.21, 0.097, 0.065, 0x2c465f);
      }
      b.box(15.64, 10.38, 0, 0.189, 1.07, 1.71, graphite);
      b.flush();
      sign(
        rack,
        pad(aisle + 3) + (d < 0 ? 'A' : 'B'),
        1.27,
        0.61,
        [15.76, 10.4, 0],
        Math.PI / 2,
        '#ebecdd',
        0,
        true,
      );
      zones.push({ rack, aisle, d, z: z + d * cross });
    }
  }
  return { room, roof, zones, front };
}
export function goods(ctx, zones) {
  const rng = seed(541),
    mat = crateTexture();
  for (const { rack, aisle, d } of zones) {
    const b = ctx.fabric.batch(rack);
    for (const item of stock) {
      if (item.aisle !== aisle || item.d !== d || !item.occupied || item.reserved) continue;
      const x = shelfX(item.k),
        y = height(item.j);
      const h = 0.83 + 0.286 * rng();
      const c =
        rng() < 0.64
          ? [mat, rng() > 0.72 ? 0xefebca : 0xffffff]
          : rng() > 0.39
            ? 0x40759c
            : 0x53a8ac;
      b.box(x, y + 0.5 * h, 0, 1.79, h, 1.32, c);
      b.box(x, y - 0.046, 0, 1.98, 0.087, 1.43, 0x6b828a);
      if (!Array.isArray(c)) {
        b.box(x, y + h, 0, 1.89, 0.11, 1.4, 0x284760);
        b.box(x - 0.37, y + 0.48, -d * 0.671, 0.59, 0.49, 0.047, 0xd0d8d7);
        b.box(x + 0.387, y + 0.73, -d * 0.674, 0.41, 0.167, 0.023, graphite);
      }
    }
    b.flush();
  }
  const waiting = orders.map((o, i) => {
    const root = mount(
      zones.find((g) => g.aisle === 0 && g.d === o[4]).rack,
      shelfX(o[2]),
      height(o[3]),
      0,
    );
    const b = ctx.fabric.batch(root);
    b.box(0, 0.481, 0, 1.79, 0.96, 1.34, mat);
    b.flush();
    return root;
  });
  return waiting;
}

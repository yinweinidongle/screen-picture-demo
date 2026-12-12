/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, glints, lit } from '../../shared/voyage/fabric.js';
import { seed } from '../../shared/voyage/math.js';
import { ground } from './geology.js';
const steel = 0x657079,
  ivory = 0xe6dfd4,
  orange = 0xf67221,
  iron = 0x282e37;
export function surface(ctx) {
  const root = mount(ctx.scene);
  const b = ctx.fabric.batch(root);
  const random = seed(557);
  const green = new T.ConeGeometry(1, 1, 7);
  for (let i = 0; i < 2370; i++) {
    const x = -65 + random() * 130,
      z = -41 + random() * 82,
      y = ground(x, z);
    if (Math.abs(z - 3) < 11.6 || y > 20 || random() < 0.17) continue;
    const size = 0.47 + random() * 0.86;
    const c = random() > 0.5 ? 0x415638 : 0x254637;
    b.custom(green, x, y + 1 * size, z, 0.76 * size, 3.44 * size, 0.76 * size, c);
    b.custom(
      green,
      x,
      y + 1.88 * size,
      z,
      0.56 * size,
      2.62 * size,
      0.56 * size,
      random() > 0.66 ? 0x617342 : c,
    );
  }
  b.box(0, 3.26, -2.3, 113, 0.11, 5.4, 0x565854);
  for (let i = 0; i < 44; i++) b.box(-54 + i * 2.54, 3.322, -2.3, 1.66, 0.016, 0.093, 0xc8c7bb);
  const warm = lit(0xffbb5d, 2.3),
    lamps = [];
  const house = (x, z, w, d, h, c) => {
    b.box(x, 3.29 + h / 2, z, w, h, d, c);
    b.box(x, 3.4 + h, z, w + 0.35, 0.37, d + 0.47, ivory);
    b.box(x, 3.89 + h, z, 1.28, 0.66, 1.55, steel);
    b.box(x, 3.95, z, w + 0.15, 1.09, d + 0.35, 0x535963);
    for (let i = 1; i < w - 1; i += 1.45) {
      b.box(x - w / 2 + i, h + 1.9, z + d / 2, 0.76, 0.87, 0.17, random() > 0.45 ? warm : iron);
      b.box(x - w / 2 + i - 0.67, h / 2 + 3.34, z + d / 2, 0.081, h, 0.18, ivory);
    }
    b.box(x, 4.79, z + d / 2, 2.2, 2.91, 0.37, iron);
  };
  house(12, 5.07, 16, 6.54, 6.44, 0x9ba6ab);
  house(-15, 5.66, 21, 7.58, 6.25, 0xb9c5c8);
  house(-32, 4.68, 8, 7.04, 4.29, 0x67757d);
  house(49, 5.06, 12, 7, 5.27, 0x9d7664);
  for (const x of [-42, 35]) {
    const h = x < 0 ? 16 : 23;
    for (const d of [-1, 1])
      for (const v of [-1, 1]) {
        b.beam([x + 4.31 * d, 3.27, 6 + 2.76 * v], [x + 1.67 * d, h, 6 + 1.66 * v], 0.56, orange);
      }
    for (let i = 0; i < 5; i++) {
      const t = i / 5,
        a = h * (1 - t) + 3.48 * t,
        w = 1.67 + 2.64 * t,
        z = 1.66 + t * 1.1;
      for (const d of [-1, 1]) {
        b.beam([x - w, a, 6 + z * d], [x + w, a, 6 + z * d], 0.27, steel);
        b.beam(
          [x - w, a, 6 + z * d],
          [x + w + 0.52, a - (h - 3.48) / 5, 6 + d * (z + 0.22)],
          0.18,
          ivory,
        );
        b.beam([x + w * d, a, 6 + z], [x + w * d, a, 6 - z], 0.2, steel);
      }
    }
    b.box(x, h, 6, 6.48, 0.72, 5.89, ivory);
    b.box(x, h + 1.27, 6, 5.58, 2.18, 5.21, orange);
    b.box(x, h + 2.48, 6, 6.14, 0.4, 5.77, ivory);
    b.box(x, h + 1.28, 8.65, 4.07, 1, 0.12, iron);
    for (const d of [-1, 1]) {
      b.hoop(x, h - 1.2, 6 + 0.94 * d, 2, 0.24, 0xd0b395);
      b.disc(x, h - 1.2, 6 + 0.94 * d, 0.6, 0.7, orange, 14, Math.PI / 2);
      b.pipe([x, h - 1.26, 6 + 0.94 * d], [x - 12, 7.7, 6 + 0.94 * d], 0.083, iron);
    }
    lamps.push([x, h + 2.63, 6, 4.6, 0xff420e]);
  }
  for (let k = 0; k < 4; k++) {
    const x = -3.78 - k * 3.7;
    b.disc(x, 7.4, 1.5, 1.61, 8, 0xc9c8be, 18);
    b.disc(x, 11.34, 1.5, 1.62, 1.02, 0xd76529, 18);
    b.disc(x, 11.96, 1.5, 0.47, 0.27, iron);
  }
  for (let i = 0; i < 6; i++) {
    const x = -34 + 13 * i;
    b.box(x, 9.07, 5.56, 13.44, 1.51, 2.2, steel, 0, 0, 0.026);
    b.box(x, 9.84, 5.56, 13.5, 0.23, 2.22, ivory, 0, 0, 0.026);
    b.box(x, 8.51, 6.77, 13.41, 0.17, 0.29, orange, 0, 0, 0.026);
    for (const z of [4.49, 6.69]) b.disc(x, 6, z, 0.18, 6.11, iron, 8);
  }
  for (let i = 0; i < 12; i++) {
    const x = -52.4 + i * 9;
    b.disc(x, 5.82, -5, 0.12, 5.21, steel, 8);
    b.box(x, 8.5, -4.46, 0.24, 0.19, 1.42, steel);
    lamps.push([x, 8.21, -3.86, 3.5, 0xffb566]);
  }
  b.flush();
  glints(root, lamps, ctx.pixels, 0.83);
  return root;
}

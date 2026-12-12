/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  lit,
  metal,
  glints,
  mount,
  mesh,
  contour,
  canvasMap,
  tiled,
} from '../../shared/voyage/fabric.js';
import { oval, zones } from './attendance.js';
import { band } from './stands.js';
import { seed, tau } from '../../shared/voyage/math.js';
export function city(ctx) {
  const { scene, fabric } = ctx;
  const place = mount(scene),
    b = fabric.batch(place, false),
    dots = [],
    rand = seed(619);
  const warm = lit(0xffbd6d, 2.17),
    ice = lit(0x8ddbff, 1.67),
    red = lit(0xf64748, 1.93);
  const tile = tiled(
    canvasMap(512, 512, (c, w, h) => {
      c.fillStyle = '#66728a';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 256; i++) {
        c.fillStyle = rand() > 0.52 ? '#536178' : '#58687d';
        c.fillRect((i % 16) * 32, Math.floor(i / 16) * 32, 31, 31);
      }
    }),
    8,
    8,
  );
  b.box(0, -0.56, 0, 3100, 0.62, 3100, 0x222c3c);
  b.box(0, -0.151, 0, 352, 0.26, 298, metal(0xb6c9e1, 0.42, 0.39, { map: tile }));
  for (const r of [39, 47, 61, 67.5]) {
    band(
      place,
      [
        [r, 0.016],
        [r + 0.24, 0.021],
      ],
      r === 47 ? ice : lit(0x6987b0, 0.51),
    );
  }
  const tree = metal(0x488371, 0.096, 0.82);
  for (let j = 0; j < 8; j++) {
    const a = ((j + 0.5) * Math.PI) / 4;
    const garden = [[], []];
    for (let i = -9; i <= 9; i++) {
      const v = a + i * 0.029;
      garden[0].push(oval(v, 49, 0.21));
      garden[1].push(oval(v, 60, 0.21));
      if (i % 2 === 0) {
        const [x, , z] = oval(v, rand() * 6 + 51);
        b.disc(x, 1.43, z, 0.19, 2.72, 0x534443, 6);
        b.ball(x, 4.01, z, 2.67, 2.18 + rand() * 2.14, 2.47, tree, 8);
        b.disc(x - 1.3, 2.28, z - 1.3, 0.087, 4.56, 0x8a9baf, 6);
        dots.push([x - 1.3, 4.62, z - 1.3, 12.66, 0xffcc82]);
      }
    }
    mesh(
      place,
      contour(garden, false),
      metal(0x344f48, 0.15, 0.63, { side: T.DoubleSide }),
      0,
      0,
      0,
      false,
    );
    const theta = zones[j].a;
    for (const d of [-1, 1]) {
      const start = oval(theta + d * 0.053, 38.6, 0.048),
        end = oval(theta + d * 0.059, 67, 0.048);
      b.beam(start, end, 0.15, ice, 0.19);
      for (let k = 0; k < 7; k++) {
        const pt = oval(theta + d * 0.07, 42 + 3.51 * k, 1.44);
        b.box(...pt, 0.33, 2.81, 0.3, 0x405672, 0, theta);
        b.box(...oval(theta + d * 0.07, 42 + 3.51 * k, 2.75), 0.46, 0.43, 0.42, warm, 0, theta);
      }
    }
  }
  for (let i = 0; i < 126; i++) {
    const a = (i * tau) / 126;
    const [x, , z] = oval(a, 68.7);
    b.disc(x, 3.76, z, 0.094, 7.49, 0x636b86, 6);
    b.box(x, 7.55, z, 1.34, 0.27, 0.96, warm, 0, a);
    dots.push([x, 7.64, z, 12.2, 0xffb574]);
  }
  for (let i = -8; i <= 8; i++)
    for (let j = -7; j <= 7; j++) {
      const x = i * 81.2,
        z = j * 79.2;
      if (Math.abs(i) < 3 && Math.abs(j) < 3) continue;
      b.box(x, -0.14, z, 67.1, 0.79, 65.1, 0x273244);
      for (let k = 0; k < 4; k++) {
        const u = x + (k % 2 ? 1 : -1) * 15,
          v = z + (k > 1 ? 1 : -1) * 16;
        const h = 5.91 + (Math.abs(j) > 3 || Math.abs(i) > 3 ? rand() ** 1.96 * 103 : rand() * 22);
        const w = 11 + rand() * 15,
          d = 12 + rand() * 15;
        const clr = rand() < 0.4 ? 0x24364c : 0x405465;
        b.box(u, h / 2, v, w, h, d, clr);
        b.box(u, h + 0.8, v, w * 0.65, 1.6, d * 0.5, 0x33445b);
        const hue = rand() > 0.58 ? ice : warm;
        if (h > 65) dots.push([u, h + 1.6, v, 9.32, 0xff5660]);
        for (let floor = 3.76; floor < h - 1; floor += 4.81) {
          if (rand() > 0.46)
            b.box(
              u,
              floor,
              v - Math.sign(v) * (d * 0.505),
              w * (0.24 + rand() * 0.67),
              0.57,
              0.34,
              hue,
            );
          if (rand() > 0.55)
            b.box(u - Math.sign(u) * (w * 0.505), floor, v, 0.22, 0.57, d * 0.63, hue);
        }
      }
      for (let k = 0; k < 4; k++) dots.push([x + 35, 6.37, z - 28 + k * 18, 16.19, 0xffbe80]);
    }
  for (const d of [-1, 1]) {
    for (let i = -23; i < 24; i++) {
      const z = i * 9,
        x = i * 8.77;
      b.box(x, 0.04, 152 * d, 4.28, 0.08, 0.24, 0xe6f0eb);
      b.box(181 * d, 0.04, z, 0.24, 0.08, 4.29, 0xe6f0eb);
      if (rand() < 0.58) {
        const a = 181 * d + (rand() > 0.5 ? 3 : -3);
        b.box(a, 0.56, z, 1.91, 1.46, 4.35, rand() > 0.61 ? 0x4e7296 : 0xabb9c7);
        b.box(a, 0.71, z + 2.17, 1.61, 0.23, 0.11, red);
        b.box(a, 0.73, z - 2.17, 1.61, 0.2, 0.11, warm);
      }
    }
  }
  b.flush();
  const lamps = glints(place, dots, ctx.pixels, 0.86);
  return {
    update(day) {
      lamps.visible = !day;
      warm.color.set(0xffb661).multiplyScalar(day ? 0.71 : 1.92);
      ice.color.set(0x8bd6ff).multiplyScalar(day ? 0.67 : 1.48);
    },
  };
}

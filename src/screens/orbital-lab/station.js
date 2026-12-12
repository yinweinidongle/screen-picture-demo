/* SPDX-License-Identifier: MIT */

import {
  mount,
  metal,
  lit,
  glints,
  rail,
  sign,
  lathe,
  canvasMap,
  tiled,
} from '../../shared/voyage/fabric.js';
import { tau, seed } from '../../shared/voyage/math.js';
const white = 0xe5e5de,
  ash = 0x929da6,
  graphite = 0x485768,
  black = 0x142130;
const right = Math.PI * 0.5;
function foil() {
  const rand = seed(75);
  const map = tiled(
    canvasMap(384, 384, (c, w, h) => {
      c.fillStyle = '#777';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6400; i++) {
        const x = rand() * w,
          y = rand() * h;
        c.fillStyle = rand() > 0.5 ? '#ffffff51' : '#33333367';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + rand() * 21 - 11, y + rand() * 28 - 14);
        c.lineTo(x + rand() * 16 - 8, y + rand() * 18 - 9);
        c.fill();
      }
    }),
    4,
    2,
  );
  return metal(0xe59529, 0.79, 0.355, { bumpMap: map, bumpScale: 0.12 });
}
function moduleBar(b, x, y, z, r, len, foil, tint, base = true) {
  b.disc(x, y, z, r, len, tint, 48, right);
  for (const s of [-1, 1]) {
    const end = z + len * 0.5 * s;
    b.disc(x, y, end, r * 1.035, 0.16, graphite, 40, right);
    b.disc(x, y, end - 0.183 * s, r * 1.044, 0.18, foil, 40, right);
    b.disc(x, y, end + 0.108 * s, r * 0.96, 0.19, ash, 40, right);
    b.disc(x, y, end + 0.212 * s, r * 0.83, 0.15, black, 40, right);
    b.disc(x, y, end + 0.32 * s, r * 0.73, 0.21, white, 40, right);
    b.hoop(x, y, end + 0.438 * s, r * 0.67, 0.078, ash);
    for (let n = 0; n < 14; n++) {
      const a = (n * tau) / 14;
      b.disc(
        x + Math.sin(a) * r * 0.92,
        y + Math.cos(a) * r * 0.92,
        end + 0.21 * s,
        0.046,
        0.042,
        white,
        7,
        right,
      );
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18;
    const tx = x + Math.cos(a) * r,
      ty = y + Math.sin(a) * r;
    b.box(tx, ty, z, 0.039, 0.029, len - 0.61, graphite, 0, 0, a);
    if (base && i % 3 === 0) {
      for (let k = 0; k < 4; k++) {
        const u = z - len * 0.32 + len * 0.214 * k;
        b.box(
          tx + Math.cos(a) * 0.056,
          ty + Math.sin(a) * 0.056,
          u,
          0.105,
          0.47,
          len * 0.184,
          k === 1 ? ash : 0xd2d9d8,
          0,
          0,
          a,
        );
      }
      b.pipe(
        [tx + Math.cos(a) * 0.18, ty + Math.sin(a) * 0.18, z - len * 0.37],
        [tx + Math.cos(a) * 0.18, ty + Math.sin(a) * 0.18, z + len * 0.37],
        0.031,
        white,
      );
    }
  }
  for (let i = -1; i <= 1; i++)
    b.hoop(x, y, z + i * len * 0.194, r + 0.012, 0.044, i === 0 ? ash : 0xb2b6bb);
}
function antenna(b, x, y, z, r) {
  b.disc(x, y, z, 0.074, 1.06, graphite);
  const shell = lathe(
    [
      [0.02, 0.002],
      [0.31, 0.062],
      [0.62, 0.182],
      [0.89, 0.38],
      [1, 0.48],
      [1, 0.54],
      [0.88, 0.44],
      [0.62, 0.23],
      [0.3, 0.118],
      [0.02, 0.055],
    ],
    36,
  );
  b.custom(shell, x, y + 0.56, z, r, r, r, white, 0.29, 0, 0.3);
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3;
    b.pipe(
      [x + Math.cos(a) * r * 0.82 - 0.17, y + 1.08, z + Math.sin(a) * r * 0.87 + 0.16],
      [x - 0.33, y + 1.98, z + 0.33],
      0.023,
      ash,
    );
  }
  b.ball(x - 0.33, y + 1.98, z + 0.33, 0.144, 0.15, 0.144, graphite);
}
export function station(ctx) {
  const root = mount(ctx.scene);
  const b = ctx.fabric.batch(root);
  const gold = foil(),
    hull = metal(0xdfe3e3, 0.33, 0.38),
    glow = lit(0xcffaff, 2.46);
  moduleBar(b, 0, 0, 0, 1.694, 6.02, gold, hull);
  moduleBar(b, 0, 0, -5.96, 1.536, 3.97, gold, white);
  moduleBar(b, 0, 0, 5.79, 1.38, 3.77, gold, hull);
  b.disc(0, 0, 7.98, 0.91, 0.73, ash, 42, right);
  b.disc(0, 0, 8.39, 0.86, 0.18, black, 42, right);
  b.hoop(0, 0, 8.49, 0.86, 0.114, 0xd5d8da);
  const spots = [];
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    b.box(
      0.923 * Math.sin(a),
      0.923 * Math.cos(a),
      8.45,
      0.14,
      0.26,
      0.21,
      i % 2 ? white : glow,
      0,
      0,
      -a,
    );
  }
  for (const d of [-1, 1]) {
    const x = 3.7 * d;
    b.disc(d * 1.76, -0.35, 2, 0.81, 3.57, ash, 28, 0, 0, right);
    moduleBar(b, x, -0.57, 2.92, 1.03, 4.24, gold, white);
    b.disc(x, -0.57, 5.5, 0.64, 0.244, graphite, 26, right);
    b.disc(x, -0.57, 5.64, 0.57, 0.12, 0x193450, 20, right);
    b.hoop(x, -0.57, 5.71, 0.53, 0.044, gold);
    b.box(x, -0.58, 5.8, 1.08, 0.047, 0.049, white);
    b.box(x, -0.58, 5.8, 0.04, 1.08, 0.049, white);
    b.disc(x, -0.6, -2.15, 0.667, 2.57, gold, 28, right);
    b.box(x, -1.24, -3.5, 2.61, 0.263, 2.57, white);
    for (let i = 0; i < 6; i++)
      b.box(x - 0.83 + i * 0.32, -0.79, -3.5, 0.266, 0.83, 2.52, i % 2 ? ash : 0x939fa2);
    for (let i = 0; i < 2; i++) {
      const z = 2.06 + i * 1.26;
      b.box(x + 1.08 * d, 0.44, z, 0.74, 0.67, 0.93, gold);
      b.box(x + 1.48 * d, 0.38, z, 0.11, 0.65, 0.985, ash);
    }
    b.box(d * 2.55, -1.41, 2.13, 1.92, 0.36, 2.44, ash);
    b.pipe([d * 1.22, -0.68, -6], [d * 4.54, -0.68, -3.63], 0.107, white);
    for (const a of [0, 1, 2]) {
      b.ball(d * 1.6, 0.4, -5.57 + a * 0.68, 0.44, 0.46, 0.46, ash, 18);
    }
    spots.push(
      [d * 3.7, -0.56, 5.96, 1.41, d > 0 ? 0x58ffcf : 0xff5751],
      [d * 20.45, 0.49, 0, 2.66, 0xff992c],
    );
  }
  b.box(0, 1.74, -1.08, 2.47, 0.58, 2.93, white);
  b.box(0, 2.1, -1.19, 2.14, 0.21, 2.83, ash);
  b.box(0.47, 2.45, -1.72, 1.09, 0.7, 0.95, gold);
  antenna(b, -0.9, 2.32, -0.53, 0.88);
  antenna(b, 0.13, 1.96, 3.42, 0.67);
  antenna(b, 2.48, 1.25, -3.16, 0.77);
  b.disc(0, 1.7, -6.2, 0.718, 1.01, gold, 36);
  b.disc(0, 2.18, -6.2, 0.825, 0.28, white, 36);
  b.ball(0, 2.36, -6.2, 0.72, 0.71, 0.72, 0x1f4a6d, 28);
  b.box(0, 3.06, -6.2, 0.19, 0.118, 1.17, 0xd7dadd);
  for (let i = 0; i < 3; i++) {
    b.disc(-1.34 + i * 0.43, 2.04, 4.99, 0.057, 1.52 + i * 0.64, ash, 9);
    b.disc(-1.34 + i * 0.43, 2.79 + i * 0.32, 4.99, 0.088, 0.08, white, 8);
  }
  // A compact external manipulator with separate rotary joints.
  const chain = [
    [4.4, 0.16, 4.43],
    [5.95, 0.91, 4.44],
    [6.8, 2.96, 2.87],
    [5.24, 3.48, 5.66],
    [3.8, 2.34, 6.56],
  ];
  for (let i = 0; i < chain.length; i++) {
    const [x, y, z] = chain[i];
    b.ball(x, y, z, 0.294, 0.28, 0.33, graphite, 18);
    b.disc(x, y, z, 0.23, 0.67, gold, 20, right);
    if (i) b.pipe(chain[i - 1], chain[i], 0.164, white, 14);
  }
  b.flush();
  const cable = metal(0x7d6343, 0.6, 0.54);
  for (let j = 0; j < 4; j++) {
    const x = -1.51 + j * 0.07;
    rail(
      root,
      [
        [x, 0.94, -1.8],
        [x - 0.056, 1.07, 2.91],
        [x - 0.25, 0.98, 3.44],
        [x - 0.048, 0.97, 4.23],
        [x + 0.14, 0.89, 6.03],
      ],
      0.034,
      cable,
      38,
      false,
      true,
    );
  }
  sign(root, 'L A B    0 7', 1.28, 0.34, [0, 0.99, 6.55], 0, '#2b5684', -1.13);
  const status = glints(root, spots, ctx.pixels, 1.91);
  return {
    root,
    update(t) {
      status.material.uniforms.power.value = 0.54 + Math.pow(Math.max(0, Math.cos(t * 3.7)), 16);
    },
  };
}
export function vehicle(ctx) {
  const root = mount(ctx.scene);
  const b = ctx.fabric.batch(root);
  const gold = foil();
  b.disc(0, 0, 0.24, 0.79, 0.44, graphite, 44, right);
  b.hoop(0, 0, 0.047, 0.738, 0.071, ash, 0, 0, 0, 40);
  const hull = lathe(
    [
      [0.5, 0.25],
      [0.83, 0.57],
      [0.94, 0.649],
      [1.4, 2.14],
      [1.415, 2.36],
      [1.38, 2.5],
      [0.03, 2.58],
    ],
    54,
  );
  b.custom(hull, 0, 0, 0, 1, 1, 1, white, right);
  b.hoop(0, 0, 2.36, 1.411, 0.096, graphite);
  b.disc(0, 0, 3.71, 1.35, 2.53, gold, 48, right);
  b.disc(0, 0, 4.94, 1.396, 0.155, ash, 44, right);
  b.disc(0, 0, 5.042, 1.25, 0.115, black, 48, right);
  b.disc(0, 0, 5.133, 0.66, 0.25, 0x77797d, 32, right);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    b.box(Math.sin(a) * 1.35, Math.cos(a) * 1.35, 3.66, 0.25, 0.088, 2.34, ash, 0, 0, -a);
    if (i % 2 === 0)
      b.ball(
        0.96 * Math.sin(a),
        0.96 * Math.cos(a),
        1.07,
        0.24,
        0.244,
        0.24,
        i % 4 === 0 ? black : graphite,
        18,
      );
  }
  for (const d of [-1, 1]) {
    b.pipe([0, 0, 3.69], [5.48 * d, 0, 3.69], 0.093, white);
    for (let i = 0; i < 11; i++) {
      const x = (1.98 + i * 0.352) * d;
      b.box(x, 0, 3.69, 0.339, 0.045, 1.83, 0x153d7f, -0.43);
      b.box(x, 0.032, 3.69, 0.023, 0.07, 1.83, ash, -0.43);
    }
  }
  b.flush();
  glints(
    root,
    [
      [0.61, 0.61, 0.51, 0.93, 0x4ffdd6],
      [-0.6, 0.58, 0.52, 0.88, 0xf65029],
    ],
    ctx.pixels,
    0.91,
  );
  return {
    root,
    update(m) {
      root.position.set(m.dx, m.dy, 8.603 + m.distance);
      root.rotation.z = m.distance * 0.016;
    },
  };
}

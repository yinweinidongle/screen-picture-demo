/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, metal, lit, sign, glints } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
const hx = Math.PI / 2;
const pale = 0xe8e4d6,
  railGrey = 0x708796,
  black = 0x0e2030;
export const experiments = [
  ['流体实验', 'FLUID', 1, 1.35],
  ['植物生长', 'PLANTS', -1, 1.35],
  ['材料结晶', 'CRYSTAL', 1, -0.59],
  ['光谱观测', 'OPTICS', -1, -0.59],
];
export function lab(ctx) {
  const root = mount(ctx.scene);
  const b = ctx.fabric.batch(root);
  const rng = seed(78);
  const cool = lit(0xc4edff, 2.54),
    mint = lit(0x42ffd8, 2.66),
    gold = lit(0xffac50, 2.56);

  b.box(0, 0, -3.54, 2.51, 2.51, 0.14, 0xb6c4ca);
  b.box(0, 0, 3.84, 2.51, 2.51, 0.14, pale);
  for (const d of [-1, 1]) {
    b.box(0, 1.21 * d, 0, 2.38, 0.08, 7.88, pale);
    b.box(d * 1.24, 0, 0, 0.075, 2.32, 7.84, railGrey);
    for (let i = 0; i < 18; i++) {
      const z = -3.42 + 0.411 * i;
      b.box(0, -1.135, z, 1.49, 0.043, 0.392, 0x627382);
      b.box(0, 1.138, z, 0.74, 0.029, 0.392, railGrey);
      b.box(d * 0.548, 1.12, z, 0.195, 0.027, 0.364, cool);
      for (let n = 0; n < 4; n++) b.box(-0.18 + n * 0.12, 1.104, z, 0.061, 0.026, 0.287, black);
    }
    for (const v of [-1, 1]) {
      b.box(d * 0.95, v * 0.961, 0, 0.57, 0.189, 7.8, railGrey, 0, 0, -d * v * 0.78);
      b.pipe([d * 0.75, 0.964 * v, -3.42], [d * 0.75, 0.964 * v, 3.75], 0.052, 0x16839a);
      b.box(0.772 * d, 0.873 * v, 0, 0.087, 0.096, 7.72, black, 0, 0, -d * v * 0.72);
      for (let i = 0; i < 7; i++)
        b.box(
          0.78 * d,
          0.866 * v,
          3.1 - i * 1.01,
          0.042,
          0.091,
          0.88,
          i % 3 ? cool : mint,
          0,
          0,
          -d * v * 0.64,
        );
      for (let i = 0; i < 4; i++)
        b.box(d * 0.914, v * 0.714, 2.93 - i * 1.88, 0.22, 0.18, 1.76, pale);
    }
    for (let i = 0; i < 7; i++) {
      const z = 3.41 - i * 1.03;
      b.round(d * 1.082, -0.581, z, 0.212, 0.327, 0.985, 0.013, pale);
      b.box(d * 0.947, -0.583, z, 0.038, 0.124, 0.524, black);
      b.box(d * 0.913, -0.583, z, 0.042, 0.06, 0.332, railGrey);
      b.box(d * 1.056, 0.592, z, 0.215, 0.212, 1.01, black);
      b.box(d * 0.917, 0.611, z - 0.154, 0.047, 0.044, 0.248, i % 3 ? mint : gold);
      for (let j = 0; j < 14; j++)
        b.box(
          d * 0.91,
          0.543,
          z + 0.048 * j - 0.337,
          0.035,
          0.059,
          0.022,
          rng() > 0.63 ? cool : railGrey,
        );
    }
    for (const a of [-3.11, -2.44, 2.77, 3.51]) {
      b.box(d * 1.076, 0, a, 0.29, 1.03, 0.55, 0xb0b2ac);
      b.box(d * 0.9, 0, a, 0.08, 0.59, 0.4, black);
      for (let i = 0; i < 5; i++)
        b.box(d * 0.843, 0.207 - i * 0.098, a, 0.04, 0.02, rng() * 0.29 + 0.06, cool);
    }
    b.pipe([d * 0.59, -1.069, -3.42], [d * 0.59, -1.069, 3.76], 0.034, 0xff9c33);
    b.pipe([d * 0.399, -1.069, -3.42], [d * 0.399, -1.069, 3.76], 0.021, railGrey);
    for (let j = 0; j < 4; j++) {
      const z = -2.8 + 1.92 * j;
      b.hoop(0, 0, z, 1.256, 0.056, railGrey, 0, 0, 0, 8);
      b.box(d * 0.927, 0, z + 0.406, 0.118, 1.57, 0.066, 0xaebfc5);
      b.pipe([d * 0.875, -0.29, z + 0.428], [d * 0.875, 0.287, z + 0.428], 0.025, 0x3286ad);
    }
  }
  b.hoop(0, 0, -3.36, 0.896, 0.161, pale, 0, 0, 0, 32);
  b.disc(0, 0, -3.34, 0.789, 0.22, railGrey, 48, hx);
  b.disc(0, 0, -3.221, 0.664, 0.04, black, 48, hx);
  b.hoop(0, 0, -3.194, 0.638, 0.018, cool, 0, 0, 0, 56);
  b.disc(0, 0, -3.18, 0.59, 0.03, 0x7393a4, 46, hx);
  b.hoop(0, 0, -3.16, 0.29, 0.033, 0xe57322);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    b.pipe([0, 0, -3.151], [Math.cos(a) * 0.34, Math.sin(a) * 0.34, -3.151], 0.018, 0xea8439);
  }
  sign(root, 'L A B   •   0 7', 0.58, 0.102, [0, 0.95, -3.076], 0, '#102030');
  const lamps = [];
  for (const [index, [label, key, d, z]] of experiments.entries()) {
    b.box(1.19 * d, 0.055, z, 0.028, 0.992, 1.74, black);
    b.box(1.16 * d, 0, z, 0.032, 0.72, 1.47, 0x08202f);
    b.box(0.991 * d, 0.438, z, 0.096, 0.122, 1.72, railGrey);
    b.box(0.99 * d, -0.395, z, 0.3, 0.085, 1.73, pale);
    b.box(d * 1.1, 0.38, z, 0.042, 0.03, 1.55, cool);
    for (let k = 0; k < 8; k++)
      b.box(1.1 * d, -0.31, z + 0.23 * (k - 3.5), 0.031, 0.028, 0.122, k % 4 ? mint : gold);
    sign(
      root,
      '0' + (index + 1) + '   /   ' + key,
      0.74,
      0.079,
      [0.935 * d, 0.444, z],
      -d * hx,
      '#fff',
      0,
      true,
    );
    lamps.push([d * 0.92, 0.356, z, 0.73, 0xa7e3ff]);
  }

  for (let j = 0; j < 9; j++) {
    const z = 1.35 + 0.16 * (j - 4);
    b.box(-0.922, -0.24, z, 0.258, 0.209, 0.146, 0x525b4d);
    b.disc(-0.87, -0.086, z, 0.011, 0.31, 0x657d25, 6);
    for (let k = 0; k < 4; k++)
      b.ball(
        -0.847 + rng() * 0.074,
        -0.14 + 0.052 * k,
        z,
        0.109,
        0.027,
        0.06,
        k % 2 ? 0x77bd35 : 0xb4de5e,
        12,
        0,
        k,
        rng() * 0.4 + 0.22,
      );
  }
  const crystalMat = metal(0x76dcff, 0.48, 0.144, { flatShading: true, emissive: 0x064363 });
  const diamonds = [];
  for (let i = 0; i < 4; i++) {
    const gem = mesh(
      root,
      new T.OctahedronGeometry(0.146),
      crystalMat,
      0.919,
      0.04,
      -0.59 + (i - 1.5) * 0.356,
      false,
    );
    gem.scale.y = 1.46;
    diamonds.push(gem);
  }
  const fluid = [];
  for (let i = 0; i < 12; i++) {
    const drop = mesh(
      root,
      new T.SphereGeometry(0.036 + rng() * 0.084, 21, 14),
      crystalMat,
      0.88,
      0.04,
      1.35,
      false,
    );
    fluid.push(drop);
  }
  for (let j = 0; j < 4; j++) {
    b.disc(-0.912, -0.148, -1.18 + 0.402 * j, 0.047, 0.36, railGrey);
    b.disc(-0.89, 0.067, -1.18 + 0.402 * j, 0.114, 0.074, 0x264253, 24, hx);
  }

  b.box(-0.882, 0.082, -0.59, 0.009, 0.009, 1.31, gold);
  b.flush();
  glints(root, lamps, ctx.pixels, 0.46);
  return {
    root,
    update(t) {
      diamonds.forEach((o, i) => {
        o.rotation.set(0.48 * Math.sin(t + i), i + 0.69 * t, 0.25);
      });
      fluid.forEach((o, i) => {
        o.position.set(
          0.86 + 0.145 * Math.cos(t * 0.5 + i),
          0.03 + 0.181 * Math.cos(i * 3.4 + t * 0.8),
          1.35 + (i - 5.5) * 0.105 + 0.046 * Math.sin(t + i),
        );
        const volume = 0.99 + 0.18 * Math.sin(t * 0.7 + 3 * i);
        o.scale.set(volume, 1 / volume, 1);
      });
    },
  };
}

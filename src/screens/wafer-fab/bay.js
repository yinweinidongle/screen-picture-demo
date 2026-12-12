/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  mesh,
  mount,
  lit,
  sign,
  metal,
  glints,
  rail,
  canvasMap,
  tiled,
} from '../../shared/voyage/fabric.js';
import { stations } from './process.js';
import { tau, seed } from '../../shared/voyage/math.js';
const white = 0xdde2e7,
  graphite = 0x344255,
  rubber = 0x111b28,
  blue = 0x3b6a8d;
export function cleanroom(ctx) {
  const { scene, fabric } = ctx;
  const root = mount(scene),
    b = fabric.batch(root);
  const warm = lit(0xffd8aa, 2.03),
    light = lit(0xccefff, 2.8),
    cyan = lit(0x56fff2, 2.72);
  const chrome = metal(0xbac7d8, 0.86, 0.23);
  const amber = metal(0xe4a63f, 0.42, 0.41);
  const random = seed(2025);
  // Perforated subfloor and service aisle joints.
  const floor = tiled(
    canvasMap(256, 256, (c, w, h) => {
      c.fillStyle = '#93a1b2';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#344359';
      c.fillRect(0, 0, 256, 3);
      c.fillRect(0, 0, 3, 256);
      for (let x = 12; x < 251; x += 12)
        for (let y = 12; y < 251; y += 12) {
          c.fillStyle = '#56657c';
          c.beginPath();
          c.arc(x, y, 2.8, 0, tau);
          c.fill();
        }
    }),
    26,
    24,
  );
  b.box(
    0,
    -0.24,
    0,
    47,
    0.43,
    42,
    metal(white, 0.56, 0.35, { map: floor, bumpMap: floor, bumpScale: 0.009 }),
  );
  b.round(0, 0.093, 0, 10.96, 0.23, 10.55, 0.113, 0xb7c4d0);
  for (const signum of [-1, 1]) {
    b.box(signum * 6, 0.007, 0, 0.128, 0.012, 18, 0xffb029);
    b.box(0, 0.007, signum * 5.68, 14, 0.012, 0.128, 0xffb029);
    for (let i = 0; i < 15; i++) {
      const x = -20.3 + 2.9 * i,
        z = signum * 11;
      b.box(x, 3.07, z, 2.89, 6.1, 1.92, white);
      b.box(x, 3.4, z - signum, 2.58, 3.39, 0.17, i % 3 ? 0x446480 : 0xd49b43);
      b.box(x, 3.37, z - 1.13 * signum, 2.35, 3.07, 0.17, i % 3 ? 0x1a3248 : 0xb07925);
      b.box(x, 5.4, z - signum, 2.01, 0.122, 0.173, signum > 0 ? light : warm);
      b.box(x, 1.36, z - 1.16 * signum, 2.6, 0.27, 0.32, graphite);
      b.box(x - 0.84, 3.25, z - 1.31 * signum, 0.24, 2.21, 0.23, 0x6d8193);
      for (let n = 0; n < 9; n++) {
        b.box(x, 0.31 + n * 0.091, z - signum * 1.03, 2.23, 0.042, 0.134, 0x354352);
        if (i % 3)
          b.box(x + 0.27, 2.11 + n * 0.317, z - signum * 1.24, 1.35, 0.042, 0.104, 0x52758a);
      }
      if (i % 3 === 2) {
        b.disc(x, 6.96, z, 0.55, 1.78, chrome);
        b.disc(x, 7.83, z, 0.59, 0.18, amber);
        b.disc(x + 0.693, 5.94, z - 1.1 * signum, 0.086, 0.75, rubber);
        b.disc(x + 0.693, 6.26, z - 1.1 * signum, 0.091, 0.18, cyan);
      }
    }
    for (let i = 0; i < 9; i++) {
      const d = i * 2.68 - 10.71,
        x = signum * 12.74;
      b.box(x, 2.8, d, 1.6, 5.64, 2.67, 0xc3cdd1);
      b.box(x - signum * 0.821, 3.66, d, 0.12, 2.35, 2.28, 0x253850);
      b.box(x - signum * 0.9, 3.61, d, 0.124, 0.08, 2.1, light);
      b.box(x - signum * 0.884, 5.04, d, 0.092, 0.23, 2.22, graphite);
    }
    for (let i = 0; i < 4; i++)
      b.pipe([-21, 7.32, zAt(i)], [21, 7.32, zAt(i)], 0.15, i % 2 ? chrome : amber);
    function zAt(i) {
      return signum * (8.73 + 0.4 * i);
    }
  }
  b.box(0, 10.72, 0, 42, 0.28, 32, 0x848d9b);
  for (let i = -7; i < 8; i++) {
    b.box(i * 2.89, 10.46, 0, 0.22, 0.26, 31, 0x4e5a68);
    for (let j = -4; j < 5; j++) {
      b.box(i * 2.89 + 1.46, 10.469, j * 3.57, 2.49, 0.24, 3.27, white);
      b.box(i * 2.89 + 1.46, 10.29, j * 3.57, 0.79, 0.141, 2.99, (i + j) % 3 ? light : warm);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = i % 2 ? 6.84 : -6.84,
      z = -6.62 + (i >> 1) * 4.32;
    b.disc(x, 3.55, z, 0.12, 7.12, chrome, 14);
    b.disc(x, 5.8, z, 0.19, 0.17, graphite, 14);
    b.box(x, 6.18, z, 0.27, 0.31, 2.58, 0x98aab4);
    if (i % 3 !== 2) b.box(x, 6.44, z, 0.13, 0.29, 2.58, light);
    b.round(x, 0.94, z, 1.11, 1.95, 2.17, 0.089, white);
    b.box(x, 0.88, z + 1.09, 0.91, 1.55, 0.071, rubber);
    for (let a = 0; a < 15; a++)
      b.box(
        x,
        1.39 - 0.055 * a,
        z + 1.13,
        0.68,
        0.033,
        0.046,
        random() < 0.31 ? graphite : 0x81939f,
      );
  }
  b.flush();
  return root;
}
export function bench(ctx) {
  const { scene, fabric } = ctx;
  const root = mount(scene),
    b = fabric.batch(root);
  const chrome = metal(0xb6c7db, 0.82, 0.19),
    gun = metal(graphite, 0.78, 0.37);
  const tangerine = lit(0xff9b33, 2.68),
    led = lit(0x6af9ee, 2.04);
  const lamps = [];
  for (let k = 0; k < stations.length; k++) {
    const [x, z] = stations[k];
    b.round(x, 0.44, z, 3.92, 0.47, 3.89, 0.14, graphite);
    b.round(x, 0.728, z, 3.79, 0.153, 3.81, 0.066, chrome);
    b.round(x, 0.843, z, 3.62, 0.14, 3.68, 0.055, rubber);
    b.disc(x, 1.27, z, 1.68, 0.87, white, 80);
    b.disc(x, 1.66, z, 1.79, 0.22, chrome, 80);
    b.disc(x, 1.77, z, 1.78, 0.052, k === 1 ? tangerine : led, 88);
    b.disc(x, 1.868, z, 1.75, 0.178, gun, 80);
    b.disc(x, 1.981, z, 1.612, 0.12, rubber, 80);
    for (let i = 0; i < 3; i++)
      b.hoop(x, 2.04, z, 1.18 + i * 0.13, 0.019, chrome, Math.PI * 0.5, 0, 0, 84);
    for (let i = 0; i < 56; i++) {
      const a = (i * tau) / 56,
        c = Math.cos(a),
        sn = Math.sin(a);
      b.disc(x + 1.697 * c, 1.972, z + 1.697 * sn, 0.034, 0.03, 0xb5cce3, 8);
      b.box(
        x + 1.681 * c,
        1.23,
        z + 1.681 * sn,
        0.052,
        0.617,
        0.045,
        0x748799,
        0,
        Math.PI * 0.5 - a,
      );
      if (i % 14 === 0) {
        b.disc(x + 1.36 * c, 2.143, z + 1.36 * sn, 0.117, 0.215, chrome);
        b.disc(x + 1.36 * c, 2.252, z + 1.36 * sn, 0.094, 0.03, 0x224755);
      }
    }
    const code = ['A01', 'E02', 'V03', 'B04'][k];
    b.box(x, 0.462, z + 1.951, 1.55, 0.304, 0.077, rubber);
    sign(root, code, 1.18, 0.24, [x, 0.461, z + 2], 0, '#a3dfff', 0, true);
    if (k === 0 || k === 3) {
      b.round(x - 1.91, 2.5, z, 0.54, 4.6, 3.88, 0.12, white);
      b.box(x - 1.58, 2.74, z, 0.14, 3.86, 3.42, graphite);
      for (let i = 0; i < 16; i++) {
        b.box(x - 1.39, 1.04 + i * 0.214, z, 0.32, 0.101, 3.25, 0x7b98ad);
        b.box(x - 1.22, 1.04 + i * 0.214, z, 0.03, 0.032, 2.76, 0xddb262);
      }
    }
  }
  const [x, z] = stations[1];
  for (const a of [-1, 1]) {
    b.round(x + 1.94, 3.08, z + 1.57 * a, 0.53, 5.59, 0.65, 0.126, white);
    b.disc(x + 1.63, 3.22, z + 1.59 * a, 0.091, 5.15, chrome);
    b.box(x + 1.63, 4.39, z + 1.89 * a, 0.097, 2.07, 0.08, led);
  }
  b.round(x + 0.74, 5.86, z, 3.41, 0.68, 3.79, 0.16, white);
  b.round(x + 0.72, 6.33, z, 2.88, 0.27, 3.26, 0.094, graphite);
  b.round(x + 0.78, 6.68, z, 1.92, 0.46, 2.69, 0.15, 0xcbd6d5);
  b.disc(x, 5.37, z, 0.95, 0.58, chrome, 44);
  for (const d of [-1, 1])
    rail(
      root,
      [
        [x + 2.1, 3.91, z + d],
        [x + 2.74, 4.43, z + d],
        [x + 2.38, 6.8, z + d],
        [x + 1.18, 6.84, z + d],
      ],
      0.077,
      gun,
      27,
      false,
      true,
    );
  const lens = mount(root, x, 5.34, z),
    parts = fabric.batch(lens);
  for (const [y, r, h, c] of [
    [-0.15, 0.81, 0.64, gun],
    [-0.58, 0.89, 0.39, chrome],
    [-0.86, 0.71, 0.25, rubber],
    [-1.08, 0.65, 0.21, chrome],
    [-1.23, 0.586, 0.11, led],
    [-1.33, 0.61, 0.09, graphite],
  ])
    parts.disc(0, y, 0, r, h, c, 64);
  for (let i = 0; i < 22; i++)
    parts.disc(
      0.78 * Math.cos((i * tau) / 22),
      -0.83,
      0.78 * Math.sin((i * tau) / 22),
      0.044,
      0.13,
      graphite,
      8,
    );
  parts.flush();
  const [u, v] = stations[2];
  for (const d of [-1, 1]) {
    b.box(u + 1.67 * d, 1.937, v, 0.14, 0.233, 3.59, chrome);
    b.box(u + 1.63 * d, 2.1, v, 0.09, 0.061, 3.48, led);
    for (let i = -1; i <= 1; i++) lamps.push([u + 1.623 * d, 2.16, v + i * 1.48, 0.48, 0x64ffe5]);
  }
  b.flush();
  const scan = mount(root, u, 2.333, v);
  const head = fabric.batch(scan);
  for (const dir of [-1, 1]) {
    head.round(1.67 * dir, 0.01, 0, 0.257, 0.5, 0.36, 0.044, graphite);
    head.box(1.535 * dir, 0, 0, 0.05, 0.12, 0.26, led);
  }
  head.box(0, 0, 0, 3.16, 0.009, 0.006, led);
  head.flush();
  const ray = mesh(
    root,
    new T.CylinderGeometry(0.29, 1.41, 1, 48, 1, true),
    new T.MeshBasicMaterial({
      color: 0x8e55ff,
      transparent: true,
      opacity: 0.18,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    x,
    3.3,
    z,
    false,
  );
  glints(root, lamps, ctx.pixels, 1.34);
  return {
    root,
    update(m, macro) {
      lens.position.y = 5.34 - 0.99 * m.shutter;
      const h = lens.position.y - 3.659;
      ray.position.y = 2.33 + h * 0.5;
      ray.scale.y = h;
      ray.visible = m.shutter > 0.02;
      ray.material.opacity = 0.098 * m.shutter;
      scan.position.z = v + (m.scan - 0.5) * 3.03;
      scan.visible = m.step === 4 && !macro;
    },
  };
}

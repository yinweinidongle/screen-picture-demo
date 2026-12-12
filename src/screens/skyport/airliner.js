/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  mount,
  mesh,
  metal,
  lit,
  sign,
  contour,
  glints,
  lathe,
} from '../../shared/voyage/fabric.js';
import { tau } from '../../shared/voyage/math.js';
const ivory = 0xf7f9f3,
  navy = 0x063260,
  azure = 0x117fa8,
  glass = 0x153449;
const rings = [
  [-20, 0.07, 1.22],
  [-19.6, 0.39, 1.13],
  [-18.1, 0.73, 1.02],
  [-15.6, 1.24, 0.62],
  [-12.4, 1.8, 0.17],
  [-9.5, 2, 0],
  [11.98, 2, 0],
  [13.16, 1.97, -0.01],
  [14.2, 1.87, -0.064],
  [15.1, 1.68, -0.18],
  [15.85, 1.405, -0.39],
  [16.42, 1.19, -0.51],
  [17, 0.92, -0.62],
  [17.59, 0.56, -0.71],
  [17.88, 0.23, -0.73],
  [17.94, 0.016, -0.73],
];
function tube() {
  const g = contour(
    rings.map(([x, r, y]) =>
      Array.from({ length: 48 }, (_, i) => [
        x,
        y + r * Math.cos((i * tau) / 48),
        r * 0.954 * Math.sin((i * tau) / 48),
      ]),
    ),
  );
  return g;
}
function fin(parent, b) {
  const pts = [
    [-18.7, 1.42],
    [-18.4, 7.94],
    [-16.65, 8.11],
    [-12.1, 3.04],
    [-9.08, 1.53],
  ];
  const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  const geom = new T.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelThickness: 0.057,
    bevelSize: 0.067,
    bevelSegments: 2,
  });
  b.custom(geom, 0, 0, -0.12, 1, 1, 1, navy);
  for (const s of [-1, 1]) {
    b.beam([-18.57, 2.53, 0.2 * s], [-15.08, 6.42, 0.2 * s], 0.48, 0x47c6c4, 0.038);
    b.beam([-18.57, 4.11, 0.205 * s], [-15.74, 6.99, 0.205 * s], 0.34, ivory, 0.038);
    b.beam([-18.54, 1.76, 0.21 * s], [-14.1, 5.28, 0.21 * s], 0.23, 0xf48932, 0.038);
  }
  b.box(-18.12, 4.84, 0, 0.12, 6.09, 0.38, 0x224468, 0, 0, -0.033);
}
function wing(rows, dir) {
  // Rounded leading edge and a thin, slightly cambered trailing edge.
  const poly = [
    [-0.5, -0.006],
    [-0.36, -0.035],
    [0.12, -0.055],
    [0.38, -0.045],
    [0.478, -0.024],
    [0.5, 0.002],
    [0.473, 0.046],
    [0.36, 0.082],
    [0.05, 0.095],
    [-0.23, 0.046],
    [-0.46, 0.006],
  ];
  return contour(
    rows.map(([x, y, z, l, t]) => poly.map(([a, h]) => [x + l * a, y + t * h, z * dir])),
  );
}
function landing(ctx, jet, x, z, front) {
  const g = mount(jet, x, -1.43, z);
  const b = ctx.fabric.batch(g);
  const r = front ? 0.38 : 0.57,
    h = 2.32 - r;
  b.disc(0, -h * 0.5, 0, 0.105, h, 0x8094a7, 12);
  b.disc(0, -h * 0.33, 0, 0.15, h * 0.66, 0xb2c0c7);
  b.pipe([-0.13, -h + 0.12, 0], [-1.4, 0, 0], 0.083, 0x9fabb5);
  b.pipe([0, -h, 0.47], [0, -h, -0.47], 0.146, 0xc8d9d7);
  for (const s of [-1, 1]) {
    b.disc(0, -h, 0.276 * s, r, 0.38, 0x141921, 24, Math.PI * 0.5);
    b.disc(0, -h, 0.48 * s, r * 0.595, 0.079, 0x637584, 18, Math.PI * 0.5);
    b.disc(0, -h, 0.54 * s, r * 0.31, 0.04, 0xc8d5cf, 10, Math.PI * 0.5);
  }
  b.flush();
  return g;
}
export function plane(ctx) {
  const jet = mount(ctx.scene);
  const b = ctx.fabric.batch(jet);
  const paint = metal(ivory, 0.24, 0.31),
    dark = metal(0x0d243a, 0.57, 0.22);
  mesh(jet, tube(), paint);
  const glowing = lit(0xffd0a1, 1.4);
  const wingMat = metal(0xd3dce2, 0.31, 0.44, { side: T.DoubleSide });
  const fans = [];
  fin(jet, b);
  for (const d of [-1, 1]) {
    const wingGeo = wing(
      [
        [-0.08, -1.34, 1.64, 8.3, 6],
        [-1.5, -1.07, 6.5, 5.2, 4.62],
        [-5.6, -0.52, 16.4, 1.92, 1.32],
        [-6.32, -0.29, 17.85, 1.45, 0.95],
      ],
      d,
    );
    mesh(jet, wingGeo, wingMat);
    mesh(
      jet,
      wing(
        [
          [-16.22, 1.03, 0.42, 4.53, 3.37],
          [-18.99, 1.84, 6.74, 1.68, 1.49],
        ],
        d,
      ),
      wingMat,
    );
    b.beam([-6.25, -0.26, d * 17.79], [-7.26, 1.65, d * 18.21], 0.88, azure, 0.14);
    b.pipe([3.99, -1.31, 1.61 * d], [1.08, -1.02, 6.53 * d], 0.096, 0x9daeb9);
    b.pipe([1.08, -1.02, 6.53 * d], [-5.71, -0.3, 17.83 * d], 0.067, 0xe6e5dd);
    for (let i = 0; i < 4; i++)
      b.ball(
        -4.04 - i * 0.73,
        -1.11 + i * 0.19,
        d * (6.39 + i * 2.78),
        1.32,
        0.17,
        0.17,
        0xd2dcde,
        12,
      );
    b.pipe([-11, -0.62, d * 1.74], [12.24, -0.62, d * 1.82], 0.119, azure);
    b.pipe([-11, -0.84, d * 1.71], [12, -0.84, d * 1.755], 0.062, navy);
    b.pipe([-15.85, 0.24, d * 1.12], [-11, -0.62, d * 1.74], 0.117, azure);
    for (let i = 0; i < 34; i++) {
      const x = -10.35 + i * 0.654;
      if (i === 15 || i === 16) continue;
      b.ball(x, 0.29, d * 1.88, 0.161, 0.231, 0.065, dark, 12);
      b.ball(x, 0.288, d * 1.925, 0.112, 0.16, 0.026, i % 6 ? glowing : 0x32516f, 10);
    }
    for (const x of [-9.09, 12.17, -0.236]) {
      b.round(x, 0.09, d * 1.891, 0.85, 1.71, 0.063, 0.071, 0x81939f);
      b.round(x, 0.09, d * 1.925, 0.745, 1.59, 0.041, 0.073, ivory);
      b.ball(x, 0.43, d * 1.955, 0.108, 0.141, 0.05, glass, 10);
      b.box(x + 0.08, -0.03, d * 1.962, 0.25, 0.05, 0.034, 0x6c8189);
    }
    sign(jet, 'A E R O', 4.6, 0.77, [7.72, 1.01, d * 1.69], d < 0 ? Math.PI : 0, '#083466', -0.5);
    function cockpitPoint(x, a) {
      const idx = rings.findIndex((v) => v[0] >= x);
      const [x0, r0, y0] = rings[idx - 1],
        [x1, r1, y1] = rings[idx];
      const u = (x - x0) / (x1 - x0),
        r = r0 + (r1 - r0) * u + 0.037;
      return [x, y0 + (y1 - y0) * u + r * Math.cos(a), d * r * 0.954 * Math.sin(a)];
    }
    for (let i = 0; i < 3; i++) {
      const alpha = [0.025, 0.53, 0.92][i],
        beta = [0.497, 0.89, 1.236][i];
      const rows = Array.from({ length: 8 }, (_, j) => {
        const a = alpha + ((beta - alpha) * j) / 7;
        return Array.from({ length: 6 }, (_, k) =>
          cockpitPoint(15.51 + (0.84 * k) / 5 - 1.65 * a * a, a),
        );
      });
      const windshield = contour(rows, false);
      mesh(jet, windshield, metal(0x11283e, 0.65, 0.16, { side: T.DoubleSide }));
    }
    const z = 5.92 * d;
    b.box(0.71, -1.37, z, 3.47, 1.22, 0.52, 0xb5c3cd, 0, 0, -0.25);
    const shell = lathe(
      [
        [0.53, -2.31],
        [0.94, -1.75],
        [1.05, -1.49],
        [1.24, -0.51],
        [1.32, 1.37],
        [1.28, 1.98],
        [1.21, 2.24],
        [1.08, 2.31],
        [1.022, 2.2],
        [0.998, 1.96],
        [0.94, -1.06],
      ],
      44,
    );
    b.custom(shell, 2.49, -2.185, z, 1, 1, 1, navy, 0, 0, -Math.PI * 0.5);
    b.hoop(4.74, -2.185, z, 1.136, 0.112, 0xccdcdf, 0, Math.PI * 0.5, 0, 44);
    b.disc(4.28, -2.185, z, 1.02, 0.175, 0x111a23, 34, 0, 0, -Math.PI * 0.5);
    b.disc(0.11, -2.185, z, 0.77, 1.05, 0x435260, 30, 0, 0, -Math.PI * 0.5);
    const f = mount(jet, 4.41, -2.185, z),
      rot = ctx.fabric.batch(f, false);
    fans.push(f);
    for (let i = 0; i < 22; i++) {
      const a = (tau * i) / 22;
      rot.box(
        0.005,
        0.624 * Math.cos(a),
        0.624 * Math.sin(a),
        0.086,
        0.683,
        0.123,
        0x5f7986,
        a + 0.21,
        0.42,
        0,
      );
    }
    rot.ball(0.07, 0, 0, 0.4, 0.27, 0.27, 0xb1c2c4);
    rot.flush();
  }
  const gear = [
    landing(ctx, jet, -2.6, 2.67, false),
    landing(ctx, jet, -2.6, -2.67, false),
    landing(ctx, jet, 12.36, 0, true),
  ];
  b.ball(-2.8, -1.51, 0, 5.61, 0.8, 2.02, 0xcfd9e1, 22);
  b.box(-0.1, -2.14, 0, 6.75, 0.12, 1.57, 0x9fb2c4);
  b.flush();
  const points = glints(
    jet,
    [
      [-6.99, 1.61, 18.21, 4.1, 0x63ffd3],
      [-7.01, 1.61, -18.21, 4.1, 0xff3040],
      [-17.32, 8.25, 0, 3, 0xff8462],
    ],
    ctx.pixels,
    1.4,
  );
  const lights = glints(
    jet,
    [
      [3.87, -1.17, 2.1, 4.9, 0xffefd4],
      [3.87, -1.17, -2.1, 4.9, 0xffefd4],
      [13.01, -2.33, 0, 4, 0xfffaf1],
    ],
    ctx.pixels,
    1.9,
  );
  return {
    jet,
    update(t, m, n) {
      jet.position.set(
        m.x + 2.6 * Math.cos(m.pitch) - 3.75 * Math.sin(m.pitch),
        m.y + 3.75 * Math.cos(m.pitch) + 2.6 * Math.sin(m.pitch),
        0,
      );
      jet.rotation.set(m.bank, 0, m.pitch, 'ZYX');
      for (const f of fans) f.rotation.x = 26.4 * t;
      for (let k = 0; k < 3; k++) {
        const a = (1 - m.gear) * Math.PI * 0.48;
        if (k === 2) gear[k].rotation.z = -a;
        else gear[k].rotation.x = (k === 0 ? 1 : -1) * a;
        gear[k].visible = m.gear > 0.025;
      }
      lights.material.uniforms.power.value = (0.51 + n) * m.gear;
      glowing.color.set(0xffcf92).multiplyScalar(0.23 + n * 2.06);
      points.material.uniforms.power.value = 0.43 + 1.81 * Math.max(0, Math.cos(t * 4.3)) ** 20;
    },
  };
}
// Low-cost parked aircraft use the same silhouette with shared geometry.
export function parked(ctx, b, x, z, scheme) {
  const paint = [0x077cb5, 0xe47318, 0xa72435, 0x164578][scheme % 4];
  const fuse = ctx.fabric.stockShape('parked', tube);
  const put = (geom, a, h, d, col) =>
    b.custom(geom, x + d, h, z - a, 1, 1, 1, col, 0, Math.PI * 0.5);
  put(fuse, 0, 3.75, 0, 0xe4eaed);
  b.box(x, 3.57, z, 3.92, 0.17, 23, paint);
  b.ball(x, 4.22, z - 15.14, 1.45, 0.51, 1, glass, 10);
  b.box(x, 8.03, z + 16.59, 0.3, 7.11, 3.15, paint, -0.33, 0);
  for (const d of [-1, 1]) {
    put(
      ctx.fabric.stockShape('farWing' + d, () =>
        wing(
          [
            [0, -1.22, 1.5, 8.4, 5.5],
            [-5.72, -0.1, 17.92, 1.61, 1.72],
          ],
          d,
        ),
      ),
      0,
      3.75,
      0,
      [
        ctx.fabric.stockShape('twoSided', () =>
          metal(0xffffff, 0.09, 0.56, { side: T.DoubleSide }),
        ),
        0xc1d1df,
      ],
    );
    b.box(x + 4 * d, 5.17, z + 17, 7.58, 0.24, 2.54, 0xbfcfdd, 0, -d * 0.42);
    b.disc(x + 6.08 * d, 1.69, z - 2.73, 1.27, 4.02, paint, 20, Math.PI * 0.5);
    b.disc(x + 6.08 * d, 1.69, z - 4.77, 1.02, 0.1, 0x101820, 20, Math.PI * 0.5);
    for (let i = 0; i < 35; i++)
      b.box(x + 1.886 * d, 4.16, z + 10 - i * 0.636, 0.06, 0.34, 0.21, glass);
  }
  for (const [a, f] of [
    [0, -12],
    [2.55, 3],
    [-2.55, 3],
  ]) {
    b.box(x + a, 1.52, z + f, 0.24, 2.55, 0.31, 0x708093);
    b.disc(x + a, 0.55, z + f, 0.55, 0.97, 0x1b2934, 10, 0, 0, Math.PI * 0.5);
  }
}

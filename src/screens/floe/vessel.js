/* SPDX-License-Identifier: MIT */
import { T, glints, lit, metal, mesh, shape, mount, smooth } from '../../shared/prism/objects.js';
export function research(ctx) {
  const ship = mount(ctx.scene, -9, 0.03, 16.6);
  const b = ctx.fabric.batch(ship, false);
  const copper = metal(0xff5723, 0.16, 0.54, { emissive: 0x72200a });
  const dark = 0x1b384c,
    white = 0xe1eef4;
  const glow = lit(0xffce80, 2.27);
  const lights = [];
  const profile = (x) =>
    0.93 * (0.38 + 0.62 * smooth(0, 0.18, x)) * (1 - 0.96 * smooth(0.645, 1, x));
  const hullMat = copper;
  hullMat.side = T.DoubleSide;
  mesh(
    ship,
    shape(48, 12, (u, v) => {
      const y = Math.sin(v * Math.PI);
      return [
        (u - 0.5) * 7.4 * (1 - y * 0.1),
        0.778 - 1.63 * y + 0.31 * smooth(0.7, 1, u),
        Math.cos(v * Math.PI) * profile(u),
      ];
    }),
    hullMat,
  );
  const deck = metal(0x374146);
  mesh(
    ship,
    shape(40, 1, (u, v) => [
      (u - 0.5) * 7.4,
      0.78 + 0.31 * smooth(0.7, 1, u),
      (1 - v * 2) * profile(u),
    ]),
    deck,
  );
  for (const side of [1, -1]) {
    let last;
    for (let i = 0; i < 34; i++) {
      const f = i / 33,
        pt = [(f - 0.5) * 7.4, 0.984 + 0.31 * smooth(0.7, 1, f), profile(f) * side];
      if (i % 2 === 0) b.pipe([pt[0], pt[1] - 0.2, pt[2]], pt, 0.015, white, 5);
      if (last) b.pipe(last, pt, 0.013, white, 5);
      last = pt;
    }
    b.box(-0.46, 0.593, 0.929 * side, 3.91, 0.055, 0.027, white);
    for (let i = 0; i < 9; i++)
      b.box(-1.41 + i * 0.314, 1.222, 0.651 * side, 0.18, 0.14, 0.04, i % 3 === 0 ? glow : dark);
    b.box(0.826, 1.82, 0.716 * side, 1.69, 0.228, 0.027, glow);
    for (let i = 0; i < 8; i++)
      b.box(0.052 + i * 0.232, 1.82, 0.739 * side, 0.039, 0.249, 0.027, dark);
    b.box(-0.932, 1.533, 0.57 * side, 0.638, 0.37, 0.225, copper);
    b.box(-0.932, 1.768, 0.57 * side, 0.645, 0.09, 0.225, dark);
    b.disc(-0.12, 2.26, 0.43 * side, 0.145, 0.34, white);
    b.ball(-0.12, 2.431, 0.43 * side, 0.172, 0.156, 0.172, white);
    b.pipe([-0.51, 1.58, 0.63 * side], [0.07, 2.038, 0.63 * side], 0.044, white);
    b.box(-2.73, 1.01, 0.65 * side, 0.16, 0.53, 0.16, 0xf4b431);
    b.beam([-2.73, 1.27, 0.65 * side], [-3.6, 1.9, 0.69 * side], 0.12, 0xedab3b);
    lights.push(
      [-3.6, 1.92, 0.69 * side, 0.98, 0xffaa4e],
      [1.7, 1.92, 0.74 * side, 0.92, 0xffe19b],
    );
  }
  b.box(-0.04, 1.145, 0, 3.43, 0.72, 1.286, white);
  b.box(-0.04, 1.492, 0, 3.724, 0.106, 1.41, dark);
  b.box(0.75, 1.81, 0, 1.94, 0.52, 1.42, white);
  b.box(1.738, 1.82, 0, 0.075, 0.233, 1.39, glow, 0, 0, 0.13);
  b.box(0.75, 2.095, 0, 2.27, 0.103, 1.67, white);
  b.disc(0.56, 2.785, 0, 0.047, 1.38, dark);
  b.box(0.56, 3.17, 0, 0.075, 0.072, 0.93, white);
  b.box(0.56, 3.01, 0, 0.59, 0.119, 0.18, dark);
  b.box(-3.6, 1.91, 0, 0.11, 0.11, 1.51, 0xedab3b);
  b.flush();
  lights.push([0.56, 3.49, 0, 1.1, 0xff4632], [-0.02, 2.14, 0, 1.2, 0xffcc96]);
  glints(ship, lights, ctx.pixels, 0.96);
  return (t) => {
    ship.position.set(
      -10.4 + 1.91 * Math.sin(t * 0.077),
      0.045 + 0.067 * Math.sin(t * 1.43),
      16.7 + Math.sin(t * 0.163) * 0.56,
    );
    ship.rotation.set(
      0.037 * Math.sin(t * 1.55),
      0.416 + 0.09 * Math.cos(t * 0.21),
      0.027 * Math.sin(t * 1.28),
    );
    return ship.position;
  };
}

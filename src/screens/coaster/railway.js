/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  metal,
  mount,
  shape,
  generate,
  samples,
  sin,
  cos,
  tau,
  V,
} from '../../shared/frontier/world.js';
import { track } from './track.js';

export function roller(ctx, fittings) {
  const { steel, white, beacon, railLight, sleeper, orange, ink, concrete } = fittings;
  const { scene, fabric } = ctx;
  const b = fabric.batch(scene, false);
  const ring = (y, z, r, mat, n = 9) => {
    const stations = samples(ctx.cheap ? 652 : 1130, (t) => track.position(t));
    const g = shape(
      n,
      stations.length - 1,
      (u, v, i, j) => stations[j].offset(0, y + cos(u * tau) * r, z + sin(u * tau) * r).toArray(),
      false,
    );
    mesh(scene, g, mat);
  };
  ring(-0.729, 0, 0.324, orange, 12);
  for (const side of [-1, 1]) {
    ring(0, 0.877 * side, 0.119, orange);
    ring(-0.032, side, 0.039, railLight, 6);
    ring(-0.528, side * 0.402, 0.084, sleeper, 6);
  }
  const ties = Math.round(track.length / 1.49);
  for (let k = 0; k < ties; k++) {
    const u = k / ties,
      here = track.position(u);
    const p = (y, z) => here.offset(0, y, z).toArray();
    b.beam(p(-0.126, -1.018), p(-0.126, 1.018), 0.114, orange, 0.14);
    for (const side of [-1, 1]) {
      b.beam(p(-0.126, side * 0.87), p(-0.693, side * 0.157), 0.136, orange, 0.141);
      if (k % 2 === 1) b.ball(...p(-0.095, side * 1.015), 0.096, 0.086, 0.09, beacon, 6);
    }
    if (u >= track.lift || u <= 0.004)
      b.beam(
        here.offset(-0.64, -0.11).toArray(),
        here.offset(0.64, -0.11).toArray(),
        0.266,
        steel,
        0.12,
      );
  }
  const pillar = (top, foot, size, mid = true) => {
    b.pipe(foot, top, size, steel, 9);
    const p = V(foot),
      q = V(top);
    const sleeve = (f, d, r, m) =>
      b.pipe(
        p
          .clone()
          .lerp(q, f - d)
          .toArray(),
        p
          .clone()
          .lerp(q, f + d)
          .toArray(),
        r,
        m,
        10,
      );
    sleeve(0.955, 0.024, size * 1.23, white);
    sleeve(0.079, 0.037, size * 1.06, orange);
    if (mid) sleeve(0.511, 0.0067, size * 1.17, white);
    b.box(foot[0], 0.15, foot[2], size * 4.3, 1.32, size * 4.3, concrete);
    b.disc(foot[0], 0.956, foot[2], size * 1.73, 0.256, ink, 10);
  };
  for (let u = 0.002; u < 1; u += 9.51 / track.length) {
    if (u > track.enter - 0.009 && u < track.leave + 0.012) continue;
    const pose = track.position(u),
      top = pose.offset(0, -0.939);
    const hi = top.y;
    if (hi < 11) pillar(top.toArray(), [top.x, 0, top.z], 0.337, false);
    else {
      const dir = pose.forward
        .clone()
        .cross(new T.Vector3(0, 1, 0))
        .normalize();
      const p = (z, y = 0) => [top.x + z * dir.x, y, top.z + z * dir.z];
      const span = Math.max(2.74, hi * 0.163);
      for (const j of [-1, 1]) pillar(p(0, hi), p(span * j), hi > 20 ? 0.413 : 0.355);
      for (let i = 1; i < hi / 9.5; i++) {
        const k = (i * 8.28) / hi;
        b.pipe(p(-span * (1 - k), k * hi), p(span * (1 - k), k * hi), 0.142, steel, 7);
        b.pipe(
          p(-span * (1 - k + 0.226), k * hi - 6.36),
          p(span * (1 - k), k * hi),
          0.134,
          steel,
          6,
        );
      }
    }
  }
  // The loop stands on two outside A-frames, leaving a clear swept volume
  // inside the inversion for the riders' heads and shoulders.
  for (const dir of [-1, 1]) {
    for (const section of [0.146, 0.304, 0.402]) {
      const t = dir > 0 ? section : 1 - section;
      const pose = track.position(track.enter + t * (track.leave - track.enter));
      const top = pose.offset(0, -0.782);
      const span = section * 32;
      for (const side of [-1, 1])
        pillar(top.toArray(), [dir * (12 + span), 0, top.z + side * (3 + section * 15)], 0.384);
      b.pipe(
        pose.offset(0, -0.639, -0.539).toArray(),
        pose.offset(0, -0.639, 0.539).toArray(),
        0.34,
        white,
      );
    }
  }
  b.flush();
}

export function train(ctx, materials, combine) {
  const { ink, white, steel, sleeper, beacon, lemon } = materials;
  const mould = metal(0xff6615, 0.326, 0.271),
    red = metal(0xe31e09, 0.286, 0.372),
    rubber = metal(0x131922, 0.116, 0.633);
  const riders = metal(0xffffff, 0.063, 0.56),
    brass = metal(0xf5a732, 0.551, 0.31);
  const colors = [0x44bfd1, 0xffba4c, 0xff5a2d, 0x505b83, 0xfcdfad];
  const cars = generate(7, (i) => {
    const g = mount(ctx.scene),
      b = ctx.fabric.batch(g, false);
    b.round(0, 0.649, 0, 2.009, 0.557, 1.984, 0.178, i === 0 ? red : mould);
    b.round(0, 0.418, 0, 1.893, 0.165, 1.981, 0.068, lemon);
    b.round(-0.07, 0.971, 0, 1.441, 0.191, 1.77, 0.081, rubber);
    b.box(0.977, 0.492, 0, 0.584, 0.206, 0.298, steel);
    for (const side of [-1, 1]) {
      for (const x of [-0.698, 0.698]) {
        b.disc(x, 0.282, side * 0.87, 0.178, 0.174, rubber, 14, Math.PI / 2);
        b.disc(x, 0.277, side * 0.96, 0.089, 0.031, white, 12, Math.PI / 2);
        b.disc(x, -0.247, side * 0.89, 0.135, 0.17, rubber, 12, Math.PI / 2);
        b.disc(x, 0.03, side * 1.156, 0.141, 0.209, steel);
        b.box(x, 0.047, side * 1.251, 0.26, 0.735, 0.111, ink);
        b.box(x, -0.259, side * 1.069, 0.242, 0.115, 0.409, ink);
      }
      const z = 0.481 * side;
      b.round(-0.286, 1.477, z, 0.256, 1.322, 0.792, 0.113, sleeper, 0, 0, 0.125);
      b.round(-0.365, 2.108, z, 0.315, 0.494, 0.596, 0.131, white);
      b.round(-0.291, 1.515, z, 0.311, 1.157, 0.701, 0.114, rubber, 0, 0, 0.093);
      b.round(-0.386, 2.131, z, 0.33, 0.413, 0.515, 0.112, red);
      b.box(-0.557, 2.14, z, 0.041, 0.118, 0.366, lemon);
      b.box(-0.501, 1.523, z, 0.075, 0.619, 0.53, mould, 0, 0, 0.12);
      b.box(0.392, 1.05, side * 0.893, 0.949, 0.116, 0.148, white);
      b.round(-0.04, 0.667, side * 0.964, 1.801, 0.245, 0.092, 0.034, ink);
      b.box(0, 0.671, side * 1.022, 1.662, 0.047, 0.049, beacon);
      b.pipe([0.558, 0.913, z - 0.313], [0.558, 1.432, z - 0.313], 0.044, brass);
      b.pipe([0.558, 1.432, z - 0.313], [0.558, 1.432, z + 0.313], 0.069, rubber);
      b.pipe([0.558, 0.913, z + 0.313], [0.558, 1.432, z + 0.313], 0.044, brass);
      // Seated figures with harnesses, forearms and a moulded headrest.
      const skin = [riders, [0xe9a979, 0x975741, 0xebbf92, 0xb27853][(i + (side > 0 ? 2 : 1)) % 4]];
      const fabric = [riders, colors[(i * 3 + side + 2) % colors.length]];
      b.ball(-0.03, 1.608, z, 0.225, 0.425, 0.276, fabric, 12);
      b.ball(0.013, 2.071, z, 0.159, 0.191, 0.151, skin, 13);
      b.ball(-0.021, 2.162, z, 0.174, 0.127, 0.164, side > 0 ? ink : rubber, 11);
      b.ball(-0.091, 2.076, z, 0.093, 0.193, 0.149, rubber, 10);
      b.box(0.147, 2.086, z, 0.039, 0.066, 0.24, steel);
      for (const d of [-1, 1]) {
        b.pipe([0.064, 1.226, z + d * 0.116], [0.476, 1.191, z + d * 0.146], 0.105, steel);
        b.pipe([0.476, 1.191, z + d * 0.146], [0.631, 0.905, z + d * 0.145], 0.085, steel);
        b.pipe([-0.06, 1.821, z + d * 0.197], [0.217, 1.439, z + d * 0.286], 0.093, fabric);
        b.pipe([0.217, 1.439, z + d * 0.286], [0.557, 1.474, z + d * 0.209], 0.061, skin);
        b.ball(0.556, 1.46, z + d * 0.219, 0.074, 0.075, 0.063, skin, 9);
        b.pipe([-0.099, 1.955, z + d * 0.155], [0.189, 1.353, z + d * 0.114], 0.051, lemon);
      }
    }
    if (!i) {
      b.round(0.827, 1.01, 0, 0.794, 0.474, 1.99, 0.176, lemon, 0, 0, -0.17);
      b.round(1.124, 1.077, 0, 0.214, 0.263, 1.831, 0.079, ink, 0, 0, -0.262);
      for (const j of [-1, 1]) {
        b.box(1.247, 1.08, j * 0.57, 0.023, 0.079, 0.539, beacon);
        b.ball(1.262, 1.121, j * 0.874, 0.058, 0.066, 0.071, white);
      }
    }
    b.flush();
    combine(g, beacon);
    return g;
  });
  return (u) => {
    cars.forEach((car, i) => {
      const q = track.position(u - (2.234 * i) / track.length);
      car.position.copy(q.p);
      car.quaternion.copy(q.quat);
    });
  };
}

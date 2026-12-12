/* SPDX-License-Identifier: MIT */
import { seed, tau, clamp, mix } from '../../shared/voyage/math.js';
const width = 9.5,
  height = 5.6;
const radial = [
  0.9, 0.924, 0.918, 0.997, 1.25, 1.47, 1.61, 1.663, 1.64, 1.526, 1.306, 1.02, 0.749, 0.605, 0.556,
  0.557, 0.59, 0.73, 0.834, 0.821,
];
function radius(y) {
  const f = clamp(y / height) * (radial.length - 1);
  const i = Math.min(Math.floor(f), radial.length - 2),
    a = f - i;
  const p0 = radial[Math.max(0, i - 1)],
    p1 = radial[i],
    p2 = radial[i + 1],
    p3 = radial[Math.min(radial.length - 1, i + 2)];
  return (
    0.5 *
    (2 * p1 +
      (p2 - p0) * a +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * a * a +
      (-p0 + 3 * p1 - 3 * p2 + p3) * a * a * a)
  );
}
const count = 31;
const rand = seed(519);
const seeds = Array.from({ length: count }, (_, i) => [
  (((i % 7) + rand() * 0.76 + 0.09) * width) / 7,
  ((((i / 7) | 0) + rand() * 0.62 + 0.16) * height) / 5,
]);
function clip(poly, nx, ny, k) {
  const ans = [];
  if (!poly.length) return ans;
  let prev = poly.at(-1),
    v = prev[0] * nx + prev[1] * ny - k;
  for (const pt of poly) {
    const d = pt[0] * nx + pt[1] * ny - k;
    if (d <= 0 !== v <= 0) {
      const t = v / (v - d);
      ans.push([mix(prev[0], pt[0], t), mix(prev[1], pt[1], t)]);
    }
    if (d <= 0) ans.push(pt);
    prev = pt;
    v = d;
  }
  return ans;
}
function piece([x, y]) {
  let p = [
    [x - width * 0.5, 0],
    [x + width * 0.5, 0],
    [x + width * 0.5, height],
    [x - width * 0.5, height],
  ];
  for (const [a, b] of seeds)
    for (const shift of [-width, 0, width]) {
      const u = a + shift,
        nx = u - x,
        ny = b - y;
      if (Math.abs(nx) + Math.abs(ny) > 0.00001)
        p = clip(p, nx, ny, ((u + x) * nx + (b + y) * ny) / 2);
    }
  return p;
}
const warp = ([x, y]) => {
  const a = (tau * x) / width;
  const t =
    Math.sin(a * 19 + 1.5 * y) * 0.029 +
    0.061 * Math.sin(y * 9.21 + a) +
    0.011 * Math.sin(35.17 * y + a * 4) +
    0.113 * Math.sin(2.94 * y + a * 3);
  const v =
    y +
    Math.min(1, y * 5, (height - y) * 5) *
      (0.057 * Math.sin(9 * a + 1.34 * y) +
        0.041 * Math.cos(a * 31 - 4.2 * y) +
        0.017 * Math.cos(a * 52 + y * 8.6));
  return [x + t, clamp(v, 0, height)];
};
function point(x, y, rim) {
  const a = (x * tau) / width;
  const r =
    radius(y) + 0.0092 * Math.sin(y * 3.41 + 9 * a) + 0.006 * Math.sin(y * 8 - 4 * a) - 0.112 * rim;
  return [r * Math.sin(a), y - height * 0.5, r * Math.cos(a)];
}
function create(poly, i) {
  let area = 0;
  const dX = width / 134,
    dY = height / 102;
  const x = poly.map((p) => p[0]),
    y = poly.map((p) => p[1]);
  const coords = [],
    uv = [],
    mask = [],
    normals = [];
  const edges = poly.map((a, j) => [a, poly[(j + 1) % poly.length]]);
  function vertex(p, rim, face, n) {
    let dist = 10;
    if (face !== 2)
      for (const [a, b] of edges) {
        if (
          Math.abs(a[1] - b[1]) < 1e-7 &&
          (Math.abs(b[1]) < 1e-7 || Math.abs(height - b[1]) < 1e-7)
        )
          continue;
        const dx = b[0] - a[0],
          dy = b[1] - a[1];
        const delta =
          Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / Math.max(1e-8, Math.hypot(dx, dy));
        dist = Math.min(delta, dist);
      }
    const [X, Y] = warp(p),
      a = (X * tau) / width;
    coords.push(...point(X, Y, rim));
    uv.push(X / width, Y / height);
    mask.push(dist, face);
    const slope = (radius(Y + 0.001) - radius(Y - 0.001)) / 0.002,
      f = (1 - 2 * rim) / Math.hypot(1, slope);
    normals.push(...(n || [Math.sin(a) * f, -slope * f, Math.cos(a) * f]));
  }
  for (let u = Math.floor(Math.min(...x) / dX); u * dX < Math.max(...x); u++) {
    const strip = clip(clip(poly, -1, 0, -u * dX), 1, 0, (u + 1) * dX);
    for (let v = Math.floor(Math.min(...y) / dY); v * dY < Math.max(...y); v++) {
      const cell = clip(clip(strip, 0, -1, -v * dY), 0, 1, (v + 1) * dY);
      for (let j = 2; j < cell.length; j++) {
        for (const k of [0, j - 1, j]) vertex(cell[k], 0, 0);
        for (const k of [0, j, j - 1]) vertex(cell[k], 1, 1);
      }
    }
  }
  for (const [a, b] of edges) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    area += (a[0] * b[1] - b[0] * a[1]) * 0.5;
    const splits = [0, 1];
    for (const [axis, step] of [
      [0, dX],
      [1, dY],
    ]) {
      const lo = Math.min(a[axis], b[axis]),
        hi = Math.max(a[axis], b[axis]);
      for (let j = Math.floor(lo / step) + 1; j * step < hi; j++)
        splits.push((j * step - a[axis]) / (b[axis] - a[axis]));
    }
    splits.sort((a, b) => a - b);
    for (let z = 1; z < splits.length; z++) {
      const points = splits.slice(z - 1, z + 1).map((t) => [a[0] + dx * t, a[1] + dy * t]);
      const angle = (points[0][0] * tau) / width;
      const n = [Math.cos(angle) * dy, -dx, -Math.sin(angle) * dy];
      for (const [k, r] of [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        vertex(points[k], r, 2, n);
    }
  }
  const [a, b] = seeds[i];
  const az = (a * tau) / width;
  return {
    i,
    area,
    poly,
    coords,
    uv,
    normals,
    mask,
    center: point(a, b, 0),
    az,
    dir: [Math.sin(az), 0.68 * (b - height * 0.5), Math.cos(az)],
  };
}
export const cells = seeds.map(piece);
export const pieces = () => cells.map(create);
export const name = (i) => 'P–' + String(i + 1).padStart(2, '0');
export const sample = (s) => ({ v: s.spread / 100, key: s.index, shown: count - s.gaps.length });
export const size = [width, height];

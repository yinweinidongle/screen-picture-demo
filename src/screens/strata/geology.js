/* SPDX-License-Identifier: MIT */
import { clamp, mix, mod, ramp, smooth, keys } from '../../shared/voyage/math.js';
export const levels = [-10, -26, -42];
export const X = 66,
  Z = 42;
export const railZ = 8;
export const stations = [-42, 35];
export const points = [
  [-21, -7],
  [2, -23],
  [-12, -39],
];
export function ground(x, z) {
  const a = Math.hypot(x + 20, (z + 31) * 0.83);
  const b = Math.hypot((x - 37) * 0.72, z + 34);
  const c = Math.hypot(x + 61, z * 0.76);
  const rough =
    Math.sin(x * 0.34 + z * 0.35) * 1.1 +
    Math.cos(z * 0.46 - x * 0.21) * 0.88 +
    Math.sin(z * 1.14 + x * 0.63) * 0.63 +
    0.34 * Math.cos(z * 2.5) * Math.sin(x * 1.98);
  const raw = 3.1 + Math.max(0, 27 - 0.9 * a, 19 - 0.82 * b, 13 - 0.96 * c) + rough;
  const flat = smooth(9, 17, Math.abs(z - 3)) * smooth(-53, -47, x);
  return mix(3.2, raw, Math.max(1 - smooth(-60, -47, x), flat));
}
export function horizon(x, z) {
  return 4.7 * Math.sin(x * 0.047 + z * 0.025) + 2.6 * Math.cos(x * 0.081 - 0.043 * z);
}
// A visual proxy for the load distribution, not measured stress or an FEM result.
export function intensity(x, y, z, load) {
  let v = clamp(0.09 - 0.008 * y);
  for (const [px, py] of points)
    v += 0.68 * Math.exp(-(((x - px) / 12) ** 2 + ((y - py) / 6) ** 2 + ((z - 8) / 10) ** 2));
  return clamp((v * load) / 80);
}
export function sample(s) {
  const cycle = mod(s.t, 46);
  const x = keys(cycle, [
    [0, -30],
    [4, -30],
    [22, 27],
    [27, 27],
    [45, -30],
    [46, -30],
  ]);
  const offset =
    cycle < 4
      ? '装车'
      : cycle < 22
        ? '满载前行'
        : cycle < 27
          ? '卸料'
          : cycle < 45
            ? '空车返程'
            : '待装车';
  const fill = ramp(0, 4, cycle) * (1 - ramp(22.4, 26, cycle));
  const level = levels[s.level],
    flow = s.fan * 0.48;
  const hoist = keys(mod(s.t, 34), [
    [0, 2],
    [2, 2],
    [14, -42],
    [17, -42],
    [23, -26],
    [26, -26],
    [32, 2],
    [34, 2],
  ]);
  return {
    x,
    level,
    hoist,
    flow,
    fill,
    cycle,
    offset,
    readings: points.map(([a, b]) => intensity(a, b, s.slice, s.load)),
    watts: 72 * (s.fan / 100) ** 3,
    tonnage: 6 * fill,
    tip: ramp(22, 23.7, cycle) * (1 - ramp(25, 26.7, cycle)),
  };
}

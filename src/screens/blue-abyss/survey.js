/* SPDX-License-Identifier: MIT */
import { clamp, mod, smooth, ramp } from '../../shared/voyage/math.js';
export const bottom = 3280;
export const depths = [0, 220, 1260, 3276];
export const vents = [
  [7.9, -3.6, 5.2, 0.91],
  [6.84, -2.39, 2.94, 0.58],
  [9.65, -3, 3.65, 0.85],
  [8.6, -4.5, 4.25, 0.62],
  [6.94, -4.59, 1.95, 0.84],
  [10.7, -5.1, 2.2, 0.7],
];
export function terrain(x, z) {
  const r = Math.hypot(x * 0.72, z);
  return (
    -5.15 +
    Math.sin(x * 0.42 + z * 0.3) * 0.36 +
    0.15 * Math.sin(z * 1.94 - x * 0.54) +
    0.095 * Math.cos(0.71 * x + z * 3) +
    0.074 * Math.sin(x * 4.13) * Math.cos(3.6 * z) +
    1.4 * Math.exp(-((x - 8) ** 2 + (z + 3.5) ** 2) * 0.067) +
    smooth(7, 29, r) *
      (6.5 +
        2.4 * Math.sin(x * 0.7 + 0.3 * z) +
        2.1 * Math.cos(z * 0.53) +
        1.3 * Math.sin(x * 1.85 + 0.73 * z))
  );
}
export function waterColumn(z) {
  return {
    temp: 2.08 + 13.9 * Math.exp(-z / 340) + 7.52 * Math.exp(-z / 58),
    pressure: 0.101325 + (1027 * 9.81 * z) / 1e6,
    salinity:
      34.74 - 0.59 * Math.exp(-z / 413) + 0.15 * Math.sin(z * 0.00355) * Math.exp(-z / 1214),
    oxygen: 4.3 - 2.4 * Math.exp(-((z - 750) ** 2) / 245000) + 2.63 * Math.exp(-z / 160),
  };
}
export function sample(s) {
  const t = s.t;
  const d = s.dive == null ? s.depth : 3276 * ramp(0, 46, t - s.dive, 0.165);
  const depth = clamp(d, 0, 3276),
    surface = depth < 1.4;
  const drift = 0.2 * Math.sin(t * 0.48);
  const h = surface ? 0.12 * Math.sin(t * 1.15) : drift;
  const y = surface ? -0.13 + h : h + 0.03 * Math.cos(t * 2.2);
  const offset = Math.min(180, 3276 - depth);
  const x = 0.67 * Math.sin(0.141 * t),
    z = 0.94 * Math.cos(t * 0.12);
  const data = waterColumn(depth);
  return {
    ...data,
    surface,
    depth,
    x,
    z,
    y,
    offset,
    heading: mod(92 + 8.6 * Math.sin(t * 0.192), 360),
    distance: y - terrain(x, z) + (3276 - depth),
    ping: mod(0.42 + t * 0.338),
    smoke: 331 + 7 * Math.sin(0.89 * t) + 1.75 * Math.sin(3.1 * t),
  };
}

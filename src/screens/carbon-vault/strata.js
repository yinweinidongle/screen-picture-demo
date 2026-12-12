/* SPDX-License-Identifier: MIT */
import { clamp, smooth } from '../../shared/voyage/math.js';
export const layers = [
  ['地表设施', '00', 0x798762, 1.98],
  ['上覆岩层', '01', 0xcba57a, 0.97],
  ['低渗盖层', '02', 0x595b6b, 0.02],
  ['储集砂岩', '03', 0x996744, -1.29],
  ['下伏基岩', '04', 0x504344, -2.52],
];
export const wells = [
  ['M–01', -3.58, 0.24],
  ['M–02', 1.39, -0.04],
  ['M–03', 3.86, 0.64],
];
export const lift = (x, z) =>
  0.36 * Math.sin(0.64 * x + 0.86) +
  0.193 * Math.sin(0.56 * z + 0.28 * x) +
  0.105 * Math.cos(1.19 * x - 0.5 * z);
export const hill = (x, z) =>
  0.28 +
  0.27 * Math.cos(0.33 * x) +
  0.4 * Math.sin(z * 0.56) +
  0.19 * Math.cos(1.61 * z + 0.54 * x);
export function extent(t) {
  return {
    width: 0.29 + 5.44 * Math.sqrt(t),
    height: 0.32 + 1.51 * Math.sqrt(t),
    x: -1.33 + 1.95 * t,
  };
}
export function reading(x, z, t) {
  const e = extent(t),
    d = Math.hypot((x - e.x) / e.width, (z - 0.1) / e.height);
  return t <= 0 ? 0 : clamp(1 - d) * (0.54 + 0.42 * Math.sqrt(t));
}
export function sample(s) {
  const p = clamp(s.year / 40),
    e = extent(p);
  return {
    p,
    e,
    readings: wells.map(([, x, z]) => 100 * reading(x, z, p)),
    area: Math.PI * e.width * e.height * 0.0625 * smooth(0, 0.015, p),
    depth: layers[s.view][3],
    gap: s.lift / 122,
  };
}

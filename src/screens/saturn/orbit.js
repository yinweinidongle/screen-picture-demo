/* SPDX-License-Identifier: MIT */
import { clamp, smooth, mix, tau } from '../../shared/voyage/math.js';

export const equator = 60268,
  radius = 3,
  slope = 0.342,
  inner = 69100,
  outer = 141100;
export const bands = [
  ['D 环', 69100, 74491, 72200],
  ['C 环', 74491, 91975, 85300],
  ['B 环', 91975, 117570, 107610],
  ['卡西尼缝', 117570, 122050, 119520],
  ['A 环', 122050, 136770, 129320],
  ['F 环', 140024, 140424, 140224],
];
export const orbitPeriod = (km) => (tau * Math.sqrt(km ** 3 / 37940585)) / 3600;
export const fromKm = (km) => (km * radius) / equator;
export const distance = (k) => Math.round(mix(inner, outer, clamp(k)));
export const fraction = (km) => (km - inner) / (outer - inner);
export function zone(km) {
  if (km > 133423 && km < 133745) return '恩克缝';
  if (km > 136487 && km < 136529) return '基勒缝';
  return bands.findIndex(([, lo, hi]) => km >= lo && km < hi);
}
export function observe(s) {
  const n = zone(s.distance);
  return {
    name: typeof n === 'string' ? n : bands[n]?.[0] || '环间隙',
    hours: orbitPeriod(s.distance),
    x: fraction(s.distance),
    zone: n,
  };
}

// An authored radial density profile, not a fit to occultation data. The same
// array drives the optical-depth plot, the scattered light and the ring shadow.
export function density(r) {
  const wave = (w, d = 0) => 0.5 + 0.5 * Math.sin(r / w + d);
  const band = (c, w) => Math.exp(-(((r - c) / w) ** 2));
  const detail =
    wave(251.2, 3) * 0.075 +
    wave(474.6) * 0.083 +
    wave(33.6) * 0.094 +
    wave(14) * 0.081 +
    wave(75.2, 4) * 0.053;
  let d = 0;
  if (r < 74491) d = 0.017 * wave(1087) + 0.057 * band(71723, 83) + 0.05 * band(73826, 118);
  else if (r < 91975)
    d =
      0.086 +
      0.068 * wave(1452) +
      0.069 * detail +
      0.17 * band(87639, 275) +
      0.1 * band(79112, 150) +
      0.115 * band(89720, 95) +
      0.21 * band(91316, 109) -
      0.135 * band(77620, 192);
  else if (r < 117570)
    d =
      0.468 +
      0.21 * wave(2319) +
      detail +
      0.153 * smooth(93742, 112047, r) -
      0.251 * band(99370, 751) +
      0.213 * wave(92, 0.14) * band(114438, 2300) -
      0.18 * band(108287, 329) -
      0.08 * band(104370, 806) -
      0.34 * band(106170, 144) -
      0.18 * band(114569, 233);
  else if (r < 122050)
    d =
      0.018 +
      0.33 * detail +
      0.246 * band(120188, 125) +
      0.153 * band(121671, 94) -
      0.093 * band(118045, 223);
  else if (r < 136770)
    d =
      0.302 +
      0.37 * detail +
      0.265 * band(122351, 207) -
      0.075 * band(125938, 913) +
      0.074 * wave(7550) +
      0.23 * wave(42) * band(132607, 750) +
      0.264 * band(136571, 110);
  else d = 0.002 + 0.084 * band(139382, 157) + 0.82 * band(140224, 48) + 0.077 * band(140320, 126);
  if ((r > 133423 && r < 133745) || (r > 136487 && r < 136529)) d = 0.007;
  return clamp(d);
}

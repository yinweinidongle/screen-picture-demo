/* SPDX-License-Identifier: MIT */
import { mod, clamp, mix } from '../../shared/voyage/math.js';
export const types = [
  ['生活给水', 'WATER', 0x19c5ff, -3.17],
  ['集中供热', 'HEATING', 0xff8942, -6.44],
  ['雨水回用', 'RAIN', 0x57f6b0, -10.16],
];
export const branches = [
  [-24, '滨河西区', 0.22],
  [-8, '中央公园', 0.16],
  [8, '商务中心', 0.38],
  [24, '科创东区', 0.24],
];
export const drivers = [
  0.62, 0.5, 0.42, 0.39, 0.43, 0.59, 0.85, 1.23, 1.41, 1.33, 1.21, 1.18, 1.26, 1.16, 0.98, 0.97,
  1.13, 1.22, 1.35, 1.23, 1.05, 0.97, 0.82, 0.71,
];
// Fictional district demand. Per-sector rates sum to the inlet even when
// a user changes one district or the rainfall profile.
export function network(hour, demand, rain) {
  const i = Math.floor(mod(hour, 24));
  const driver = mix(drivers[i], drivers[(i + 1) % 24], mod(hour));
  const intensity = rain * (0.32 + 0.68 * Math.sin((hour * Math.PI) / 12 - 1.61) ** 2);
  const gross = [
    (926 * driver * demand) / 100,
    469 * (0.65 + 0.35 * driver),
    21 + intensity * 4.36,
  ];
  const weights = branches.map(
    ([x, name, share], k) => share * (0.91 + 0.09 * Math.sin(k * 1.62 + (Math.PI * hour) / 4)),
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  return {
    intensity,
    gross,
    ratios: weights.map((w) => w / sum),
    rates: gross.map((q) => weights.map((w) => (w / sum) * q)),
  };
}
export function sample(s) {
  const hour = mod(s.t * 0.041 + s.offset, 24);
  const a = network(hour, s.demand, s.rain);
  const rates = a.rates[s.selected];
  const sector = rates[s.zone];
  const storage = clamp(0.18 + (0.29 * s.rain) / 100 + a.intensity * 0.0051);
  const pump = Math.min(3, Math.max(1, Math.ceil(a.gross[0] / 548)));
  return {
    ...a,
    hour,
    sector,
    storage,
    pump,
    total: a.gross[s.selected],
    rpm: Math.round(560 + (a.gross[0] / pump) * 1.36),
  };
}

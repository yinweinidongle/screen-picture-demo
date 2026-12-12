/* SPDX-License-Identifier: MIT */
import { mod, clamp, smooth, keys } from '../../shared/voyage/math.js';
export const pulses = [
  [0, 0.062],
  [9, 0.115],
  [16, 0.63],
  [22, 0.39],
  [33, 0.99],
  [48, 0.86],
  [58, 0.48],
  [63, 0.21],
  [77, 0.09],
  [86, 0.062],
];
export const length = pulses.at(-1)[0];
export const flux = (t) => keys(mod(t, length), pulses);
export const periods = ['蓄积', '初喷', '强喷发', '回落', '余震'];
export const checkpoints = [4, 17, 36, 56, 71];
export function strength(t) {
  const x = flux(t);
  return (
    Math.sin(t * 87.9 + Math.sin(t * 41)) * Math.sin(t * 27.3) * 0.54 * x +
    Math.sin(t * 44) * x * 0.42 +
    Math.cos(t * 2.7) * 0.033
  );
}
export function sample(s) {
  const t = mod(s.t + s.shift, length);
  const q = flux(t),
    cool = flux(t - 8),
    heat = 0.63 * q + 0.37 * cool;
  const range = clamp(t / 22) * (0.41 + 0.59 * cool);
  return {
    t,
    q,
    heat,
    wind: s.wind,
    interval: t < 12 ? 0 : t < 26 ? 1 : t < 48 ? 2 : t < 65 ? 3 : 4,
    temp: Math.round(724 + heat * 426),
    height: 0.3 + Math.pow(q, 0.8) * 4.36,
    channels: [0.88, 1, 0.71].map(
      (v, i) => (0.034 + range) * v * (1 + 0.056 * Math.sin(t * 1.1 + i)),
    ),
    front: 0.022 + smooth(6, 50, t) * (1 - smooth(65, 86, t)),
    signal: strength(t),
  };
}

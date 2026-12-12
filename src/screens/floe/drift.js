/* SPDX-License-Identifier: MIT */
import { clamp, mod, smooth } from '../../shared/voyage/math.js';
export const thickness = [
  26.6, 30.2, 34.7, 39.9, 42.5, 43.7, 43.1, 42.1, 40.2, 38.1, 36.5, 33.2, 31.7, 28.1, 24.6, 22.1,
  19.1, 14.9, 9.1,
];
export function core(x) {
  const f = clamp(9 + x * 0.5, 0, thickness.length - 1);
  const i = Math.min(Math.floor(f), thickness.length - 2);
  return thickness[i] * (1 - f + i) + thickness[i + 1] * (f - i);
}
export function shiftIce(u) {
  const k = clamp(u, 0, 1);
  const f = clamp(k / 0.18);
  const water = Math.max(0, k - 0.18);
  return {
    tilt:
      f ** 2 * 0.82 +
      (0.76 + Math.sin(water * 32) * 0.41 * Math.exp(-water * 4.6)) * smooth(0.12, 0.33, k),
    away: 2.1 * f * f + 10.4 * (1 - Math.exp(-water * 2.9)),
    y:
      -5.36 * f * f +
      smooth(0.18, 0.46, k) * 3.67 -
      Math.sin(water * 31) * Math.exp(-water * 4.8) * 2.06,
  };
}
export const sample = (s) => {
  const t = mod(s.t + s.shift, 36),
    phase = clamp((t - 9) / 18);
  const x = s.probe * 2 - 18,
    total = core(x);
  return {
    t,
    x,
    total,
    depth: total * 0.84,
    phase,
    wave: shiftIce(phase),
    status: t < 9 ? '冰缘稳定' : phase < 0.18 ? '冰缘剥落' : phase < 0.32 ? '触水涌浪' : '浮冰漂移',
    speed: 0.8 + 0.75 * Math.sin(t * 0.235) + 0.153 * Math.cos(t * 1.17),
  };
};

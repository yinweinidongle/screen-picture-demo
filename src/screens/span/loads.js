/* SPDX-License-Identifier: MIT */
import { mod, seed, tau } from '../../shared/voyage/math.js';
export const towers = 58,
  limit = 133,
  deck = 7.24;
export function cable(x) {
  const f = Math.abs(x);
  return f < towers
    ? 10.28 + 18.42 * (f / towers) ** 2
    : 28.7 - 19.44 * ((f - towers) / 54) * (1.41 - (0.41 * (f - towers)) / 54);
}
export function ordinate(x, n = 1) {
  return Math.abs(x) >= towers ? 0 : Math.sin((Math.PI * n * (x + towers)) / (2 * towers));
}
export function wave(x, t, s) {
  const angle = t * tau * (0.192 + 0.04 * s.mode);
  return (
    ordinate(x, s.mode + 1) * Math.cos(angle) * s.wind * 0.0173 +
    (0.082 * ordinate(x, 1) * Math.sin(2 * angle) * s.traffic) / 60
  );
}
export const tension = (x, s) =>
  0.108 +
  0.63 * (s.traffic / 120) * (0.52 + 0.48 * Math.min(1, Math.abs(x) / 58) ** 1.44) +
  s.wind / 113;
const rand = seed(65);
export const vehicles = Array.from({ length: 120 }, (_, i) => ({
  sign: i % 2 ? 1 : -1,
  lane: Math.floor(i / 2) % 3,
  step: (Math.floor(i / 6) * 7) % 20,
  heavy: i % 6 < 2 && rand() < 0.42,
  paint: rand(),
}));
export function locate(v, t) {
  return (
    v.sign *
    (mod((v.step * 0.05 + (v.lane + 0.5) * 0.0094) * 266 + t * (1.64 + v.lane * 0.54), 266) - 133)
  );
}
export function sample(s) {
  const x = s.measure;
  const inSpan = vehicles.slice(0, s.traffic).filter((v) => Math.abs(locate(v, s.t)) < towers);
  return {
    x,
    count: inSpan.length,
    heavy: inSpan.filter((v) => v.heavy).length,
    stress: tension(x, s),
    shift: wave(x, s.t, s) * 32,
    rate: 0.192 + 0.04 * s.mode,
  };
}

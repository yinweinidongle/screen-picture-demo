/* SPDX-License-Identifier: MIT */
import { clamp, mod } from '../../shared/voyage/math.js';
export const bands = [3.62, 4.3, 4.76];
const gaussian = (v, w) => Math.exp(-0.5 * (v / w) ** 2);
export function spectrum(k, cloud = 0) {
  const signal =
    0.027 * gaussian(k - 3.56, 0.11) +
    0.035 * gaussian(k - 4.77, 0.084) +
    0.124 * gaussian(k - 4.305, 0.072) +
    0.047 * gaussian(k - 4.26, 0.18);
  return (
    2.075 +
    0.007 * Math.cos(k * 17) +
    0.003 * Math.sin(k * 41) +
    signal * (1 - cloud * 0.0056) +
    0.018 * cloud * 0.01
  );
}
export function lightcurve(phase, depth) {
  // Project the two demonstration discs onto the plane of the planet for
  // the nominal observer. Only the overlap fraction scales the spectral dip.
  const a = (phase - 0.5) * 1.43,
    r = 1.33,
    R = 6 * (1 - (16 * Math.cos(a)) / 108);
  const d = Math.hypot(16 * Math.sin(a), 0.79 * Math.cos(a));
  if (d >= R + r) return 100;
  let covered = 1;
  if (d > R - r) {
    const q = clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1),
      p = clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1);
    const area = r * r * Math.acos(q) + R * R * Math.acos(p) - d * r * Math.sqrt(1 - q * q);
    covered = clamp(area / (Math.PI * r * r));
  }
  return 100 - depth * covered * (1 - (0.16 * Math.max(0, d * d - 0.79 * 0.79)) / (R * R));
}
export function sample(s) {
  const phase = 1 - Math.abs(mod(s.t, 168) / 84 - 1);
  const k = s.lambda / 1000;
  const angle = (phase - 0.5) * 1.43;
  const depth = spectrum(k, s.haze),
    amount = clamp((depth - 2.07) / 0.175);
  return {
    k,
    depth,
    amount,
    phase,
    light: lightcurve(phase, depth),
    angle,
    planet: [16 * Math.sin(angle), 0.79 * Math.cos(angle), 16 * Math.cos(angle)],
    label: k < 3.94 ? '短波参照' : k < 4.59 ? 'CO₂ 吸收带' : '长波参照',
  };
}

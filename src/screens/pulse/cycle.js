/* SPDX-License-Identifier: MIT */
// A synthetic single-cycle animation. All timing and volumes are illustrative.
import { mod, smooth } from '../../shared/voyage/math.js';
export const phases = ['房缩充盈', '等容收缩', '心室射血', '等容舒张', '舒张充盈'];
export const bounds = [0, 0.17, 0.235, 0.54, 0.63, 1];
export function traceAt(x) {
  const g = (mu, sigma) => Math.exp(-(((x - mu) / sigma) ** 2));
  return (
    0.145 * g(0.084, 0.026) -
    0.18 * g(0.172, 0.009) +
    0.975 * g(0.191, 0.009) -
    0.295 * g(0.212, 0.012) +
    0.26 * g(0.426, 0.061)
  );
}
export const timing = (s) => (s.t * s.bpm) / 60 + s.offset;
export function cycle(f) {
  const k = mod(f);
  // Wrapped fractions can fall a few ulps below the selected phase marker.
  const phase = bounds.findIndex((end) => end === 1 || end > k + 1e-12) - 1;
  const ejection = 0.82 * smooth(0.235, 0.43, k) + 0.18 * smooth(0.37, 0.54, k);
  const fill = 0.78 * smooth(0.63, 0.842, k) + 0.22 * smooth(0.018, 0.153, k);
  const chamber = 0.78 + fill - ejection;
  const beat = smooth(0.174, 0.353, k) - smooth(0.494, 0.74, k);
  const atrium = smooth(0.004, 0.075, k) - smooth(0.128, 0.246, k);
  return {
    k,
    phase,
    beat,
    atrium,
    chamber,
    level: chamber,
    pressure:
      8 +
      5 * atrium +
      (96 + 17 * Math.sin(((k - 0.235) * Math.PI) / 0.29)) *
        (smooth(0.17, 0.238, k) - smooth(0.54, 0.63, k)),
  };
}
export function sample(s) {
  const elapsed = timing(s),
    c = cycle(elapsed);
  return {
    ...c,
    elapsed,
    volume: 52 + s.stroke * c.chamber,
    output: (s.stroke * s.bpm) / 1000,
    duration: 60000 / s.bpm,
  };
}

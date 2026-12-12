/* SPDX-License-Identifier: MIT */
import { clamp, smooth } from '../../shared/voyage/math.js';
// An illustrative open-circuit profile, not a state estimator.
export function potential(x, mode) {
  return (
    3.1 +
    0.35 * smooth(0, 0.14, x) +
    0.42 * x +
    0.24 * smooth(0.75, 1, x) +
    0.056 * Math.sin(Math.PI * x) * (mode === 0 ? 1 : -1)
  );
}
export function sample(s) {
  const fraction = clamp(s.soc * 0.01),
    sign = s.mode === 0 ? 1 : -1,
    negative = Math.round(fraction * 240);
  const moving = (sign > 0 && fraction < 1) || (sign < 0 && fraction > 0);
  return {
    fraction,
    sign,
    negative,
    positive: 240 - negative,
    moving,
    voltage: potential(fraction, s.mode),
  };
}
export function advance(s, dt) {
  const m = sample(s);
  if (s.paused || !m.moving) return;
  s.soc = clamp(s.soc + m.sign * dt * 1.35, 0, 100);
  s.chargeFlow += dt * m.sign * 0.41;
}

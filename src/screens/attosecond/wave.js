/* SPDX-License-Identifier: MIT */
import { mod, tau } from '../../shared/voyage/math.js';
export const widths = [90, 160, 260];
export const pulse = (t, width) => Math.exp(-4 * Math.log(2) * (t / width) ** 2);
export function field(t, period, width) {
  return Math.sqrt(pulse(t, width)) * Math.cos((tau * t) / period);
}
// A normalized, synthetic pump/probe illustration in attoseconds. Neither
// the illustrated displacement nor a false-colour pixel is an instrument fit.
export function sample(s) {
  const time = mod(s.t, 14) / 14,
    delay = s.sweep ? Math.round(500 - 500 * Math.cos(s.t * 0.61 + s.startPhase)) : s.delay;
  const width = widths[s.width];
  // A repeating pulse train enters from the opposite edge as each pulse exits.
  const position = (time - 0.5) * 12.6;
  const shift = delay * 0.00245;
  const streak = Math.cos((tau * delay) / 2400),
    spread = width / 260;
  return {
    width,
    delay,
    position,
    probe: mod(position - shift + 6.3, 12.6) - 6.3,
    streak,
    spread,
    overlap: pulse(delay, Math.hypot(380, width)),
    energy: 43.8 + streak * 3.7,
  };
}

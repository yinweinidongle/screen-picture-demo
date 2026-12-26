/* SPDX-License-Identifier: MIT */
import { mix, mod, smooth, tau } from '../../shared/voyage/math.js';
// A short contraction followed by a slower refill. Kept in sync with the vertex shader.
export function contraction(turn) {
  const phase = mod(turn);
  return smooth(0.02, 0.31, phase) * (1 - smooth(0.31, 0.93, phase));
}
export function swim(s) {
  const k = contraction(s.turn);
  return { k, width: mix(32, 24.64, k), flex: k * 23, phase: mod(s.turn), wave: s.turn * tau };
}

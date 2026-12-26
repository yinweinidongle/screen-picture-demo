/* SPDX-License-Identifier: MIT */
import { clamp, mix } from '../../shared/voyage/math.js';

// Scaled teaching model, independent of any certified engine deck.
// N1 and N2 are fractions of two different reference spindle speeds.
export function cycle(s) {
  const k = clamp(s.throttle / 100);
  const n1 = 22 + 78 * k ** 0.84,
    n2 = 56 + 44 * k ** 0.81;
  const lp = n1 * 32,
    hp = n2 * 134;
  const ratio = 3.2 + 31 * k ** 1.5,
    tIn = 288;
  const compressor = tIn * (1 + (ratio ** 0.286 - 1) / 0.86);
  const hot = 940 + 805 * k;
  const temps = [
    tIn,
    tIn + 16 + 40 * k,
    compressor,
    hot,
    hot - (compressor - tIn) * 0.93,
    hot - (compressor - tIn) * 0.93 - 146 - 73 * k,
  ].map((v) => v - 273.15);
  return {
    k,
    n1,
    n2,
    lp,
    hp,
    temps,
    ratio,
    thrust: mix(4, 278, k ** 1.92),
    gap: s.layout === 2 ? s.spread * 0.01 : 0,
  };
}
export const banks = ['进气', '风扇', '压气', '燃烧', '涡轮', '排气'];

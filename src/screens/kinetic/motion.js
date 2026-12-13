import { mod, smooth } from '../../shared/voyage/math.js';
export const phase = (s) => mod(s.t / 6 + s.offset);
export function motion(p, style = 0) {
  const fold = smooth(0.03, 0.38, p) * smooth(0.98, 0.68, p);
  return {
    p,
    x: (p - 0.5) * 4.25,
    y: 0.99 + 4.905 * p * (1 - p),
    fold,
    knee: (style ? 15 : 133) * fold,
    spin: 360 * (0.26 * p + 0.74 * smooth(0.08, 0.92, p)),
  };
}

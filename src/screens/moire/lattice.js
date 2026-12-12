/* SPDX-License-Identifier: MIT */
import { deg } from '../../shared/voyage/math.js';
export const pitch = 0.246; // Approximate graphene Bravais repeat in nm.
export const presets = [1.1, 2.3, 3.6, 5.4];
export function period(degrees) {
  return pitch / (2 * Math.sin(deg(degrees) * 0.5));
}
export function sample(s) {
  const angle = s.scan ? +(3.25 - 2.75 * Math.cos(s.t * 0.29 + s.phase)).toFixed(2) : s.theta;
  const cycle = period(angle);
  return {
    angle,
    cycle,
    area: cycle ** 2 * Math.sqrt(3) * 0.5,
    rotation: deg(angle),
    cells: (cycle / pitch) ** 2,
    spread: 0.13 + s.gap / 42,
  };
}

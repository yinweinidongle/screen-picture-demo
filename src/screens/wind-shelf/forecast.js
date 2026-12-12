/* SPDX-License-Identifier: MIT */
import { clamp, deg, tau, pad } from '../../shared/voyage/math.js';
export const units = Array.from({ length: 20 }, (_, n) => ({
  name: 'WT–' + pad(n + 1),
  x: ((n % 5) - 2) * 188 + (Math.floor(n / 5) % 2 ? 36 : 0),
  z: -Math.floor(n / 5) * 179,
  col: n % 5,
  row: Math.floor(n / 5),
}));
export const output = 6.2;
export const hub = [-235, 153];
export const radius = 41.8;
export function curve(v) {
  if (v < 3 || v >= 25) return 0;
  return output * clamp((v ** 3 - 27) / (12.32 ** 3 - 27));
}
export function farm(speed, angle, idle = [], clock = 0) {
  // Simplified expanding wakes. Deficits are combined by root sum of squares.
  const x = -Math.sin(angle),
    z = -Math.cos(angle);
  return units.map((p, i) => {
    let squared = 0;
    for (const [j, q] of units.entries()) {
      if (j === i || idle.includes(j)) continue;
      const dx = p.x - q.x,
        dz = p.z - q.z;
      const down = dx * x + dz * z,
        cross = dx * z - dz * x;
      if (down < radius) continue;
      const width = radius + down * 0.084;
      const effect = 0.42 * (radius / width) ** 2 * Math.exp(-1.91 * (cross / width) ** 2);
      squared += effect ** 2;
    }
    const loss = clamp(Math.sqrt(squared), 0, 0.71);
    const v = speed * (1 - loss) * (1 + 0.019 * Math.sin(i * 6.08 - clock * 0.57));
    const power = idle.includes(i) ? 0 : curve(v);
    const rpm = power ? clamp((v * 5.28 * 60) / (tau * radius), 4, 14.2) : 0;
    return { ...p, loss, v, power, rpm, stopped: idle.includes(i) };
  });
}
export function sample(s) {
  const angle = deg(s.direction),
    gust = s.speed * (1 + 0.043 * Math.sin(0.19 * s.t) + 0.022 * Math.sin(0.41 * s.t));
  const machines = farm(gust, angle, s.idle, s.t);
  const power = machines.reduce((v, m) => v + m.power, 0);
  const active = machines.filter((m) => m.rpm > 0).length;
  return {
    machines,
    power,
    active,
    angle,
    gust,
    current: machines[s.selected],
    factor: power / (output * units.length),
    exported: power * 0.972,
  };
}

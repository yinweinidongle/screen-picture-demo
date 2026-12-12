/* SPDX-License-Identifier: MIT */
import { smooth, clamp, mod } from '../../shared/voyage/math.js';
export const hours = 72;
export function fix(h) {
  const t = clamp(h / 72);
  const p = 1 - (1 - t) ** 1.42;
  const lat = 11.3 + 8.2 * t + 10.1 * t ** 2;
  const lon = 151.69 - 22.7 * p + 2.7 * t ** 5;
  const grade = clamp(0.17 + 0.81 * smooth(0, 0.664, t) - 0.53 * smooth(0.67, 1, t));
  return {
    lat,
    lon,
    grade,
    pressure: 1004 - 76 * grade,
    speed: 17 + 44 * grade,
    radius: 58 - 29 * grade,
    rain: 21 + 81 * grade * grade,
    phase: grade > 0.856 ? '成熟期' : t > 0.67 ? '减弱期' : grade > 0.4 ? '增强期' : '发展期',
  };
}
export function windAt(km, eye, max, h) {
  const r = Math.max(0.01, km),
    v = r < eye ? (max * r) / eye : max * (eye / r) ** 0.51;
  return v * (0.93 + 0.09 * Math.exp(-((h - 1) ** 2) * 0.5) - smooth(2, 16, h) * 0.72);
}
export const sample = (s) => {
  const hour = mod(s.t * 0.49 + s.shift, 72);
  const f = fix(hour);
  return {
    ...f,
    hour,
    wind: windAt(s.distance, f.radius, f.speed, s.altitude),
    rotation: s.t * 0.024,
    h: s.altitude,
  };
};

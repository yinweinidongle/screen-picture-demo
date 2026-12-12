/* SPDX-License-Identifier: MIT */
import { clamp, mod, smooth, ramp } from '../../shared/voyage/math.js';
export const duration = 54;
export const notable = [34, 21];
export const flights = [
  ['VA 681', 'YUN', '云海', 'SEN', '森岛', 'A06'],
  ['VA 214', 'BAY', '湾港', 'YUN', '云海', 'A09'],
];
// A piecewise kinematic storyboard. The vertical velocity is the derivative
// of altitude. Main-gear reference, metres, seconds, radians.
export function approach(t, inbound = false) {
  const q = clamp(t, 0, duration);
  if (!inbound) {
    const u = Math.max(0, q - 30),
      v = Math.min(q, 30);
    const speed = (v * 82) / 30 + u * 1.05;
    const x = -1530 + (v * v * 41) / 30 + u * (82 + 0.525 * u);
    const y = u < 4 ? 1.51 * u * u : 12.08 * (u - 2);
    const pitch = 0.193 * smooth(26.5, 31, q) - 0.067 * smooth(34, 47, q);
    return {
      x,
      y,
      speed,
      climb: Math.min(u * 3.02, 12.08),
      pitch,
      bank: smooth(38, 47, q) * 0.21,
      gear: 1 - ramp(32.5, 38.5, q),
      phase:
        q < 2
          ? '开始滑跑'
          : q < 26.5
            ? '离地加速'
            : q < 30
              ? '抬前轮'
              : q < 38.5
                ? '离地爬升'
                : '转向离场',
    };
  }
  const u = Math.max(0, 24 - q),
    v = Math.max(0, q - 24);
  const speed = 76 - 2.24 * v;
  const x = -872 - u * 76 + v * (76 - 1.12 * v);
  const y = u <= 3 ? u * (0.58 * u + 0.62) : 4.1 * u - 5.22;
  return {
    x,
    y,
    speed,
    climb: u ? -(0.62 + 1.16 * Math.min(3, u)) : 0,
    pitch: 0.036 + 0.054 * smooth(20, 24, q) - 0.09 * smooth(24, 27.6, q),
    bank: 0,
    gear: 1,
    phase:
      q < 20
        ? '五边进近'
        : q < 24
          ? '拉平接地'
          : q < 28
            ? '主轮着陆'
            : q < 49
              ? '减速滑跑'
              : '脱离准备',
  };
}
export const sample = (s) => {
  const q = mod(s.t - s.offset, duration),
    flight = approach(q, !!s.inbound);
  return { ...flight, q, record: flights[s.inbound], night: s.night ? 1 : 0 };
};

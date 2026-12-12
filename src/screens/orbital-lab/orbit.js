/* SPDX-License-Identifier: MIT */
import { deg, mod, tau, keys, smooth } from '../../shared/voyage/math.js';
export const period = 92.5 * 60;
export const checkpoints = [
  [1, '远距伴飞'],
  [15, '接近'],
  [31, '末端靠拢'],
  [45, '连接'],
  [77, '分离'],
];
export function positionAt(f) {
  const a = f * tau,
    i = deg(41.5);
  return {
    lat: (Math.asin(Math.sin(a) * Math.sin(i)) * 360) / tau,
    lon:
      mod(
        (Math.atan2(Math.sin(a) * Math.cos(i), Math.cos(a)) * 360) / tau + 120 + 180 - f * 23.1,
        360,
      ) - 180,
  };
}
// Playback distances and speeds are artistic scale cues. No vehicle guidance.
export function rendezvous(t) {
  const q = mod(t, 94);
  const distance = keys(q, [
    [0, 29],
    [4, 29],
    [18, 7],
    [31, 1.34],
    [38, 0],
    [63, 0],
    [72, 4.2],
    [87, 29],
    [94, 29],
  ]);
  const v = distance / 29;
  const dx = -3.74 * v ** 1.46,
    dy = 2.2 * v;
  return {
    q,
    distance,
    dx,
    dy,
    aligned: distance < 0.002,
    stage:
      q < 4
        ? '伴飞'
        : q < 18
          ? '接近'
          : q < 38
            ? '末端靠拢'
            : q < 63
              ? '已对接'
              : q < 87
                ? '分离'
                : '伴飞',
  };
}
export function sample(s) {
  const h = rendezvous(s.t + s.seek);
  const revolutions = (s.t / period) * 12 + s.orbit;
  const f = mod(revolutions);
  const loc = positionAt(revolutions);
  const light = 1 - smooth(0.16, 0.29, Math.abs(f - 0.334));
  const sunlight = s.override === 0 ? light : s.override === 1 ? 1 : 0;
  const axis = deg(27 + 29 * Math.sin(f * tau - 0.46));
  const tilt = s.manual == null ? axis : deg(s.manual);
  const alignment = Math.max(0, Math.cos(axis - tilt));
  const kW = 64.32 * alignment * sunlight;
  return {
    ...loc,
    ...h,
    f,
    sunlight,
    axis,
    tilt,
    alignment,
    kW,
    charge: 76 + 7.21 * Math.sin((f - 0.34) * tau),
    alt: 411.68 + 3.44 * Math.cos(tau * f),
  };
}

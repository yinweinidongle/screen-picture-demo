/* SPDX-License-Identifier: MIT */
import { clamp, smooth, deg } from '../../shared/voyage/math.js';

// A bounded, illustrative polar diagram. No team telemetry or routing data.
export const sheetAngle = (twa) => clamp(5 + 0.302 * (twa - 28), 4, 52);
export function polar(twa) {
  const phi = deg(twa);
  return (
    (1.12 + 1.06 * Math.sin(phi) ** 1.36 + 0.13 * Math.sin(3 * phi)) *
    smooth(21, 59, twa) *
    (1 - 0.52 * smooth(136, 180, twa))
  );
}
export function sail(s) {
  const wind = s.wind * (1 + 0.031 * Math.sin(s.t * 1.371) + 0.01 * Math.cos(3.09 * s.t));
  const trim = s.auto ? Math.round(sheetAngle(s.course)) : s.trim;
  const err = (trim - sheetAngle(s.course)) / 22;
  const efficiency = 0.34 + 0.66 * Math.exp(-err * err);
  const speed = wind * polar(s.course) * efficiency;
  const v = wind * Math.sin(deg(s.course));
  const u = speed + wind * Math.cos(deg(s.course));
  const awe = Math.hypot(u, v);
  const lift = smooth(10, 26, speed);
  const heel = deg(1 + 5 * lift + 0.92 * Math.sin(s.t * 1.17));
  return {
    wind,
    trim,
    speed,
    efficiency,
    awa: (Math.atan2(v, u) * 180) / Math.PI,
    awe,
    lift,
    heel,
    ride: 0.156 + 1.072 * lift,
    vmg: speed * Math.cos(deg(s.course)),
  };
}

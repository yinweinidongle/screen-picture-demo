/* SPDX-License-Identifier: MIT */
import { clamp, smooth } from '../../shared/voyage/math.js';
export const seasons = ['春生', '盛夏', '秋染', '冬藏'];
export const route = ['林间漫步', '林冠远眺', '蕨下微观', '溪流浅滩', '夜访萤火'];
export const light = (hour) => Math.max(0, Math.sin(((hour - 5.4) * Math.PI) / 13.9));
export function sample(s) {
  const h = s.hour / 10,
    phase = s.season;
  const sun = light(h),
    trans = smooth(0.0, 0.22, sun);
  const wet = s.weather === 1;
  const k = wet ? 0.66 : 1;
  const air = [11.2, 20.4, 10.6, -5.8][phase] + 6.8 * sun - 2.8 * wet - 0.11 * s.wind;
  const lux = [73, 58, 84, 91][phase] * sun * k;
  return {
    h,
    sun,
    lux,
    air,
    night: 1 - trans,
    wet: +wet,
    rh: clamp(89 - 24 * sun - 4 * phase + 16 * wet, 38, 99),
    wind: s.wind,
    season: s.season,
  };
}

/* SPDX-License-Identifier: MIT */
import { mod, smooth, tau } from '../../shared/voyage/math.js';
export const hubs = [
  { name: '天环', code: 'CEN', x: 0, z: -6, height: 28, scale: 1.2 },
  { name: '潮汐', code: 'BAY', x: -13, z: 10, height: 19.7, scale: 0.86 },
  { name: '星港', code: 'AIR', x: 13, z: 10, height: 20.7, scale: 0.96 },
];
export const layers = [
  { name: '地下轨道', color: '#5bc2ff', level: '−24 m', volume: 8150 },
  { name: '地面交通', color: '#ffb658', level: '±0 m', volume: 5710 },
  { name: '空中连廊', color: '#72f9df', level: '+48 m', volume: 3280 },
  { name: '低空航线', color: '#fa9fb7', level: '+96 m', volume: 1160 },
];
const peak = (t, w) => Math.exp(-0.5 * (t / w) ** 2);
export function demand(h, t, i) {
  const volume = layers[i].volume * h.scale;
  const activity =
    0.108 +
    0.3 * peak(t - 13, 5.5) +
    0.56 * peak(t - 8 - i * 0.31, 1.3) +
    0.604 * peak(t - 18 - i * 0.24, 1.84);
  const pattern =
    1 +
    0.104 * Math.cos((t * tau) / 12 + i * 1.913 + h.x) +
    Number(h.code === 'AIR' && i === 3) * 0.62;
  return Math.round(volume * activity * pattern);
}
export const series = (h) =>
  Array.from({ length: 25 }, (_, hr) => layers.map((v, i) => demand(h, hr, i)));
export const totals = (a) => a.reduce((x, y) => x + y, 0);
export function sample(s) {
  const h = hubs[s.hub],
    hour = s.minute / 60;
  const traffic = layers.map((l, i) => demand(h, hour, i)),
    total = totals(traffic);
  const at = (hour) => totals(layers.map((l, i) => demand(h, hour, i)));
  const delta = total - at(mod(hour - 1, 24));
  return {
    h,
    hour,
    traffic,
    total,
    delta,
    day: smooth(5, 8, hour) * (1 - smooth(17.8, 20.5, hour)),
    warm: peak(hour - 18.65, 1.11) + peak(hour - 6.18, 1.06),
    time: [Math.floor(hour), Math.floor(s.minute % 60)]
      .map((n) => String(n).padStart(2, '0'))
      .join(':'),
    density: total / 18900,
  };
}

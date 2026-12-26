/* SPDX-License-Identifier: MIT */
import { clamp, mix, mod, tau } from '../../shared/voyage/math.js';
import { project } from './geography.js';

// Illustrative hourly demand on three approaches. The two directions have
// different peaks. Distances and reported roof heights are decoded separately.
export const crossings = [
  {
    name: '布鲁克林桥',
    en: 'Brooklyn',
    start: project(-74.00383, 40.71152),
    end: project(-73.99016, 40.70069),
    mid: project(-73.99696, 40.70608),
    span: 4.86,
    tower: 0.843,
    capacity: 3910,
    phase: 0.1,
  },
  {
    name: '曼哈顿桥',
    en: 'Manhattan',
    start: project(-73.99506, 40.71552),
    end: project(-73.98639, 40.69992),
    mid: project(-73.9905, 40.70695),
    span: 4.48,
    tower: 1.035,
    capacity: 5280,
    phase: -0.44,
  },
  {
    name: '威廉斯堡桥',
    en: 'Williamsburg',
    start: project(-73.98583, 40.71761),
    end: project(-73.96665, 40.712),
    mid: project(-73.97634, 40.71494),
    span: 4.88,
    tower: 1.02,
    capacity: 5970,
    phase: 0.68,
  },
];
const peak = (h, c, w) => Math.exp(-(((h - c) / w) ** 2));
export function demand(hour, i) {
  const b = crossings[i],
    h = mod(hour - b.phase, 24),
    day = peak(h, 13.6, 6.1),
    eve = peak(h, 18.45, 2.08),
    am = peak(h, 8.3, 1.74);
  const inbound = 0.085 + 0.229 * day + 0.29 * am + 0.125 * eve + 0.034 * peak(h, 22, 2);
  const outbound = 0.077 + 0.196 * day + 0.124 * am + 0.338 * eve + 0.071 * peak(h, 21.3, 1.95);
  const n = Math.round(b.capacity * inbound),
    out = Math.round(b.capacity * outbound);
  const pressure = clamp(
    ((n + out) / b.capacity) * (1.14 + 0.08 * Math.cos(i * 3.9 + h * 0.5)),
    0,
    1,
  );
  return { n, out, total: n + out, pressure, speed: Math.round(54 - 36 * pressure ** 1.82) };
}
export function network(hour) {
  const bridges = crossings.map((_, i) => demand(hour, i));
  const n = bridges.reduce((a, b) => a + b.n, 0),
    out = bridges.reduce((a, b) => a + b.out, 0);
  const sum = bridges.reduce((a, b) => a + b.total / b.speed, 0);
  return {
    bridges,
    n,
    out,
    total: n + out,
    speed: (n + out) / sum,
    load: bridges.reduce((a, b) => a + b.pressure, 0) / 3,
  };
}
export const day = Array.from({ length: 97 }, (_, i) => network(i / 4));
export function sample(s) {
  const hour = mod(s.minute / 60, 24),
    stats = network(hour);
  const sun = clamp((Math.cos(((hour - 12.4) * tau) / 24) + 0.08) * 1.9);
  return { ...stats, hour, sun, traffic: mix(0.22, 1.02, stats.load), flow: s.t };
}

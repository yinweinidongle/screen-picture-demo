/* SPDX-License-Identifier: MIT */
import { seed, clamp, mod } from '../../shared/voyage/math.js';
export const spectrum = [
  '#ff443c',
  '#ff8734',
  '#ffd343',
  '#aeed52',
  '#38ffc3',
  '#2adefa',
  '#439aff',
  '#605cff',
];
export const events = [
  ['E–724', '贯穿径迹', [1, 0.52, -0.18], 3.84, 1.7],
  ['E–812', '级联光团', [0.43, -0.9, 0.22], 2.58, 1.05],
  ['E–906', '双簇事件', [0.84, -0.6, 0.25], 4.16, 1.9],
];
export const at = (index, p) =>
  events[index][2].map((v) => v * ((p - 0.5) * (index === 1 ? 2.25 : 10.45)));
export function detectors() {
  // Triangular pitch, denser centre. Deliberately schematic positions.
  const random = seed(349),
    sites = [];
  for (let j = -6; j <= 6; j++)
    for (let i = -6; i <= 6; i++) {
      const x = (i + j * 0.5) * 1.11,
        z = j * 0.962;
      if (x * x + z * z > 0.14) sites.push([x, z]);
    }
  sites.sort(([x, z], [a, b]) => x * x + z * z - a * a - b * b);
  const array = sites.slice(0, 78);
  for (let i = 0; i < 8; i++)
    array.push([0.57 * Math.cos(i * 0.7854), 0.57 * Math.sin(i * 0.7854)]);
  return array.flatMap(([x, z], j) =>
    Array.from({ length: 60 }, (_, k) => [x, (29.5 - k) * 0.15, z, j, k, random()]),
  );
}
export const geometry = detectors();
export function record(index) {
  const [, , axis] = events[index],
    inv = 1 / Math.hypot(...axis),
    axisN = axis.map((x) => x * inv);
  const bins = Array(64).fill(0),
    hits = [];
  for (const [x, y, z, string, module, jitter] of geometry) {
    const d = x * axisN[0] + y * axisN[1] + z * axisN[2],
      r = x * x + y * y + z * z;
    const radial = Math.sqrt(Math.max(0, r - d * d));
    let dist = radial,
      t = 0.077 + d * 0.074 + 0.046 * radial;
    // An extended track, a localized shower, or two separated showers.
    t += 0.413;
    if (index === 1) {
      dist = Math.sqrt(r - 0.36 * d * d);
      t = 0.048 + dist * 0.29 + d * 0.066;
    }
    if (index === 2) {
      dist = Math.hypot(radial, Math.min(Math.abs(d + 2.7), Math.abs(d - 2.3)) * 0.75);
      t = (d < 0 ? 0.055 : 0.56) + dist * 0.153 + 0.023 * d;
    }
    const light =
      Math.exp(-dist * dist * (index === 1 ? 0.61 : 0.9)) *
      (0.12 + jitter ** 2 * 1.4) *
      (0.74 + 0.26 * Math.cos(d * 3.75));
    if (light < 0.016) continue;
    const time = clamp(t + 0.085 * jitter, 0.008, 0.995);
    const charge = Math.round(light * 97 + 1);
    hits.push({ x, y, z, time, charge, string, module });
    bins[Math.min(63, Math.floor(time * 64))] += charge;
  }
  hits.sort((a, b) => a.time - b.time);
  let sum = 0;
  for (const hit of hits) hit.total = sum += hit.charge;
  return { bins, hits, sum, axis: axisN, max: Math.max(...bins) };
}
export const records = events.map((_, i) => record(i));
export function sample(s) {
  const event = events[s.event],
    record = records[s.event];
  const phase = mod(s.t, 13.5),
    progress = Math.min(1, phase / 9.8),
    { hits } = record;
  let l = 0,
    r = hits.length;
  while (l < r) {
    const k = (l + r) >> 1;
    if (hits[k].time <= progress) l = k + 1;
    else r = k;
  }
  const hit = hits[l - 1];
  return {
    progress,
    record,
    event,
    count: l,
    charge: hit?.total ?? 0,
    duration: event[3],
    elapsed: event[3] * progress,
    lead: at(s.event, progress),
    index: s.event,
  };
}

/* SPDX-License-Identifier: MIT */
import { mix, clamp, mod } from '../../shared/voyage/math.js';
export const run = 552;
export const pitch = (d) => -0.319 + 0.054 * Math.cos(d * 0.035) + 0.036 * Math.sin(d * 0.118);
export const snow = (d) =>
  -0.319 * d + (0.054 / 0.035) * Math.sin(d * 0.035) - (0.036 / 0.118) * Math.cos(d * 0.118);
const w = Math.PI / 32;
export const course = (d, ghost = false) =>
  Math.sin(d * w) * (ghost ? 4.95 : 4.12) +
  0.9 * Math.sin(d * 0.05) +
  (ghost ? 0.35 * Math.cos(d * 0.053) : 0);
export const gates = Array.from({ length: 17 }, (_, i) => 16 + 32 * i);
export const times = [104, 208, 324, 440, run];
// Distance-indexed integration: resolve gravity along the grade and take
// kinetic energy loss from drag and edge friction before integrating time.
function prepare(ghost) {
  let data = [],
    v = 8.81,
    t = 0;
  for (let d = 0; d <= run + 49; d += 0.25) {
    const x = course(d, ghost);
    const lateral = (course(d + 0.125, ghost) - course(d - 0.125, ghost)) / 0.25;
    const curvature =
      (course(d + 1, ghost) - 2 * x + course(d - 1, ghost)) / Math.pow(1 + lateral * lateral, 1.5);
    const k = Math.sqrt(1 + lateral * lateral + pitch(d) ** 2),
      ds = k * 0.25;
    const a =
      (-9.81 * pitch(d)) / k -
      0.319 -
      0.00377 * v * v -
      Math.abs(curvature) * 0.046 * v * v -
      (ghost ? 0.094 : 0);
    const lean = Math.atan2(v * v * curvature, 9.81);
    data.push({ x, t, d, v, lean, dx: lateral });
    v = Math.sqrt(Math.max(1, v * v + 2 * a * ds));
    t += ds / v;
  }
  return data;
}
export const rider = prepare(false),
  pace = prepare(true);
export const duration = rider[run * 4].t;
export function at(table, t) {
  let a = 0,
    b = table.length - 1;
  while (b - a > 1) {
    const i = (a + b) >> 1;
    if (table[i].t > t) b = i;
    else a = i;
  }
  const u = table[a],
    v = table[b],
    k = clamp((t - u.t) / (v.t - u.t));
  const p = {};
  for (const prop in u) p[prop] = mix(u[prop], v[prop], k);
  p.y = snow(p.d);
  p.z = -p.d;
  return p;
}
export function sample(s) {
  const t = mod(s.t + s.shift, duration + 1.18),
    lead = at(rider, t),
    other = at(pace, t);
  const time = Math.min(t, duration);
  const d = Math.min(lead.d, run) * 4,
    i = Math.floor(d);
  const delta = time - mix(pace[i].t, pace[i + 1].t, d - i);
  // A selected checkpoint belongs to the split it closes, including a wrapped clock.
  const split = time >= duration - 1e-9 ? -1 : times.findIndex((end) => lead.d <= end + 1e-7);
  return { lead, other, time, t, delta, gate: gates.filter((k) => k <= lead.d).length, split };
}
export const format = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
export const diff = (n) => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2);

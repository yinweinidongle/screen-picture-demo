/* SPDX-License-Identifier: MIT */
import { clamp, ramp, tau, mix } from '../../shared/voyage/math.js';
export const names = ['南', '东南', '东', '东北', '北', '西北', '西', '西南'];
export const letters = 'ABCDEFGH';
export const tiers = [
  { depth: 0, y: 1.6, rows: 18, step: 0.45 },
  { depth: 17.86, y: 13.71, rows: 20, step: 0.607 },
];
// A rounded rectangle instead of a scaled circle keeps the seats behind the goals close to the pitch.
export function oval(a, d = 0, y = 0, n = 2.71) {
  const sn = Math.sin(a),
    cs = Math.cos(a),
    r = (Math.abs(sn) ** n + Math.abs(cs) ** n) ** (-1 / n);
  return [sn * (68 + d) * r, y, cs * (48 + d) * r];
}
export function seating() {
  const bands = [];
  for (const [tier, { depth, y, rows, step }] of tiers.entries()) {
    for (let row = 0; row < rows; row++) {
      const d = depth + row * 0.824,
        h = y + row * step;
      for (let k = 0; k < 32; k++) {
        const a0 = ((k - 2) * tau) / 32,
          a1 = a0 + tau / 32;
        const [x, , z] = oval(a0, d),
          [u, , v] = oval(a1, d);
        const len = Math.hypot(u - x, v - z);
        const margin = row < 4 && k % 2 === 0 ? 2.09 : 0.72;
        const n = Math.floor((len - 2 * margin) / 0.535);
        bands.push({
          tier,
          row,
          d,
          h,
          n,
          start: a0 + ((margin / len) * tau) / 32,
          end: a1 - ((margin / len) * tau) / 32,
          zone: k >> 2,
        });
      }
    }
  }
  return bands;
}
export const bands = seating();
const rates = [0.947, 0.782, 0.86, 0.694, 0.969, 0.817, 0.746, 0.896];
export const zones = names.map((name, i) => {
  const count = bands.filter((b) => b.zone === i).reduce((s, r) => s + r.n, 0);
  return {
    name,
    id: letters[i],
    a: (i * tau) / 8,
    seats: count,
    initial: Math.round(count * rates[i]),
    length: [20, 17.5, 19, 16, 21, 18, 17, 19.5][i],
  };
});
export const capacity = zones.reduce((v, z) => v + z.seats, 0);
export const crowd = zones.reduce((v, z) => v + z.initial, 0);
// Minutes after the whistle. This is an illustrative playback with independent queues, not a prediction.
export function attendance(t) {
  const districts = zones.map(({ length, initial, seats }, i) => {
    const gone = (k) => Math.round(initial * ramp((i % 3) * 0.36, length, k, 0.31));
    const out = gone(t),
      inside = initial - out;
    return { out, inside, ratio: inside / seats, rate: gone(t) - gone(t - 1) };
  });
  const exit = districts.reduce((v, z) => v + z.out, 0);
  const rate = districts.reduce((v, z) => v + z.rate, 0);
  const inside = crowd - exit;
  return { districts, rate, inside, exit, percent: (inside / capacity) * 100 };
}
export const presets = ['赛场', '光秀', '休场'];
export function sample(s) {
  const minutes = s.mode === 1 ? clamp(s.base + (s.t - s.since) * 0.38, 0, 22) : 0;
  const count = attendance(minutes);
  const roof = mix(
    s.from,
    s.roof,
    ramp(0, Math.max(0.1, Math.abs(s.roof - s.from) * 0.081), s.t - s.last),
  );
  const brightness = [1, 0.32, 0.09][s.light] * s.level * 0.01;
  const power = Math.round(
    263 +
      brightness * 488 +
      (s.light === 1 ? 218 : 0) +
      count.inside * 0.0034 +
      (Math.abs(s.roof - roof) > 0.01 ? 65 : 0),
  );
  return {
    ...count,
    zone: zones[s.zone],
    block: count.districts[s.zone],
    roof,
    brightness,
    power,
    minutes,
  };
}

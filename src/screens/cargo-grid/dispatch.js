/* SPDX-License-Identifier: MIT */
import { mod, ramp, mix, keys, seed } from '../../shared/voyage/math.js';
export const orders = [
  ['Q–2086', '数码配件', 2, 5, -1, 6.8, 'A2'],
  ['Q–2091', '装配组件', 5, 2, 1, -6.8, 'B2'],
  ['Q–2104', '电子模块', 0, 4, 1, 13.6, 'A1'],
  ['Q–2108', '仪表备件', 7, 1, -1, -13.6, 'B1'],
];
export const phases = [
  [0, '巷道取箱'],
  [7.8, '穿梭运输'],
  [22, '移交堆垛机'],
  [28, '垂直下架'],
  [37, '读码复核'],
  [43, '输送分拣'],
  [54, '抵达出库口'],
];
export const landmarks = [5.5, 14.6, 25.2, 32.2, 40.64, 48.1, 56.96];
export const lane = 6.8,
  aisles = 5,
  cols = 13,
  levels = 7,
  spacing = 2.39,
  cross = 2.28,
  base = 1.14;
export const shelfX = (i) => (i - 6) * spacing;
export const height = (i) => 1.59 * i + 1.12;
export const duration = 62;
export function inventory() {
  const rng = seed(242);
  const slots = [];
  for (let i = -2; i <= 2; i++)
    for (const d of [-1, 1])
      for (let j = 0; j < levels; j++)
        for (let k = 0; k < cols; k++) {
          const reserved = i === 0 && orders.some(([, , a, b, s]) => a === k && b === j && s === d);
          const occupied = reserved || rng() < 0.79;
          slots.push({ aisle: i, d, j, k, occupied, reserved });
        }
  return slots;
}
export const stock = inventory();
export const used = stock.filter((p) => p.occupied).length;
export function packageAt(t, idx) {
  const q = mod(t, duration),
    o = orders[idx];
  const origin = shelfX(o[2]),
    h = height(o[3]),
    side = o[4],
    target = o[5];
  const phase = phases.findLastIndex(([start]) => q >= start);
  const shuttle = keys(q, [
    [0, origin],
    [8, origin],
    [22, 14.81],
    [29, 14.81],
    [59, origin],
    [62, origin],
  ]);
  const fork = cross * side * (ramp(0.2, 3.33, q) - ramp(4.32, 7.79, q));
  const lift = 0.118 * ramp(3.42, 4.25, q);
  const pick = q < 4.32 ? cross * side : fork;
  const mast = keys(q, [
    [0, base],
    [5, base],
    [19.6, h + 0.118],
    [28, h + 0.118],
    [37, base],
    [62, base],
  ]);
  const handoff = ramp(22, 27.9, q);
  const scan = ramp(37, 43, q, 0.155);
  const sort = ramp(43, 54, q, 0.161);
  const exit = ramp(54, 60, q, 0.193);
  const x =
    q < 22 ? shuttle : q < 28 ? mix(14.81, 18.02, handoff) : 18.02 + 5.6 * scan + 8.46 * exit;
  const z = pick + sort * target;
  const y = q <= 28 ? h + lift : mast;
  const handler =
    q < 3.42
      ? '货位'
      : q < 22
        ? '穿梭车'
        : q < 37
          ? '堆垛机'
          : q < 43
            ? '读码台'
            : q < 54
              ? '分拣线'
              : o[6] + ' 出库口';
  return {
    q,
    o,
    phase,
    handler,
    x,
    y,
    z,
    shuttle,
    mast,
    h,
    fork,
    origin,
    side,
    scan,
    sort,
    exit,
    target,
    lift,
  };
}
export const throughput = (t) =>
  Math.round(714 + 64 * Math.cos(t * 0.076) + 27 * Math.sin(0.28 * t));
export function sample(s) {
  const a = packageAt(s.t + s.offset, s.order);
  return {
    ...a,
    occupied: used - (a.q >= 4.32 ? 1 : 0),
    completed: Math.floor((s.t + 3) / 34) + 1286,
    rate: throughput(s.t),
  };
}

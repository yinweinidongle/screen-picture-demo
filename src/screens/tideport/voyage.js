/* SPDX-License-Identifier: MIT */
import { tau, mod, mix, ramp, keys, clamp, seed } from '../../shared/voyage/math.js';
export const length = 116;
export const phases = [
  [0, '锁定吊具'],
  [5, '舱面起升'],
  [13, '跨岸横移'],
  [27, '装载移交'],
  [43, '无人运输'],
  [75, '场桥接箱'],
  [88, '堆场横移'],
  [102, '落箱入位'],
];
export const cranes = [-52, 0, 52];
export const bayX = 82,
  truckX = 102,
  yardZ = -93;
export const pickZ = 13.25,
  landZ = -22,
  table = 3.5;
export const level = 2.66;
export const deck = 12.05;
export const base = deck + 4 * level;
export const trailer = table + 1.58;
export const slot = table + 3 * level;
// The transporter runs around a rounded rectangle. Parameterising curves
// by arc length keeps the load moving at the same speed through the bend.
const r = 12,
  arc = (tau * r) / 4;
const outbound = 90 + arc + 59;
const returning = 32 + arc * 3 + 172 + 91 + 4;
const circuit = 78 + outbound + returning;
export function transport(t) {
  const depart = ramp(43, 75, t, 0.19);
  const d = depart * outbound;
  let x = 0,
    z = landZ,
    yaw = 0;
  if (t < 43) x = mix(-78, 0, ramp(0, 21, t));
  else if (t < 79) {
    if (d <= 90) x = d;
    else if (d < 90 + arc) {
      yaw = (d - 90) / r;
      x = 90 + r * Math.sin(yaw);
      z = -34 + r * Math.cos(yaw);
    } else {
      x = truckX;
      z = -34 - (d - 90 - arc);
      yaw = tau / 4;
    }
  } else {
    const f = returning * ramp(79, length, t, 0.16);
    if (f < 32) {
      x = truckX;
      z = yardZ - f;
      yaw = tau / 4;
    } else if (f < 32 + arc) {
      yaw = tau / 4 + (f - 32) / r;
      x = 90 + r * Math.sin(yaw);
      z = -125 + r * Math.cos(yaw);
    } else if (f < 32 + arc + 172) {
      yaw = tau / 2;
      x = 90 - (f - 32 - arc);
      z = -137;
    } else if (f < 32 + 2 * arc + 172) {
      yaw = tau / 2 + (f - 32 - arc - 172) / r;
      x = -82 + r * Math.sin(yaw);
      z = -125 + r * Math.cos(yaw);
    } else if (f < 32 + 2 * arc + 172 + 91) {
      yaw = 0.75 * tau;
      x = -94;
      z = -125 + (f - 32 - 2 * arc - 172);
    } else if (f < 32 + 3 * arc + 172 + 91) {
      yaw = 0.75 * tau + (f - 32 - 2 * arc - 172 - 91) / r;
      x = -82 + r * Math.sin(yaw);
      z = -34 + r * Math.cos(yaw);
    } else {
      x = -82 + 4 * clamp((f - (32 + 3 * arc + 172 + 91)) / 4);
    }
  }
  return { x, z, yaw };
}
// Use distance rather than frame deltas so seeks, pauses and repeated laps
// reproduce hub rotation. A bend adds arc length at the outer tyres.
export function wheelAngle(t, side) {
  const q = mod(t, length),
    lap = Math.floor(t / length);
  const yaw = transport(q).yaw;
  const turn = lap * tau + (q > 79 && yaw === 0 ? tau : yaw);
  const path =
    lap * circuit +
    78 * ramp(0, 21, q) +
    outbound * ramp(43, 75, q, 0.19) +
    returning * ramp(79, length, q, 0.16);
  return -(path + side * 1.44 * turn) / 0.63;
}
export function crane(t) {
  const z = keys(t, [
    [0, pickZ],
    [13, pickZ],
    [27, landZ],
    [52, landZ],
    [72, pickZ],
    [116, pickZ],
  ]);
  const y = keys(t, [
    [0, base + level + 3],
    [4, base + level],
    [5, base + level],
    [14, 38],
    [26, 38],
    [39, trailer + level],
    [41, trailer + level],
    [51, 38],
    [81, 38],
    [116, base + level + 3],
  ]);
  return { z, y };
}
export function cycle(t) {
  const t0 = mod(t, length),
    p = phases.findLastIndex(([a]) => t0 >= a);
  const { z, y } = crane(t0),
    agv = transport(t0);
  const rx = keys(t0, [
    [0, truckX],
    [88, truckX],
    [100, bayX],
    [110, bayX],
    [116, truckX],
  ]);
  const ry = keys(t0, [
    [0, 25],
    [68, 25],
    [75, trailer + level],
    [77, trailer + level],
    [87, 25],
    [100, 25],
    [106, slot + level],
    [108, slot + level],
    [110, 25],
    [116, 25],
  ]);
  let cargo;
  if (t0 < 41) cargo = { x: 0, y: t0 < 5 ? base : y - level, z, yaw: 0 };
  else if (t0 < 77) cargo = { ...agv, y: trailer };
  else cargo = { x: t0 < 108 ? rx : bayX, y: t0 < 108 ? ry - level : slot, z: yardZ, yaw: tau / 4 };
  const past = transport(Math.max(0, t0 - 0.05)),
    future = transport(Math.min(t0 + 0.05, length));
  const speed = Math.hypot(future.x - past.x, future.z - past.z) * 10;
  return { t: t0, p, z, y, rx, ry, cargo, agv, speed };
}
// Thirty-two blocks, ten rows per block, six or ten bays per row, six tiers.
export function stacks() {
  const rng = seed(1206),
    area = [];
  for (let tier = 0; tier < 2; tier++)
    for (let block = 0; block < 16; block++) {
      const left = -348 + block * 43,
        rows = [];
      const load = 0.42 + 0.5 * rng();
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < (tier ? 10 : 6); j++) {
          const x = left + i * 2.8;
          if ((Math.abs(x - truckX) < 5 || Math.abs(x + 94) < 5) && tier === 0) continue;
          const z = -54 - 13 * j - 112 * tier;
          let h = Math.min(6, Math.floor(load * 6 + (rng() - 0.48) * 3 + 0.5));
          if (tier === 0 && Math.abs(x - 82) < 1.41 && z === yardZ) h = 3;
          rows.push([x, z, h]);
        }
      area.push({ rows, filled: rows.reduce((a, r) => a + r[2], 0), slots: rows.length * 6 });
    }
  return area;
}
export const blocks = stacks();
export const slots = blocks.reduce((a, b) => a + b.slots, 0);
export const filled = blocks.reduce((a, b) => a + b.filled, 0);

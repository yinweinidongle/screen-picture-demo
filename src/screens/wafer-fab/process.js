/* SPDX-License-Identifier: MIT */
import { seed, mod, ramp, clamp, mix, tau } from '../../shared/voyage/math.js';
export const radius = 1.5,
  pitch = 0.132,
  count = 23,
  half = 11;
export const stations = [
  [-3.54, -2.52],
  [2.81, -3.21],
  [3.15, 2.98],
  [-3.43, 2.84],
];
export const steps = [
  [0, '取片对中', 'LOAD'],
  [3, '送入曝光台', 'TRANSFER'],
  [10, '步进曝光', 'EXPOSE'],
  [22, '转运检测', 'TRANSFER'],
  [29, '光学检测', 'INSPECT'],
  [41, '送回片匣', 'TRANSFER'],
  [48, '归片', 'UNLOAD'],
];
export const cycle = 54;
export const visits = [1.5, 6.53, 16.7, 25.6, 34.8, 44.53, 50];
const rng = seed(202612);
export const dies = [];
for (let j = -half; j <= half; j++)
  for (let i = -half; i <= half; i++) {
    if (Math.hypot(Math.abs(i) + 0.48, Math.abs(j) + 0.48) * pitch > radius - 0.027) continue;
    const radial = Math.hypot(i, j) / half;
    const status = rng() < 0.012 + 0.081 * radial ** 4 ? 2 : rng() < 0.027 ? 1 : 0;
    dies.push({
      i,
      j,
      key: (j + half) * count + i + half,
      status,
      signal: status === 2 ? 31 + rng() * 20 : status ? 70 + rng() * 12 : 91.3 + rng() * 8.52,
    });
  }
export function resolve(x, z) {
  return dies.findIndex(({ i, j }) => Math.round(x / pitch) === i && Math.round(z / pitch) === j);
}
export const chosen = resolve(0, 0);
export const good = dies.filter((d) => d.status === 0).length;
export const flagged = dies.map((d, i) => (d.status === 2 ? i : -1)).filter((i) => i >= 0);
export const linkLength = 1.975;
export function sample(s) {
  const q = mod(s.t + s.offset, cycle),
    step = steps.findLastIndex(([a]) => a <= q);
  const stage = step >> 1;
  const stageTime = steps[step][0];
  const moving = (step & 1) !== 0;
  const phase = moving ? ramp(stageTime + 1.23, stageTime + 5.82, q) : 0;
  const hand = (station) => Math.atan2(station[1], station[0]);
  const a = stations[stage],
    b = stations[(stage + 1) % 4];
  const yaw = hand(a) + mod(hand(b) - hand(a), tau) * phase;
  const r = mix(Math.hypot(...a), Math.hypot(...b), phase) - 0.75 * Math.sin(phase * Math.PI);
  const x = Math.cos(yaw) * r,
    z = Math.sin(yaw) * r;
  const height = moving
    ? 0.94 * ramp(stageTime, stageTime + 1.24, q) * (1 - ramp(stageTime + 5.82, stageTime + 7, q))
    : 0;
  const elbow = Math.acos(clamp((r - 1.49) / (linkLength * 2), -1, 1));
  const shoulder = yaw - elbow;
  const wrist = yaw + elbow;
  const lift = 2.31 + height;
  const shutter = step === 2 ? ramp(10, 11.37, q) * (1 - ramp(20.64, 22, q)) : 0;
  const expose = ramp(11.5, 20.54, q, 0.055);
  const scan = ramp(29.45, 40.65, q, 0.08);
  const frac = step === 2 ? expose : step === 4 ? scan : phase;
  return {
    q,
    step,
    stage,
    x,
    z,
    lift,
    yaw,
    elbow,
    shoulder,
    wrist,
    shutter,
    expose,
    scan,
    frac,
    moving,
    label: steps[step][1],
    selected: dies[s.selected],
  };
}

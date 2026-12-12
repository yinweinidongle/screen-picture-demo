/* SPDX-License-Identifier: MIT */
import { clamp, pad, tau } from '../../shared/voyage/math.js';
export const modules = 32,
  gpus = 80,
  halls = 4;
export const name = (i) => 'ABCD'[Math.floor(i / 8)] + pad((i % 8) + 1);
export const position = (i) => [((i % 8) - 3.5) * 1.82, 0, (Math.floor(i / 8) - 1.5) * 4.55];
export const profiles = [
  { label: '训练', load: 86, flow: 172 },
  { label: '推理', load: 58, flow: 124 },
  { label: '待机', load: 14, flow: 68 },
];
// Local demonstration assumptions. A rack has ten eight-accelerator trays.
// Water density is approximated as 1 kg/L, specific heat as 4.186 kJ/(kg K).
export function compute({ load, flow, feed, t, rack }) {
  const supply = feed + 0.25 * Math.sin(t * 0.034);
  const row = Array.from({ length: modules }, (_, i) => {
    const u = clamp(
      load * (1 + 0.058 * Math.sin(t * 0.53) + 0.045 * Math.sin(t * 0.242)) +
        5.6 * Math.sin(t * 0.124 + i * 7.4) +
        4.5 * Math.cos(t * 0.42 + i * 0.73),
      0,
      100,
    );
    const kW = 4.1 + gpus * (0.082 + (0.52 * u) / 100);
    const localFlow = (flow / modules) * (1 + 0.038 * Math.sin((i * tau) / 32));
    const returnTemp = supply + (0.91 * kW) / ((4.186 * localFlow) / 3.6);
    const junction =
      returnTemp + 8 + (u / 100) * 31.2 * (148 / flow) ** 0.31 + 2 * Math.sin(i * 3.88);
    return { kW, u, returnTemp, junction, localFlow };
  });
  const sum = (k) => row.reduce((a, b) => a + b[k], 0);
  const total = sum('kW'),
    used = sum('u') / modules;
  const ret = supply + (0.91 * total) / ((4.186 * flow) / 3.6);
  const pump = 11.5 + 42 * (flow / 198) ** 3;
  const overhead = pump + 41 + total * 0.08;
  const pue = (total + overhead) / total;
  return {
    row,
    used,
    total,
    facility: (total + overhead) * halls,
    supply,
    ret,
    pump,
    pue,
    hot: Math.max(...row.map((v) => v.junction)),
    active: row[rack],
    bandwidth: ((57.1 * used) / 100) * (0.969 + 0.024 * Math.sin(t * 0.64)),
    flops: (modules * gpus * halls * 0.78 * used) / 100,
    split: [total, pump, overhead - pump],
  };
}

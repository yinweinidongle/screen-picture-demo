/* SPDX-License-Identifier: MIT */
import { tau, clamp } from '../../shared/voyage/math.js';
export const swatches = [
  ['蔷薇缎', 0xc05e65, 0xffd6c6],
  ['孔雀青', 0x116568, 0xa1fffc],
  ['绀蓝绸', 0x253565, 0x98bffa],
  ['月白绢', 0xe5dbc4, 0xffffee],
];
export const loom = ['平纹', '斜纹', '缎纹'];
export const pins = ['两端', '整边', '中点'];
export const sample = (s) => ({
  fabric: swatches[s.fabric],
  t: s.t,
  weight: 64 + s.weight * 2.6,
  wind: s.wind * 0.1,
});
export function over(a, b, style) {
  return style === 0 ? (a + b) % 2 === 0 : style === 1 ? (a + b) % 4 < 2 : (a + 2 * b) % 5 !== 0;
}
// Positions are interleaved xyz coordinates in metres. Fixed substeps and a
// limited displacement keep the cloth responsive after tab changes or pauses.
export class Cloth {
  constructor(cols = 52, rows = 42) {
    this.cols = cols;
    this.rows = rows;
    this.total = (cols + 1) * (rows + 1);
    this.pos = new Float32Array(3 * this.total);
    this.old = new Float32Array(3 * this.total);
    this.fixed = new Uint8Array(this.total);
    this.stress = new Float32Array(this.total);
    this.grab = -1;
    this.target = [0, 0, 0];
    const w = cols + 1,
      dx = 5.4 / cols,
      dy = 4.2 / rows,
      links = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i;
        if (i < cols) links.push(k, k + 1, dx, 1);
        if (j < rows) links.push(k, k + w, dy, 1);
        if (j && i) links.push(k, k - w - 1, Math.hypot(dx, dy), 0.56);
        if (j && i < cols) links.push(k, k - w + 1, Math.hypot(dx, dy), 0.56);
        if (i < cols - 1) links.push(k, k + 2, 2 * dx, 0.17);
        if (j < rows - 1) links.push(k, k + 2 * w, 2 * dy, 0.17);
      }
    this.links = Float32Array.from(links);
    this.reset(0);
  }
  reset(mode) {
    this.grab = -1;
    this.accumulator = 0;
    this.fixed.fill(0);
    for (let k = 0; k < this.total; k++) {
      const i = k % (this.cols + 1),
        j = Math.floor(k / (this.cols + 1)),
        u = i / this.cols,
        v = j / this.rows;
      const fixed =
        mode === 0
          ? i === 0 || i === this.cols
          : mode === 1
            ? true
            : Math.abs(i - this.cols * 0.5) <= 1;
      this.fixed[k] = +(j === 0 && fixed);
      const sag =
        mode === 0 ? 0.51 * (1 - (2 * u - 1) ** 2) : mode === 2 ? Math.abs(2 * u - 1) * 0.96 : 0;
      const phase = u * tau * 3 + v * 1.57;
      this.pos[3 * k] =
        (u - 0.5) * (4.12 + 0.13 * Math.sin(3 * v)) + 0.27 * Math.sin(4 * v) + 0.17 * v;
      this.pos[3 * k + 1] =
        2.38 - 4.08 * v - sag * (1 - v * 0.48) - 0.064 * Math.cos(phase + v * 4) * v;
      this.pos[3 * k + 2] =
        0.239 * Math.sin(phase) +
        0.39 * Math.sin(u * 3.14 + v * 3.72) * v +
        0.118 * Math.sin(7 * u + v * 8.5);
    }
    this.old.set(this.pos);
  }
  advance(dt, time, s, force = false) {
    this.accumulator += Math.min(dt, 0.083);
    const h = 1 / 90;
    let steps = Math.min(6, Math.floor(this.accumulator / h));
    if (force && !steps) steps = 1;
    this.accumulator = clamp(this.accumulator - steps * h, 0, h);
    for (let k = 0; k < steps; k++) this.tick(time - (steps - k - 1) * h, h, s);
    return steps;
  }
  tick(time, h, s) {
    const p = this.pos,
      o = this.old,
      locks = this.fixed,
      net = this.links;
    const breeze = (s.wind * 0.01) / (0.57 + 0.0096 * s.weight),
      jitter = Math.sin(time * 2.07);
    const damping = 0.996 - 0.00023 * s.weight;
    const kick = Math.exp(-Math.max(0, time - s.kick) * 3.3);
    for (let k = 0; k < this.total; k++) {
      const a = 3 * k;
      if (locks[k] || k === this.grab) {
        if (k === this.grab)
          for (let n = 0; n < 3; n++) p[a + n] += (this.target[n] - p[a + n]) * 0.48;
        o.set(p.subarray(a, a + 3), a);
        continue;
      }
      const x = p[a],
        y = p[a + 1],
        z = p[a + 2];
      const wave = Math.sin(2.34 * time + 1.96 * y + 0.61 * x + 1.76 * z);
      const air = 0.51 + 0.19 * jitter + 0.33 * wave + 0.21 * Math.sin(time * 3.62 + x * 1.98 - y);
      p[a] += clamp((x - o[a]) * damping, -0.142, 0.142) + breeze * (3 * air + wave * 3.4) * h * h;
      p[a + 1] +=
        clamp((y - o[a + 1]) * damping, -0.142, 0.142) +
        (-9.81 + 1.9 * wave * breeze + kick * 21) * h * h;
      p[a + 2] +=
        clamp((z - o[a + 2]) * damping, -0.142, 0.142) +
        (breeze * (12 * air + 6.66 * wave) + kick * (19 + 9 * x)) * h * h;
      o[a] = x;
      o[a + 1] = y;
      o[a + 2] = z;
    }
    this.stress.fill(0);
    for (let iter = 0; iter < 5; iter++) {
      const down = iter % 2 === 0;
      for (let j = 0; j < net.length; j += 4) {
        const i = down ? j : net.length - j - 4;
        const u = net[i],
          v = net[i + 1],
          a = u * 3,
          b = v * 3;
        const wa = locks[u] || this.grab === u ? 0 : 1,
          wb = locks[v] || this.grab === v ? 0 : 1;
        if (!(wa + wb)) continue;
        const dx = p[b] - p[a],
          dy = p[b + 1] - p[a + 1],
          dz = p[b + 2] - p[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz + 1e-10),
          rest = net[i + 2];
        const ratio = net[i + 3];
        const k = ((1 - rest / d) * ratio) / (wa + wb);
        if (wa) {
          p[a] += dx * k;
          p[a + 1] += dy * k;
          p[a + 2] += dz * k;
        }
        if (wb) {
          p[b] -= dx * k;
          p[b + 1] -= dy * k;
          p[b + 2] -= dz * k;
        }
      }
    }
    let total = 0,
      n = 0;
    for (let i = 0; i < this.total; i++) {
      const a = i * 3,
        w = this.cols + 1;
      let sum = 0,
        edges = 0;
      for (const j of [i + 1, i + w]) {
        if (j >= this.total || (j === i + 1 && j % w === 0)) continue;
        const b = j * 3,
          x = p[a] - p[b],
          y = p[a + 1] - p[b + 1],
          z = p[a + 2] - p[b + 2];
        const rest = j === i + 1 ? 5.4 / this.cols : 4.2 / this.rows;
        sum += Math.max(0, Math.sqrt(x * x + y * y + z * z) / rest - 1);
        edges++;
      }
      this.stress[i] = sum / Math.max(1, edges);
      total += sum;
      n += edges;
      if (p[i * 3 + 1] < -2.46) p[i * 3 + 1] = -2.46;
    }
    this.mean = total / n;
  }
}

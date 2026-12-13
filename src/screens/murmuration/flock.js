import { seed, clamp } from '../../shared/voyage/math.js';
// A linked grid limits the search to 27 cells. Integrate from the previous
// velocity field so the order of the birds cannot bias the steering.
export function flock() {
  const count = 2400,
    p = new Float32Array(count * 3),
    v = p.slice(),
    next = v.slice(),
    rand = seed(91);
  const cells = new Int32Array(64 * 32 * 32),
    links = new Int32Array(p.length),
    bins = new Float32Array(36);
  for (let i = 0; i < p.length; i += 3) {
    const x = (rand() - 0.5) * 12;
    p[i] = x;
    p[i + 1] = 2 + 0.95 * Math.sin(x * 0.78) + (rand() + rand() - 1) * 2;
    p[i + 2] = (rand() - 0.5) * 3;
    v[i] = 0.76;
    v[i + 1] = rand() - 0.5;
    v[i + 2] = rand() - 0.5;
  }
  const index = (i) =>
    clamp(Math.floor(p[i] * 2) + 32, 1, 62) +
    64 * clamp(Math.floor(p[i + 1] * 2) + 12, 1, 30) +
    2048 * clamp(Math.floor(p[i + 2] * 2) + 16, 1, 30);
  function step(s, dt) {
    const near = [];
    cells.fill(-1);
    bins.fill(0);
    for (let i = 0; i < p.length; i += 3) {
      const h = index(i);
      links[i] = cells[h];
      cells[h] = i;
      bins[clamp(Math.floor(18 + p[i] * 2), 0, 35)] += 0.006;
    }
    for (let i = 0; i < p.length; i += 3) {
      const cell = index(i),
        x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      let fx = 0,
        fy = 0,
        fz = 0,
        k = 0;
      for (let a = -2048; a <= 2048; a += 2048)
        for (let b = -64; b <= 64; b += 64)
          for (let c = -1; c <= 1; c++) {
            for (let j = cells[cell + a + b + c]; j !== -1; j = links[j]) {
              if (i === j) continue;
              const dx = p[j] - x,
                dy = p[j + 1] - y,
                dz = p[j + 2] - z,
                d = dx * dx + dy * dy + dz * dz;
              if (d > 0.25) continue;
              k++;
              if (!i) near.push(j);
              const str = s.close * 0.17 - (s.apart * 0.012) / Math.max(0.004, d),
                w = s.align * 0.055;
              fx += dx * str + w * (v[j] - v[i]);
              fy += dy * str + w * (v[j + 1] - v[i + 1]);
              fz += dz * str + w * (v[j + 2] - v[i + 2]);
            }
          }
      const t = s.t;
      const h = dt / Math.max(1, k);
      next[i] =
        v[i] +
        h * fx +
        dt *
          (0.97 * Math.cos(t * 0.72 + z * 0.31) -
            0.36 * v[i] -
            0.33 * Math.max(0, Math.abs(x) - 4) * Math.sign(x));
      next[i + 1] =
        v[i + 1] +
        h * fy +
        dt * (1.96 + 0.94 * Math.sin(x * 0.79 + t * 1.19) - y - 0.64 * v[i + 1]);
      next[i + 2] =
        v[i + 2] + h * fz + dt * (1.35 * Math.cos(x * 0.75 - t) - z * 0.76 - v[i + 2] * 0.36);
    }
    for (let j = 0; j < p.length; j++) {
      v[j] = clamp(next[j], -3.2, 3.2);
      p[j] += v[j] * dt;
    }
    return near;
  }
  return { step, p, v, count, bins };
}

import { mod, smooth, mix } from '../../shared/voyage/math.js';
export const program = ['蓝鲸出水', '蝶翼绽放', '星环漫游', '无限交织'];
export function show(s) {
  const t = mod(s.t + s.offset, 40);
  return { i: Math.floor(t / 10), t, k: smooth(5, 10, t % 10), clock: s.t };
}
export function point(dest, m, i) {
  const p = [0, 1, 2].map((j) => mix(dest[m.i][i * 3 + j], dest[(m.i + 1) % 4][i * 3 + j], m.k));
  p[1] += 0.17 * Math.sin(m.clock * 1.3 + p[0]) + 0.08 * p[0];
  return p;
}

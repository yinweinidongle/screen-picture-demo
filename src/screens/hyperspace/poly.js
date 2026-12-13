import { tau, deg, mix } from '../../shared/voyage/math.js';
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
function geometry(type) {
  const faces = [],
    points = [];
  if (!type) {
    for (let i = 0; i < 16; i++) {
      points.push(seq(4, (j) => (i & (1 << j) ? 1 : -1)));
      for (let a = 1; a <= 8; a *= 2)
        for (let b = a * 2; b <= 8; b *= 2)
          if (!(i & (a | b))) faces.push([i, i + a, i + a + b, i + b]);
    }
  } else if (type === 1) {
    for (let i = 0; i < 8; i++) {
      points.push(seq(4, (j) => (i >> 1 === j ? (i % 2 ? 1.7 : -1.7) : 0)));
      for (let j = i + 1; j < 8; j++)
        for (let k = j + 1; k < 8; k++)
          if (i >> 1 !== j >> 1 && j >> 1 !== k >> 1) faces.push([i, j, k]);
    }
  } else {
    const at = (i, j) => (i % 36) * 22 + (j % 22);
    for (let i = 0; i < 36; i++)
      for (let j = 0; j < 22; j++) {
        const a = (tau * i) / 36,
          b = (tau * j) / 22;
        points.push([Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]);
        faces.push([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
      }
  }
  const uniq = new Map();
  for (const f of faces)
    f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      uniq.set(Math.min(a, b) * 1024 + Math.max(a, b), [a, b]);
    });
  return { points, faces, edges: [...uniq.values()] };
}
const models = [0, 1, 2].map(geometry);
export const project = (a, ortho = false) =>
  a.slice(0, 3).map((x) => x * 1.47 * (ortho ? 1 : 3.9 / (3.9 - a[3])));
export function frame(s) {
  const model = models[s.form],
    a = deg(s.turn),
    b = deg(s.beta) + (s.view === 4 ? a * 0.78 : 0);
  const points = model.points.map(([x, y, z, w]) => {
    const k = w * Math.cos(a) - x * Math.sin(a);
    return [
      x * Math.cos(a) + w * Math.sin(a),
      y * Math.cos(b) + k * Math.sin(b),
      z,
      k * Math.cos(b) - y * Math.sin(b),
    ];
  });
  const map = (p) => project(p, s.view === 1);
  const cross = [];
  for (const f of model.faces) {
    const hits = [];
    for (let i = 0; i < f.length; i++) {
      const u = points[f[i]],
        v = points[f[(i + 1) % f.length]];
      if (u[3] < s.cut === v[3] < s.cut) continue;
      const k = (s.cut - u[3]) / (v[3] - u[3]);
      hits.push(map(u.map((x, j) => mix(x, v[j], k))));
    }
    if (hits.length === 2) cross.push(hits);
  }
  return { ...model, points, p: points.map(map), cross };
}

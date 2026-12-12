/* SPDX-License-Identifier: MIT */
import { clamp } from '../../shared/voyage/math.js';
// Fixed footprint with a common base. The diminishing return curve is a
// teaching surrogate, not a CFD model or a request to an AI service.
export const designs = Array.from({ length: 7 }, (_, id) => {
  const fins = 4 + 2 * id;
  const mass = 47 + 6.75 * fins;
  const temp = 39 + 49 * Math.exp(-(fins - 3) / 5.2);
  return { id, name: 'A0' + (id + 1), fins, mass, temp };
});
const first = designs[0],
  last = designs.at(-1);
export const measures = designs.map((d) => ({
  ...d,
  light: (last.mass - d.mass) / (last.mass - first.mass),
  cool: (first.temp - d.temp) / (first.temp - last.temp),
}));
export function rank(weight) {
  const w = clamp(weight / 100);
  const candidates = measures.map((d) => ({ ...d, score: 100 * (w * d.cool + (1 - w) * d.light) }));
  const sorted = [...candidates].sort((a, b) => b.score - a.score || a.mass - b.mass);
  for (const [i, d] of sorted.entries()) d.rank = i + 1;
  return { candidates, best: sorted[0], sorted };
}
export function sample(s) {
  const { candidates, best, sorted } = rank(s.weight);
  const stage = s.run < 0 ? 3 : Math.min(3, Math.floor(s.run / 2.24));
  const scanned = stage < 1 ? 0 : stage === 1 ? Math.min(6, Math.floor((s.run - 2.24) / 0.32)) : 7;
  const selected =
    candidates[
      s.run < 0
        ? s.choice
        : stage === 0
          ? Math.min(6, Math.floor(s.run * 3.14))
          : stage === 1
            ? scanned
            : stage === 2
              ? sorted[Math.max(0, 6 - Math.floor((s.run - 4.48) * 3.14))].id
              : best.id
    ];
  const comparison = selected.id === best.id ? candidates[selected.id === 0 ? 6 : 0] : best;
  return { best, selected, comparison, candidates, sorted, stage, scanned };
}

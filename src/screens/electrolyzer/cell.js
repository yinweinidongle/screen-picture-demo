/* SPDX-License-Identifier: MIT */
export const parts = [
  ['阳极端板', 0.42, '约束叠层与密封件'],
  ['阳极流场', 0.25, '水分配到反应界面'],
  ['多孔传输层', 0.115, '分散水流并排出氧气'],
  ['阳极催化层', 0.059, '水分解为氧、质子和电子'],
  ['质子交换膜', 0.07, '质子通过，隔开两侧气体'],
  ['阴极催化层', 0.059, '质子与电子结合生成氢气'],
  ['阴极传输层', 0.115, '氢气从多孔层排出'],
  ['阴极流场', 0.25, '汇集并导出氢气'],
  ['阴极端板', 0.42, '支撑和压紧单元'],
];
const total = parts.reduce((a, p) => a + p[1], 0);
export const pitch = (i, spread) =>
  parts.slice(0, i).reduce((x, p) => x + p[1], 0) +
  parts[i][1] / 2 -
  total / 2 +
  (i - 4) * spread * 0.0118;
export function sample(s) {
  // Idealized normalized particle counts. No plant sizing or operating recipes.
  return {
    separation: s.spread,
    flow: s.drive * 0.01,
    part: parts[s.layer],
    hydrogen: s.drive * 2,
    oxygen: s.drive,
    spots: parts.map((p, i) => pitch(i, s.spread)),
  };
}

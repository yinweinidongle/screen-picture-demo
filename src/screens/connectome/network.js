/* SPDX-License-Identifier: MIT */
// An illustrative undirected neighbourhood graph. A hop means one drawn
// connection, not a measured propagation time or a synaptic direction.
export const zones = [
  ['左视叶', 'OL-L', [-4.15, 0.08, 0.12], 0x70bffd],
  ['左外侧角', 'LH-L', [-2.26, 0.73, 0.13], 0xb79afa],
  ['左蘑菇体', 'MB-L', [-1.16, 1.29, 0.56], 0xffadc6],
  ['中央复合体', 'CX', [0, 0.24, 0.85], 0xffcc8f],
  ['右蘑菇体', 'MB-R', [1.16, 1.29, 0.56], 0xffadc6],
  ['右外侧角', 'LH-R', [2.26, 0.73, 0.13], 0xb79afa],
  ['右视叶', 'OL-R', [4.15, 0.08, 0.12], 0x70bffd],
  ['左触角叶', 'AL-L', [-1.36, -1.14, 0.88], 0x76dbba],
  ['咽下区', 'SEZ', [0, -1.26, 0.39], 0x78c7eb],
  ['右触角叶', 'AL-R', [1.36, -1.14, 0.88], 0x76dbba],
  ['背侧区', 'DOR', [0, 1.93, -0.12], 0xd590de],
  ['后侧区', 'POS', [0, 0.39, -1.13], 0xa29eff],
];
export const links = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [1, 7],
  [7, 2],
  [7, 8],
  [8, 9],
  [4, 9],
  [9, 5],
  [2, 10],
  [10, 4],
  [1, 11],
  [11, 5],
  [11, 3],
  [3, 8],
  [8, 11],
  [7, 3],
  [3, 9],
];
export const choices = [0, 7, 3, 4, 9, 6];
export function paths(start) {
  const tiers = zones.map(() => Infinity),
    order = [start];
  tiers[start] = 0;
  for (const i of order) {
    for (const [a, b] of links) {
      const j = i === a ? b : i === b ? a : -1;
      if (j >= 0 && tiers[j] === Infinity) {
        tiers[j] = tiers[i] + 1;
        order.push(j);
      }
    }
  }
  return {
    tiers,
    order,
    edges: links.map(([a, b]) => [Math.max(tiers[a], tiers[b]), tiers[b] < tiers[a] ? -1 : 1]),
  };
}
const sets = zones.map((_, i) => paths(i));
export function sample(s) {
  const net = sets[s.focus],
    count = net.order.filter((i) => net.tiers[i] <= s.steps).length;
  return {
    ...net,
    count,
    active: net.edges.filter(([h]) => h <= s.steps).length,
    zone: zones[s.focus],
  };
}

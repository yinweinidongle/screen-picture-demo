/* SPDX-License-Identifier: MIT */
export const cuts = [
  ['塔顶气体', 'GAS', 13.28, '#72eafd'],
  ['汽油馏分', 'NAPHTHA', 11.38, '#90f1b4'],
  ['煤油馏分', 'KEROSENE', 9.46, '#ddf298'],
  ['柴油馏分', 'GAS OIL', 7.55, '#ffc962'],
  ['重质馏分', 'HEAVY OIL', 5.63, '#ff8f43'],
  ['塔底残余', 'RESIDUE', 3.71, '#ff5941'],
];
export const feed = ['轻质', '中质', '重质'];
export const shares = [
  [7, 29, 17, 23, 14, 10],
  [4, 19, 14, 24, 18, 21],
  [3, 12, 8, 21, 19, 37],
];
export function sample(s) {
  const split = shares[s.feed],
    item = cuts[s.cut];
  return {
    item,
    split,
    value: split[s.cut],
    height: item[2],
    heat: 1 - s.cut / 5,
    weight: split[s.cut] / 100,
    flow: s.ratePct * 0.01,
  };
}

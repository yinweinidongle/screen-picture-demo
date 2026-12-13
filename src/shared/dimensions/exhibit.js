/* SPDX-License-Identifier: MIT */
import { atlas, command, num, scopeBox, seq, icon, graph, clamp } from '../frontier/station.js';
export * from '../frontier/station.js';
export const section = (name, sub, content, cls = '') =>
  `<section class="unit ${cls}"><h2>${name}<small>${sub}</small></h2>${content}</section>`;
export const value = (name, k, unit = '') =>
  `<div class="measure"><label>${name}</label>${num(k, unit)}</div>`;
export const group = (key, values, cls = '') =>
  `<div class="options ${cls}">${values.map((v, i) => command(key + ':' + i, v)).join('')}</div>`;
export const big = (name, k, unit = '') =>
  `<div class="bigstat"><label>${name}</label>${num(k, unit)}</div>`;
export const chart = (name, cls = '') => scopeBox('plot', name, cls);
export function curve(u, fn, t, ink, second) {
  graph(u, 'plot', ({ stroke, dot, fade, bar }) => {
    for (let i = 0; i < 5; i++) bar(0, 0.08 + i * 0.21, 1, 0.009, '#96aabc42');
    const path = (f) => seq(141, (i) => [i / 140, 0.92 - 0.84 * clamp(f(i / 140))]);
    const p = path(fn);
    stroke([[0, 0.98], ...p, [1, 0.98]], null, 0, fade([ink + '60', ink + '00']));
    if (second) stroke(path(second), '#b98a7a', 1.4);
    stroke(p, ink, 1.65);
    stroke(
      [
        [t, 0],
        [t, 1],
      ],
      ink,
      1,
    );
    dot(t, 0.92 - 0.84 * clamp(fn(t)), 3.7, ink, '#fff');
  });
}
export function exhibit(c) {
  const {
    id,
    title,
    name,
    icon: logo,
    views,
    initial,
    first = '控制',
    second = '分析',
    sample,
    create,
    update,
    act,
    input,
    init,
    visit,
    focus = [0, 0],
    groups = [],
    inputs = [],
    flags = [],
    ...rest
  } = c;
  atlas({
    ...rest,
    title,
    name,
    icon: logo,
    heading: c.heading || `<span>DIMENSIONS　/　${id}</span>`,
    views: views.map((v) => v.split(' ')),
    initial,
    leftName: first,
    rightName: second,
    create,
    sample: sample || ((s) => s),
    visit,
    groups,
    inputs,
    center: () => focus,
    init(u) {
      u.$('.emblem').href = 'home.html?filter=dimensions';
      u.$('.emblem').setAttribute('aria-label', '返回维度展厅');
      u.$('.emblem').title = '返回维度展厅';
      init?.(u);
    },
    input(s, k, v, u) {
      s[k] = v;
      s.tour = false;
      input?.(s, k, v, u);
    },
    act(s, k, v, u) {
      if (flags.includes(k)) s[k] = !s[k];
      act?.(s, k, +v, u);
    },
    update(s, m, u) {
      for (const k of flags) u.pressed(k, s[k]);
      update?.(s, m, u);
    },
  });
}

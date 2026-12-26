/* SPDX-License-Identifier: MIT */
import { atlas, css, pad, command, num, scopeBox, seq } from '../frontier/station.js';
export * from '../frontier/station.js';

// Single state and one rendering loop for instruments, touch panels and live preview.
export function room(options) {
  const {
    views,
    controls = [],
    selectors = [],
    switches = [],
    update,
    act,
    init,
    input,
    ...c
  } = options;
  atlas({
    ...c,
    views: views.map(([caption, art]) => [caption, art]),
    groups: selectors,
    inputs: controls,
    init(u) {
      const link = u.$('.emblem');
      link.href = 'home.html?filter=atelier';
      link.title = '返回万象展厅';
      link.setAttribute('aria-label', link.title);
      for (const [i, key] of u.root.querySelectorAll('nav .view').entries()) {
        key.dataset.order = pad(i + 1);
        if (views[i][2]) key.insertAdjacentHTML('beforeend', `<small>${views[i][2]}</small>`);
      }
      init?.(u);
    },
    act(s, k, v, u) {
      if (switches.includes(k)) s[k] = !s[k];
      if (k === 'aim') u.go(+v);
      act?.(s, k, +v, u);
    },
    input(s, k, v, u) {
      s.tour = false;
      input?.(s, k, v, u);
    },
    update(s, m, u) {
      for (const k of switches) u.pressed(k, s[k]);
      css(u, 'view', s.view);
      update(s, m, u);
      u.plotUpdates?.forEach((sync) => sync(s, m));
    },
  });
}
// Canvas plots share the same model as their draggable indicator.
export function plotKeys(
  u,
  id,
  { min = 0, max = 100, step = 1, current, change, describe = String },
) {
  const el = u.$('#' + id);
  el.tabIndex = 0;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-valuemin', min);
  el.setAttribute('aria-valuemax', max);
  let value = min;
  (u.plotUpdates ??= []).push((s, m) => {
    value = Math.max(min, Math.min(max, current(s, m)));
    const text = describe(value, m);
    if (el.getAttribute('aria-valuenow') !== String(value)) el.setAttribute('aria-valuenow', value);
    if (el.getAttribute('aria-valuetext') !== text) el.setAttribute('aria-valuetext', text);
  });
  u.listen(el, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const next = {
      ArrowRight: value + step,
      ArrowUp: value + step,
      ArrowLeft: value - step,
      ArrowDown: value - step,
      PageUp: value + 10 * step,
      PageDown: value - 10 * step,
      Home: min,
      End: max,
    }[e.key];
    if (typeof next !== 'number') return;
    e.preventDefault();
    e.stopPropagation();
    u.s.tour = false;
    change(u.s, Math.max(min, Math.min(max, next)));
    u.refresh();
  });
}
export const metric = (caption, id, unit = '', extra = '') =>
  `<div class="stat ${extra}"><label>${caption}</label>${num(id, unit)}</div>`;
export const choice = (key, items, style = '') =>
  `<div class="chooser ${style}">${items.map((txt, i) => command(key + ':' + i, txt)).join('')}</div>`;
export const toggler = (key, caption, art = '') => command(key, caption, art, 'toggle');
export const title = (txt, en = '') => `<h2>${txt}<small>${en}</small></h2>`;
export const panel = (content, cls = '') =>
  `<section class="instrument ${cls}">${content}</section>`;
export const dial = (id, label, center) =>
  `<div class="dialface">${scopeBox(id, label)}<div>${center}</div></div>`;
export const crest = (paths) =>
  `<svg class="badge" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
export const samples2 = (n, fn) => seq(n + 1, (i) => [i / n, fn(i / n)]);
export function ticksRadial(g, r, n, a, b, ink, weight = 1) {
  g.lineWidth = weight;
  g.strokeStyle = ink;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const k = a + ((b - a) * i) / n,
      x = Math.cos(k),
      y = Math.sin(k),
      q = i % 5 ? 0.96 : 0.895;
    g.moveTo(r * x, r * y);
    g.lineTo(r * q * x, r * q * y);
  }
  g.stroke();
}
export function ring(g, r, begin, end, line, ink) {
  g.strokeStyle = ink;
  g.beginPath();
  g.lineWidth = line;
  g.arc(0, 0, r, begin, end);
  g.stroke();
}

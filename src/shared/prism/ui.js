/* SPDX-License-Identifier: MIT */
import { boot } from '../voyage/stage.js';
import { button, num, rail } from '../voyage/widgets.js';
export * from '../voyage/widgets.js';
export const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const command = (key, label, art = '', cls = '') => button(key, art, label, label, cls);
export const svg = (box, art, cls = 'illustration') =>
  `<svg class="${cls}" aria-hidden="true" viewBox="${box}" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
export const field = (id, name, unit, min, max, step = 1, key = id) =>
  `<div class="field"><label for="${id}">${name}</label>${num(key, unit)}${rail(id, min, max, step, name)}</div>`;
export const stats = (items) =>
  `<dl class="facts">${items.map(([title, k, u]) => `<div><dt>${title}</dt><dd>${num(k, u)}</dd></div>`).join('')}</dl>`;
export const litPath = (d, length = 12, delay = 0, cls = '') =>
  `<g fill="none" stroke="currentColor" class="ray-path ${cls}"><path d="${d}" opacity=".27"/><path d="${d}" pathLength="100" stroke-dasharray="${length} ${100 - length}" class="streak" style="animation-delay:${delay}s"/><path d="${d}" pathLength="100" stroke-dasharray=".7 99.3" stroke-width="2.4" stroke-linecap="round" class="streak" style="animation-delay:${delay}s;stroke-dashoffset:${-length}"/></g>`;
export function bench(c) {
  const init = c.init;
  boot({
    ...c,
    reservedForControls: 'header, .float-tools .key, .transport, .focus-note, .compact-only',
    layout: (s, a, w, h) =>
      s.compact ? (c.portrait?.(s, a) ?? [0, 0]) : (c.center?.(s, a, w, h) ?? [0, 0]),
    init(ui) {
      const link = ui.$('.emblem');
      link.href = 'home.html?filter=prism';
      link.setAttribute('aria-label', '返回棱镜展厅');
      ui.root.querySelectorAll('nav .view').forEach((node, i) => {
        node.dataset.index = String(i + 1).padStart(2, '0');
        if (c.views[i][2]) node.insertAdjacentHTML('beforeend', `<small>${c.views[i][2]}</small>`);
      });
      init?.(ui);
    },
  });
}
// A single 2D buffer per scope, sized lazily when a drawer opens.
export function scope(ui, id, draw) {
  const canvas = ui.$('#' + id);
  if (!canvas?.clientWidth || !canvas.clientHeight) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    ratio = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const g = canvas.getContext('2d');
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.clearRect(0, 0, w, h);
  g.save();
  draw(g, w, h);
  g.restore();
}
export const scopeBox = (id, name, cls = '') =>
  `<canvas class="scope ${cls}" id="${id}" role="img" aria-label="${name}"></canvas>`;
export function strip(g, w, h, fn, color, alpha = 0, steps = 128) {
  g.strokeStyle = color;
  g.lineWidth = 1.4;
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i <= steps; i++) g.lineTo((i / steps) * w, h * (1 - fn(i / steps, i)));
  g.stroke();
  if (alpha) {
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    const fill = g.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, color);
    fill.addColorStop(1, color + '00');
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = fill;
    g.fill();
    g.restore();
  }
}
export function graticule(g, w, h, n = 8, m = 4, tone = '#9999a632') {
  g.beginPath();
  g.strokeStyle = tone;
  g.lineWidth = 0.75;
  for (let i = 0; i <= n; i++) {
    let x = Math.round((i * w) / n) + 0.5;
    g.moveTo(x, 0);
    g.lineTo(x, h);
  }
  for (let j = 0; j <= m; j++) {
    let y = Math.round((j * h) / m) + 0.5;
    g.moveTo(0, y);
    g.lineTo(w, y);
  }
  g.stroke();
}
export function seek(ui, v) {
  const drawer = ui.s.drawer;
  if (ui.s.view !== v) ui.go(v);
  ui.s.drawer = drawer;
}
export const rule = (title, right = '') =>
  `<div class="rule"><span>${title}</span><small>${right}</small></div>`;
export function listenPlot(ui, id, handle) {
  const el = ui.$('#' + id);
  let pointer;
  const handleAt = (e) => {
    const r = el.getBoundingClientRect();
    const norm = (n) => Math.max(0, Math.min(n, 1));
    handle(norm((e.clientX - r.left) / r.width), norm((e.clientY - r.top) / r.height), e);
    ui.refresh();
  };
  el.style.touchAction = 'none';
  el.style.cursor = 'crosshair';
  ui.listen(el, 'pointerdown', (e) => {
    if (e.target.closest('button') && e.target.closest('button') !== el) return;
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    handleAt(e);
  });
  ui.listen(el, 'pointermove', (e) => {
    if (e.pointerId === pointer) handleAt(e);
  });
  ui.listen(el, 'lostpointercapture', () => {
    pointer = null;
  });
}
export const compassIcon = 'M12 2l7 19-7-4-7 4Z M12 8v7';

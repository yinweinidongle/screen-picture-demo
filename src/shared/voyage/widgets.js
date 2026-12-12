/* SPDX-License-Identifier: MIT */
import { clamp, pad } from './math.js';
const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  play: 'M6 4v16l14-8Z',
  pause: 'M8 5v14M16 5v14',
  camera: 'M3 7h4l1.8-3h6.4L17 7h4v12H3Zm13 6a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
  tour: 'M20 10a8 8 0 1 0-9 10m4-1 6-3.5-6-3.5Zm-7-7 3 1 5-6-6 2Z',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
  hide: 'M3 7V3h4m10 0h4v4m0 10v4h-4M7 21H3v-4M1 12h22m-11-3v6',
  gauge: 'M3 17a10 10 0 1 1 18 0H3Zm9-3 5-6M6 12h1m10 0h1m-6-6v1',
  menu: 'M3 5h18M3 12h18M3 19h18',
  home: 'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  reset: 'M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7',
  down: 'm5 9 7 7 7-7',
  next: 'm9 5 7 7-7 7',
  layers: 'M2 8 12 3l10 5-10 5Zm0 4 10 5 10-5M2 16l10 5 10-5',
  box: 'M3 7 12 2l9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M8 4.5l9 5',
  ship: 'M3 14l9-4 9 4-2 5M5 19l-2-5m3-2V6h12v6M10 6V3h4v3m-2 4v6M2 21l4-1.4L12 21l6-1.4L22 21',
  crane: 'M6 21 8 7h4l2 14M4 21h12M2 7h20l-12-5-8 5Zm16 .5V14m0 0a2 2 0 1 1-2 2m-9-2h6',
  truck:
    'M3 17H2V6h13v11H8m7-9h4l3 4v5h-1m-6 0h1M8 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m13 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  grid: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  focus: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m13-3a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
  radar: 'M20 12a8 8 0 1 1-8-8m4 8a4 4 0 1 1-4-4m0 4 8-8M12 1v3m11 8h-3M12 20v3M1 12h3',
  signal: 'M4 20v-4M9 20v-8M14 20V8M19 20V4',
  power: 'M14 2 3 14h8l-1 8 11-13h-8Z',
  drop: 'M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12Zm-3 12q0 3 3 3',
  chip: 'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M5 9H2m3 6H2m20-6h-3m3 6h-3M9 22v-3m6 3v-3',
  rack: 'M3 3h18v8H3Zm0 10h18v8H3Zm4-6h.1M7 17h.1M14 7h3m-3 10h3',
  plane: 'M12 2q2 0 2 6l8 5v2l-8-2v5l3 2v2l-5-1-5 1v-2l3-2v-5l-8 2v-2l8-5q0-6 2-6Z',
  wind: 'M2 8h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M2 16h10a3 3 0 1 1-3 3',
  globe:
    'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM2 12h20M12 2a14 14 0 0 0 0 20 14 14 0 0 0 0-20Z',
  wave: 'M2 6q2 2 5 0t5 0 5 0 5 0M2 12q2 2 5 0t5 0 5 0 5 0M2 18q2 2 5 0t5 0 5 0 5 0',
  mountain: 'M2 20 10 4l5 9 3-5 5 12Zm5-10 3 2 3-2',
  chart: 'M3 20V4m0 16h18M6 14l5-5 4 3 6-8',
  route:
    'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 6h10a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h10',
  orbit: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM21 3C16-1-1 16 3 21S26 7 21 3Z',
  tower: 'M4 21h16M6 21V5l12-3v19M10 9h4m-4 4h4m-4 4h4',
  tools: 'M5 3v7m0 4v7M12 3v13m0 4v1M19 3v2m0 4v12M2 10h6v4H2Zm7 6h6v4H9Zm7-11h6v4h-6Z',
  cross: 'm5 5 14 14M5 19 19 5',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  info: 'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM12 11v6m0-10v.3',
};
export const icon = (type, size = 20) =>
  `<svg class="symbol" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${paths[type] || type}"/></svg>`;
export function button(key, art, title, caption = '', cls = '') {
  return `<button type="button" class="key ${cls}" data-act="${key}" aria-label="${title}" title="${title}">${art ? icon(art) : ''}${caption ? '<span>' + caption + '</span>' : ''}</button>`;
}
export const num = (key, unit = '', cls = '') =>
  `<span class="reading ${cls}"><b data-out="${key}"></b>${unit ? '<small>' + unit + '</small>' : ''}</span>`;
export const out = (key) => `<span data-out="${key}"></span>`;
export function panel(title, kicker, body, extra = '', cls = '') {
  return `<section class="module ${cls}"><h2><i></i>${title}<small>${kicker}</small>${extra}</h2>${body}</section>`;
}
export const metrics = (items, cls = '') =>
  `<div class="metrics ${cls}">${items.map(([label, key, u]) => `<div><label>${label}</label>${num(key, u)}</div>`).join('')}</div>`;
export const segments = (key, items) =>
  `<div class="segments">${items.map((item, i) => `<button data-act="${key}:${i}">${item}</button>`).join('')}</div>`;
export const rail = (id, low, high, step, label) =>
  `<input id="${id}" aria-label="${label}" type="range" min="${low}" max="${high}" step="${step}"/>`;
export function rows(items) {
  return `<div class="rows">${items.map(([label, key, u, action]) => `<${action ? 'button data-act="' + action + '"' : 'div'}><span>${label}</span>${num(key, u)}${action ? icon('next', 14) : ''}</${action ? 'button' : 'div'}>`).join('')}</div>`;
}
export function gauge(key, title, unit, cls = '') {
  return `<div class="dial ${cls}"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="50" stroke-dasharray="1.1 3.26" stroke-width="4"/><circle class="groove" cx="55" cy="55" r="43" pathLength="100" stroke-dasharray="82 18"/><circle data-arc="${key}" cx="55" cy="55" r="43" pathLength="100"/></svg><div>${num(key, unit)}<label>${title}</label></div></div>`;
}
export function trend(id, yAxis = '', cls = '') {
  return `<figure class="trend ${cls}" tabindex="0" id="${id}" aria-label="${yAxis}趋势"><svg viewBox="0 0 300 96" preserveAspectRatio="none" aria-hidden="true"></svg><figcaption></figcaption><output hidden></output></figure>`;
}
// Synchronise plots and tooltips using one series, with optional keyboard inspection.
export function plot(
  root,
  id,
  series,
  {
    unit = '',
    ticks = [],
    max,
    min = 0,
    bars = false,
    labels = [],
    color = 'var(--accent)',
    second = null,
    names = ['', ''],
    axis = false,
  } = {},
) {
  const el = root.querySelector('#' + id);
  const hi = max ?? Math.max(...series, ...(second ?? [])) * 1.12;
  const n = series.length;
  const start = axis ? 34 : 4;
  const width = 296 - start;
  const x = (i) => start + (width * (i + (bars ? 0.5 : 0))) / (bars ? n : Math.max(1, n - 1));
  const y = (v) => 87 - 79 * clamp((v - min) / Math.max(0.0001, hi - min));
  const path = (arr) => arr.map((v, i) => [x(i).toFixed(1), y(v).toFixed(1)].join(',')).join(' ');
  const grid = Array.from(
    { length: 4 },
    (_, i) =>
      `<path d="M${start} ${87 - 26.33 * i}H298" stroke="currentColor" opacity=".22" stroke-dasharray="3 3"/>${axis ? `<text x="27" y="${90 - 26.33 * i}" text-anchor="end" fill="currentColor" font-size="11">${Math.round(min + ((hi - min) * i) / 3)}</text>` : ''}`,
  ).join('');
  const line = (arr, tone) =>
    `<polyline points="${path(arr)}" fill="none" stroke="${tone}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x(n - 1)}" cy="${y(arr.at(-1))}" r="3" fill="${tone}"/>`;
  el.querySelector('svg').innerHTML =
    `<defs><linearGradient x1="0" y1="0" x2="0" y2="1" id="fade-${id}"><stop stop-color="${color}" stop-opacity="${bars ? 1 : 0.46}"/><stop offset="1" stop-color="${color}" stop-opacity="${bars ? 0.18 : 0.01}"/></linearGradient></defs>${grid}${bars ? series.map((v, i) => `<rect x="${x(i) - (width / n) * 0.32}" y="${y(v)}" width="${(width / n) * 0.64}" height="${87 - y(v)}" rx="1" fill="url(#fade-${id})"/>`).join('') : `<polygon points="${x(0)},87 ${path(series)} ${x(n - 1)},87" fill="url(#fade-${id})"/>${line(series, color)}`}${second ? line(second, 'var(--gold)') : ''}<path data-probe d="M0 4V88" stroke="white" stroke-width=".8" stroke-dasharray="2 3" visibility="hidden"/>`;
  const caption = el.querySelector('figcaption');
  caption.style.marginLeft = axis ? '11%' : '';
  caption.innerHTML = ticks.map((t) => `<span>${t}</span>`).join('');
  const tip = el.querySelector('output'),
    probe = el.querySelector('[data-probe]');
  const highlight = (i) => {
    el.dataset.index = String(clamp(i, 0, n - 1));
    const k = Number(el.dataset.index);
    tip.textContent = [
      labels[k] ?? pad(k + 1),
      names[0] + series[k] + ' ' + unit,
      second ? names[1] + second[k] + ' ' + unit : '',
    ]
      .filter(Boolean)
      .join(' · ');
    tip.hidden = false;
    tip.style.left = clamp(x(k) / 3, 24, 76) + '%';
    probe.setAttribute('visibility', 'visible');
    probe.setAttribute('transform', 'translate(' + x(k) + ' 0)');
  };
  function clear() {
    delete el.dataset.index;
    tip.hidden = true;
    probe.setAttribute('visibility', 'hidden');
  }
  if (el.dataset.index) highlight(+el.dataset.index);
  el.onpointermove = (e) => {
    const rect = el.getBoundingClientRect();
    highlight(Math.round((((e.clientX - rect.x) / rect.width) * 300 - x(0)) / (x(1) - x(0))));
  };
  el.onpointerleave = el.onblur = clear;
  el.onfocus = () => highlight(n - 1);
  el.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      highlight(Number(el.dataset.index ?? 0) + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
}

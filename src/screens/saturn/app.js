/* SPDX-License-Identifier: MIT */
import {
  room,
  plotKeys,
  panel,
  crest,
  out,
  num,
  field,
  toggler,
  choice,
  scopeBox,
  graph,
  scope,
  listenPlot,
  ticksRadial,
  ring,
  tau,
  seq,
  clamp,
} from '../../shared/atelier/control.js';
import { create } from './scene.js';
import { observe, zone, distance, density, bands, inner, outer } from './orbit.js';

const sample = seq(512, (k) => density(distance(k / 511)));
function select(s, r) {
  s.distance = clamp(r, inner, outer);
  s.scan = true;
  s.tour = false;
}
room({
  title: '环迹 · 土星观测',
  name: 'SATURN　 /　 VI',
  icon: 'orbit',
  logo: crest(
    `<circle cx="24" cy="24" r="13.6"/><ellipse cx="24" cy="24" rx="23" ry="5" transform="rotate(-28 24 24)"/><ellipse cx="24" cy="24" rx="19.5" ry="4" transform="rotate(-28 24 24)" opacity=".65"/><circle cx="37" cy="5" r="1" fill="currentColor"/>`,
  ),
  heading: `<i></i>行 星 观 测 站　 /　 <strong>06</strong><i></i>`,
  leftName: '环系剖面',
  rightName: '日照',
  views: [
    ['全景', 'orbit', 'ORBIT'],
    ['云带', 'wave', 'CLOUDS'],
    ['环影', 'layers', 'SHADOW'],
    ['北极', 'focus', 'POLE'],
    ['冰隙', 'camera', 'ICE'],
  ],
  initial: { distance: 107610, scan: false, shadow: true, sun: 21, azimuth: 52 },
  controls: ['sun', 'azimuth'],
  selectors: [],
  switches: ['scan', 'shadow'],
  left: panel(
    `<div class="readoff"><label>距土星中心　/　${out('zone')}</label>${num('radius', 'km')}<small>圆轨道周期　${num('period', 'h')}</small></div>
 <div class="scan"><div class="scale"><label>相对光学厚度</label><span>69,100 — 141,100 km</span></div>
 ${scopeBox('form', '环带光学厚度示意，拖动选择半径')}
 ${choice(
   'band',
   bands.map(([b]) => b),
 )}
 </div>`,
    'profile',
  ),
  right: panel(
    `<div class="sundial">${scopeBox('insolation', '太阳高度与赤道平面位置示意')}<div><span>${out('sun')}°</span><small>太阳高度</small></div></div>
 <div class="solar">${field('sun', '太阳高度', '°', -27, 27)}${field('azimuth', '光源方位', '°', -160, 160)}</div>
 ${toggler('shadow', '环影投射', 'sun')}${toggler('scan', '半径标线', 'focus')}`,
    'light',
  ),
  actions: `<div class="classify">${out('zone')}　${num('radius', 'km')}</div>`,
  sample: observe,
  create,
  center: (s) => [0.005, s.view === 0 ? 0.066 : 0.015],
  init(u) {
    listenPlot(u, 'form', (x) => select(u.s, distance(x)));
    plotKeys(u, 'form', {
      min: inner,
      max: outer,
      step: 100,
      current: (s) => Math.round(s.distance),
      change: select,
      describe: (v, m) => m.name + ' ' + v + ' 千米',
    });
  },
  act(s, k, v) {
    if (k === 'band') select(s, bands[v][3]);
    if (k === 'ring') select(s, v);
  },
  update(s, m, u) {
    u.set({ zone: m.name, period: m.hours.toFixed(2), radius: s.distance.toLocaleString('en-US') });
    u.choices('band', typeof m.zone === 'number' ? m.zone : -1);
    graph(u, 'form', ({ stroke, bar, dot, fade, w }) => {
      for (let i = 0; i <= 40; i++)
        bar(i / 40, 0.974, 0.91 / w, i % 5 ? -0.074 : -0.154, '#e7dbc164');
      const pts = sample.map((d, i) => [i / 511, 0.784 - d * 0.671]);
      stroke([[0, 0.8], ...pts, [1, 0.8]], null, 0, fade(['#e6bd7b8c', '#ffdaa318']));
      stroke(pts, '#ddbd89', 1.09);
      const x = clamp(m.x, 0.004, 0.996);
      bar(x - 0.001, 0, 1 / w, 0.98, '#fff1c8');
      dot(x, 0.784 - density(s.distance) * 0.671, 3.2, '#ffe7b3', '#ffebc0');
    });
    scope(u, 'insolation', (g, w, h) => {
      g.translate(w * 0.5, h * 0.5);
      const r = h * 0.482;
      ring(g, r, 0, tau, 0.75, '#ffe9b752');
      ticksRadial(g, r, 60, 0, tau, '#edd7be94', 0.9);
      g.rotate((-Math.PI * s.sun) / 180);
      g.fillStyle = '#eed7a8';
      g.shadowColor = '#f8c976';
      g.shadowBlur = r * 0.19;
      g.beginPath();
      g.arc(r * 0.92, 0, r * 0.057, 0, tau);
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#efcf9c';
      g.lineWidth = 1.3;
      g.beginPath();
      g.arc(0, 0, r * 0.821, -0.29, 0.29);
      g.stroke();
    });
  },
});

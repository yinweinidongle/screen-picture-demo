/* SPDX-License-Identifier: MIT */
import {
  room,
  plotKeys,
  title,
  panel,
  out,
  num,
  toggler,
  metric,
  field,
  scopeBox,
  graph,
  scope,
  listenPlot,
  ticksRadial,
  ring,
  crest,
  clamp,
  tau,
  bit,
} from '../../shared/atelier/control.js';
import { create } from './scene.js';
import { sail, polar } from './sail.js';

room({
  title: '掠海 · 水翼帆船',
  name: 'V E L A　/　HYDRO SERIES',
  icon: 'ship',
  logo: crest(
    `<path d="M5 34 33 4 21 34ZM25 34 36 7 43 34Z" fill="currentColor" stroke="none"/><path d="M2 38h42l-6 5H7Z" fill="currentColor" stroke="none"/>`,
  ),
  heading: `<strong>08</strong><span>水翼双体　/　航行演示</span>`,
  leftName: '航速',
  rightName: '帆控',
  views: [
    ['领航', 'ship'],
    ['追拍', 'camera'],
    ['航拍', 'plane'],
    ['甲板', 'focus'],
    ['水翼', 'wave'],
  ],
  initial: { wind: 18, course: 82, trim: 21, spray: true, auto: true, travel: 0 },
  controls: ['wind', 'course', 'trim'],
  switches: ['spray', 'auto'],
  left: panel(
    `<div class="flag">FOIL　08 <span>${out('state')}</span></div>
 <div class="speed">${out('boatSpeed')}<small>KT</small></div>
 <div class="track">${scopeBox('tele', '瞬时航速表，量程 70 节')}</div>
 <div class="values">${metric('视风速', 'aws', 'kt')}${metric('离水高度', 'ride', 'm')}${metric('横倾角', 'heel', '°')}</div>
 ${toggler('spray', '尾流与飞沫', 'wave')}`,
    'telemetry',
  ),
  right: panel(
    `<div class="compass">${scopeBox('rose', '拖动选择真风角，白线表示对称航速极图，橙色表示视风向')}<div><span>${out('course')}°</span></div></div>
 <div class="legend"><span>真风</span><span>视风</span><span>极图</span></div>
 ${field('course', '真风角', '°', 28, 168)}
 ${field('wind', '风速', 'kt', 4, 30)}
 ${field('trim', '帆角', '°', 4, 52)}
 ${toggler('auto', '自动调帆', 'wind')}`,
    'tactics',
  ),
  actions: `<div class="live">${num('boatSpeed', 'kt')}<em> / </em>${num('ride', 'm')}</div>`,
  sample: sail,
  create,
  center: () => [0, 0.036],
  portrait: () => [0, 0.032],
  init(u) {
    plotKeys(u, 'rose', {
      min: 28,
      max: 168,
      current: (s) => s.course,
      change: (s, v) => {
        s.course = v;
      },
      describe: (v) => '真风角 ' + v + '°',
    });
    listenPlot(u, 'rose', (x, y) => {
      const s = u.s;
      s.course = clamp(Math.round((Math.atan2(Math.abs(x - 0.5), 0.5 - y) * 360) / tau), 28, 168);
      s.tour = false;
    });
  },
  input(s, k) {
    if (k === 'trim') s.auto = false;
  },
  animate(s, m, u, dt) {
    if (!s.paused) s.travel += dt * m.speed * 0.514444 * 0.448;
    if (s.auto) s.trim = m.trim;
  },
  update(s, m, u) {
    u.set({
      boatSpeed: m.speed.toFixed(1),
      aws: m.awe.toFixed(1),
      ride: Math.max(0, m.ride - 0.408).toFixed(2),
      heel: ((m.heel * 360) / tau).toFixed(1),
      state: m.lift > 0.73 ? '飞航' : m.lift > 0.05 ? '起翼' : '排水',
    });
    bit(u, 'auto', s.auto);
    graph(u, 'tele', ({ bar, label, stroke, w }) => {
      const p = m.speed / 70;
      for (let i = 0; i < 70; i++)
        bar(
          0.02 + (0.956 * i) / 70,
          0.05,
          0.0096,
          i % 5 ? 0.31 : 0.451,
          i / 70 < p ? (i < 30 ? '#f8fffd' : '#ff5c28') : '#c8dee769',
        );
      for (let i = 0; i < 8; i++) label(i * 10, 0.021 + i * 0.136, 0.792, '#e4f6fa', 'center', 10);
    });
    scope(u, 'rose', (g, w, h) => {
      const r = 0.47 * w;
      g.translate(w / 2, h / 2);
      ticksRadial(g, r, 72, 0, tau, '#ecf7ffad', w * 0.005);
      for (const k of [0.355, 0.585, 0.83]) ring(g, r * k, 0, tau, 0.8, '#d5f8ff50');
      g.fillStyle = '#e8fcff1f';
      g.strokeStyle = '#f4fbffdb';
      g.lineWidth = 1.2;
      g.beginPath();
      for (let i = -180; i <= 180; i += 2) {
        const a = (i / 360) * tau,
          b = polar(Math.abs(i)) * r * 0.383;
        g.lineTo(Math.sin(a) * b, -Math.cos(a) * b);
      }
      g.fill();
      g.stroke();
      const pointer = (a, c, k) => {
        g.save();
        g.rotate((tau * a) / 360);
        g.strokeStyle = g.fillStyle = c;
        g.lineWidth = w * 0.009;
        g.beginPath();
        g.moveTo(0, -r * 0.347);
        g.lineTo(0, -r * k);
        g.stroke();
        g.beginPath();
        g.moveTo(-r * 0.052, -r * k);
        g.lineTo(0, -r * k + r * 0.128);
        g.lineTo(r * 0.052, -r * k);
        g.closePath();
        g.fill();
        g.restore();
      };
      pointer(s.course, '#baff29', 0.944);
      pointer(m.awa, '#ff6d32', 0.826);
    });
  },
});

/* SPDX-License-Identifier: MIT */
import {
  bench,
  svg,
  field,
  num,
  seq,
  command,
  graticule,
  segments,
  scope,
  scopeBox,
  out,
  rail,
  icon,
  seek,
  listenPlot,
} from '../../shared/prism/ui.js';
import { thickness, sample } from './drift.js';
import { create } from './scene.js';
const coordinate = svg(
  '0 0 46 46',
  `<g stroke="currentColor" fill="none"><circle cx="23" cy="23" r="18.5"/><circle cx="23" cy="23" r="15.7" stroke-dasharray="1 2.09"/><path d="M23 1V45M1 23H45M23 4 18 26 23 42 28 26Z" fill="currentColor" transform="rotate(31 23 23)"/><path d="m23 4 5 22-5-3-5 3Z" fill="#103048" transform="rotate(31 23 23)"/></g>`,
);
const left = `<section class="ambient"><div>${segments('day', ['极光', '破晓'])}</div>
 <div class="climate">${field('aurora', '极光', '%', 0, 160)}${field('swell', '海况', '%', 0, 100)}</div></section>
 <section class="replay">
 <div class="scene-label"><span>冰崩回放</span>${out('drift')}<small> / 36 s</small></div>
 ${rail('phase', 0, 35.99, 0.01, '定位冰崩回放时间')}
 ${command('calve', '重播冰崩', 'reset')}</section>`;
const right = `<section class="logbook">
 <div class="page"><small>FIELD NOTES</small><b>${out('page')}</b></div>
 <h2>${out('area')}</h2>
 <div class="frost"><strong>${out('thk')}</strong><span>m</span><small>冰层厚度</small></div>
 <div class="scale">${seq(3, (i) => `<small>${[0, 20, 40][i]} m</small>`).join('')}</div>
 ${scopeBox('depth', '冰厚剖面，点选测点')}
 <div class="sample-id"><label for="probe">A</label>${rail('probe', 0, thickness.length - 1, 1, '沿测线移动探针')}<label for="probe">A′</label></div>
 <div class="sheet"><div>采样点 <b>${out('station')}</b></div><div>水下冰厚 ${num('under', 'm')}</div><div>浮冰状态 <b>${out('status')}</b></div></div>
 ${command('next', '下一个测点', 'next')}
 </section>`;
function measure(s, i, u) {
  s.probe = Math.max(0, Math.min(thickness.length - 1, i));
  if (s.view !== 1 && s.view !== 4) seek(u, 1);
}
bench({
  title: '极境 · 冰川科考',
  name: 'POLAR SURVEY',
  logo: coordinate,
  icon: 'mountain',
  views: [
    ['极光海湾', 'moon', '00'],
    ['冰下测线', 'layers', '12'],
    ['崩解前缘', 'mountain', '24'],
    ['科考船', 'ship', '36'],
    ['垂直航测', 'radar', '48'],
  ],
  initial: { shift: 0, probe: 6, day: 0, aurora: 110, swell: 24 },
  start: 4,
  create,
  sample,
  leftName: '环境与回放',
  rightName: '冰芯记录',
  left,
  right,
  overlay: `<div class="compact-only report"><button data-act="next"><div>${out('station')}  /  冰厚</div>${num('thk', 'm')} ${icon('next', 14)}</button>${scopeBox('section-ice', '冰厚剖面，点选或拖动切换测点')}${command('calve', '崩解回放', 'play')}</div><div class="spec wide-only"><b>A–07</b><span>浮冰观测区<br/>船速 &nbsp; ${out('speed')} kn</span></div>`,
  center: (s) => (s.immersive ? [0, 0] : [-0.069, -0.014]),
  init(u) {
    for (const id of ['depth', 'section-ice'])
      listenPlot(u, id, (x) => measure(u.s, Math.round((thickness.length - 1) * x), u));
  },
  act(s, k, v, u) {
    if (k === 'day') s.day = +v;
    if (k === 'next') measure(s, (s.probe + 1) % thickness.length, u);
    if (k === 'calve') {
      s.shift = 8.76 - s.t;
      s.paused = false;
      u.go(2);
    }
  },
  input(s, k, v, u) {
    if (k === 'phase') {
      s.shift = v - s.t;
      s.paused = true;
      seek(u, 2);
    } else if (k === 'probe') measure(s, v, u);
    else {
      s[k] = v;
      if (k === 'aurora') {
        s.day = 0;
        if (s.view === 1) seek(u, 0);
      }
    }
  },
  update(s, m, u) {
    u.choices('day', s.day);
    u.set({
      area: ['冰川观测志', '水下测线', '冰缘崩解', '海上调查', '俯视航线'][s.view],
      page: '0' + (1 + s.view) + ' / 05',
      speed: m.speed.toFixed(1),
      station: 'P' + String(1 + s.probe).padStart(2, '0'),
      thk: m.total.toFixed(1),
      under: m.depth.toFixed(1),
      status: m.status,
      drift: m.t.toFixed(1),
      aurora: s.aurora,
      swell: s.swell,
    });
    for (const k of ['probe', 'aurora', 'swell']) u.range(k, s[k]);
    u.range('phase', m.t);
    for (const id of ['depth', 'section-ice'])
      scope(u, id, (g, w, h) => {
        const line = (y) => h * 0.072 + (y / 45) * h * 0.86;
        const fill = g.createLinearGradient(0, 0, 0, h);
        fill.addColorStop(0, '#c8e2ed');
        fill.addColorStop(1, '#307a99');
        g.beginPath();
        g.moveTo(0, line(0));
        thickness.forEach((v, i) => g.lineTo((i * w) / (thickness.length - 1), line(v)));
        g.lineTo(w, line(0));
        g.fillStyle = fill;
        g.fill();
        graticule(g, w, h, 9, 5, '#33618142');
        const x = (w * s.probe) / (thickness.length - 1),
          y = line(m.total);
        g.strokeStyle = '#b03f14';
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, y);
        g.lineWidth = 1.6;
        g.stroke();
        g.fillStyle = '#e25422';
        g.beginPath();
        g.arc(x, y, 4.1, 0, Math.PI * 2);
        g.fill();
      });
  },
});

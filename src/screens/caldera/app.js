/* SPDX-License-Identifier: MIT */
import {
  bench,
  scopeBox,
  scope,
  svg,
  num,
  field,
  out,
  segments,
  rail,
  graticule,
  seq,
  icon,
  litPath,
  strip,
  command,
} from '../../shared/prism/ui.js';
import { checkpoints, periods, strength, length, sample } from './eruption.js';
import { create } from './scene.js';
const curve =
  'M3 36L27 30 38 34 72 21 85 14 92 5 101 8 110 4 123 17 133 20 147 28 156 27 183 34 207 36';
const logo = svg(
  '0 0 48 48',
  `<path d="M2 40 19 10h10l17 30H33L24 22 13 40Z" fill="currentColor"/><path d="M19 40 24 32 29 40Z" fill="#fff"/>`,
);
const readout = `<div class="now"><span>V–03 &nbsp; / &nbsp; 活动阶段</span><b>${out('period')}</b></div>
  <div class="heat"><div>${num('temp', '°C')}<label>火口温度</label></div><div>${num('height', 'km')}<label>喷柱高度</label></div></div>
  <div class="heatscale"><span>200</span><span>600</span><span>1,200°C</span></div>`;
const marks = seq(
  3,
  (i) =>
    `<div><label>${'ABC'[i]} 流道</label><i id="stream-${i}"></i>${num('flow' + i, '%')}</div>`,
).join('');
const left = `<div class="recorder">
 <div class="title"><h2>${icon('M1 12h5l2-7 4 15 4-13 2 5h5')} 地震记录</h2><span>SEIS. 01 &nbsp; / &nbsp; Z</span>
 <b>${out('elapsed')} <small>/ 86 s</small></b>${segments('speed', ['0.25×', '1×', '2×'])}</div>
 <div class="osc">${scopeBox('trace', '模拟地震波，拖动回放')}${rail('moment', 0, 85.99, 0.01, '定位模拟喷发时刻')}<i></i></div>
 <div class="chapter">${periods.map((p, i) => `<button data-act="chapter:${i}"><small>0${i + 1}.</small> ${p}</button>`).join('')}</div>
</div>`;
const right = `<section class="sensors"><h2>流道活跃度 <small>FLOW &nbsp; %</small></h2>${marks}</section>
 <section class="drift"><h2>喷烟漂移 <small>PLUME</small></h2>${field('wind', '横向风速', 'm/s', -15, 25)}
 <div class="endpoints"><small>向西</small>${command('still', '静风', 'wind')}<small>向东</small></div></section>`;
function update(s, m, u) {
  u.set({
    temp: m.temp.toLocaleString('en-US'),
    height: m.height.toFixed(2),
    wind: s.wind,
    period: periods[m.interval],
    elapsed: m.t.toFixed(1),
  });
  u.range('moment', m.t);
  u.range('quake', m.t);
  u.range('wind', s.wind);
  u.choices('chapter', m.interval);
  u.choices('speed', [0.25, 1, 2].indexOf(s.rate));
  m.channels.forEach((f, i) => {
    u.text('flow' + i, Math.round(f * 90));
    u.$('#stream-' + i).style.setProperty('--flow', Math.round(f * 90) + '%');
  });
  u.root.dataset.heat = s.view === 3;
}
bench({
  title: '熔境 · 火山观测站',
  name: 'CALDERA OBSERVATORY',
  logo,
  icon: 'mountain',
  heading: `<span>V–03</span>${svg('0 0 210 42', litPath(curve, 14, -1.22))}<span>地表观测 &nbsp; / &nbsp; IR</span>`,
  overlay: `<div class="compact-only seismic"><div><b>地震记录</b>${out('elapsed')} s</div>${scopeBox('mini-plot', '地震记录，拖动回放')}${rail('quake', 0, 85.99, 0.01, '快速回放')}</div><div class="metrics-block">${readout}</div><div class="coord wide-only">${icon('focus', 16)} &nbsp; ${out('station')} <i></i> 模拟观测</div>`,
  leftName: '地震回放',
  rightName: '流道与风速',
  left,
  right,
  views: [
    ['全景', 'mountain', 'V–01'],
    ['火山口', 'focus', 'V–02'],
    ['熔岩河', 'wave', 'V–03'],
    ['热成像', 'sun', 'IR–1'],
    ['地层剖面', 'layers', 'X–01'],
  ],
  start: 36,
  initial: { shift: 0, wind: 12 },
  center: (s) => (s.immersive ? [0, 0] : [0.002, 0.066]),
  sample,
  create,
  input(s, k, v) {
    if (k === 'moment' || k === 'quake') {
      s.shift = v - s.t;
      s.paused = true;
      s.tour = false;
    } else s.wind = v;
  },
  act(s, k, v) {
    if (k === 'chapter') s.shift = checkpoints[v] - s.t;
    if (k === 'speed') s.rate = [0.25, 1, 2][v];
    if (k === 'still') s.wind = 0;
  },
  update(s, m, u) {
    update(s, m, u);
    u.text('station', ['全景机位', '垂直观测', '熔岩追踪', '红外热像', '地层剖切'][s.view]);
    for (const id of ['trace', 'mini-plot'])
      scope(u, id, (g, w, h) => {
        graticule(g, w, h, 32, 4, '#d3c6ac1d');
        g.strokeStyle = '#c6916850';
        g.fillStyle = '#d5c3a75e';
        g.fillRect(0, h * 0.5, w, 1);
        const x = (m.t / length) * w;
        const fn = (p) => 0.5 + 0.51 * strength(p * length);
        strip(g, w, h, fn, '#9a7a6c', 0, 1056);
        g.save();
        g.beginPath();
        g.rect(0, 0, x, h);
        g.clip();
        strip(g, w, h, fn, '#ff783b', 0.16, 1056);
        g.restore();
        g.fillStyle = '#fff8e8';
        g.fillRect(x - 1, 0, 1.5, h);
        g.beginPath();
        g.arc(x, h * (0.5 - 0.51 * m.signal), 3.4, 0, Math.PI * 2);
        g.fill();
      });
  },
});

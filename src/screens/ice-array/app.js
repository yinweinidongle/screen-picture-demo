/* SPDX-License-Identifier: MIT */
import {
  atlas,
  guide,
  labels,
  mark,
  ticks,
  mono,
  num,
  out,
  field,
  rule,
  command,
  svg,
  scopeBox,
  graph,
  lines,
  icon,
  rail,
  litPath,
} from '../../shared/frontier/station.js';
import { events, spectrum, sample } from './events.js';
import { create } from './scene.js';
const ice = 'M12 1v22M2 6l20 12M2 18 22 6M8 4l4 3 4-3M8 20l4-3 4 3M2 10l4 1-1 4m14-6-1 4 4 1';
const crest = mark(
  `<path d="M24 2 44 13v22L24 46 4 35V13Z M4 13l20 12 20-12M24 25v21M13 8l21 12v20M13 40V20L34 8"/> <circle cx="24" cy="25" r="4" fill="currentColor"/>`,
);
const left = `<section class="ledger">
<div class="book">EVENT LOG <span>03</span></div>
<h2>冰下事件簿</h2>
<div class="catalog">${events
  .map(
    ([id, title], i) => `<button data-act="event:${i}">
 ${svg(
   '0 0 52 42',
   lines(33, (j) => {
     const p = j / 32,
       x =
         i === 1
           ? 24 + Math.cos(j * 9.7) * j * 0.47
           : i === 2
             ? (j < 17 ? 13 : 36) + 7 * Math.cos(j * 15)
             : 4 + 44 * p;
     return `<circle cx="${x}" cy="${i === 1 ? 21 + Math.sin(j * 9.7) * j * 0.47 : 21 + (i === 2 ? 1 : -1) * (p - 0.5) * 24 + 4 * Math.cos(11 * j)}" r="${1 + 1.5 * Math.cos(j) ** 2}" fill="${spectrum[j >> 2] || spectrum[7]}"/>`;
   }),
 )}
 <span>${title}<small>${id}</small></span>${icon('next')}</button>`,
  )
  .join('')}</div>
</section>
<section class="zenith">
${rule('入射方向', 'LOCAL SKY')}
<div class="azimuth">${scopeBox('polar', '径迹方向的天球投影')}
<div><label>天顶角</label>${num('zenith', '°')}<label>方位角</label>${num('bearing', '°')}</div></div>
${labels([
  ['记录时窗', 'span', 'μs'],
  ['总光电子数', 'sum', 'p.e.'],
])}</section>`;
const right = `<section class="hits">
${rule('已触发模块', 'HITS')}
<div class="hcount">${num('total')} <small>/ 5,160</small></div>
<div class="rack">${lines(86, (i) => '<i></i>')}</div>
${ticks(['探测串 01', '86'])}
</section><section class="display">
${rule('阵列显示', 'DOM')}
${field('gain', '光斑增益', '%', 45, 152)}
<div class="toggles">${command('array', '传感器', 'grid')}${command('track', '径迹线', 'route')}</div>
</section>`;
const head = `<div class="lab-head">${svg('0 0 520 72', `<path d="M0 3h86l24 24h42m216 0h42l24-24h86M0 10h75l23 22h40m244 0h40l23-22h75" fill="none" stroke="currentColor" opacity=".42"/>${litPath('M0 3h86l24 24h42')}${litPath('M520 3h-86l-24 24h-42')}`)}
<b>冰下中微子天文台</b><span>NEUTRINO &nbsp; OBSERVATORY</span></div>`;
const actions = `<div class="time-strip">
<div class="elapsed"><label>事件回放</label>${mono('time', 'μs')}</div>
<div class="hist">${scopeBox('photon', '每个时间窗的光电子数')}${rail('progress', 0, 1000, 1, '事件时刻')}${ticks(['0', '¼', '½', '¾', 'T'])}</div>
<div class="resetbox">${command('replay', '回放', 'reset')}${guide(['早', spectrum[0]], ['晚', spectrum[7]])}</div></div>`;
atlas({
  title: '冰迹',
  name: 'SOUTH POLE  /  90° S',
  logo: crest,
  icon: ice,
  heading: head,
  views: [
    ['全阵列', 'box', 'ARRAY'],
    ['纵穿', 'route', 'AXIAL'],
    ['俯视', 'radar', 'PLAN'],
    ['追光', 'focus', 'TRACK'],
    ['探头', 'orbit', 'MODULE'],
  ],
  actions,
  left,
  right,
  leftName: '事件簿',
  rightName: '探测参数',
  initial: { event: 0, array: true, track: true, gain: 100 },
  start: 8.58,
  groups: ['event'],
  inputs: ['gain'],
  overlay: `<div class="depth-scale wide-only">${lines(5, (i) => `<span>${1450 + i * 250} m</span>`)}</div>
 <div class="ice-note wide-only"><i></i>${out('note')}</div>
 <div class="mobile-ice compact-only">${command('next-event', '切换事件', 'next')}${mono('total', 'DOM')}</div>`,
  center: () => [0.012, 0.025],
  portrait: (s, a) => [0, a < 1 ? -0.014 : 0],
  sample,
  create,
  act(s, k, v, u) {
    if (k === 'next-event') {
      s.event = (s.event + 1) % 3;
      k = 'event';
    }
    if (k === 'event') {
      s.t = s.paused ? 9.8 : 0;
      if (s.view === 4) u.go(0);
    }
    if (k === 'array' || k === 'track') s[k] = !s[k];
    if (k === 'replay') {
      s.paused = false;
      s.t = 0;
      if (s.view === 4) u.go(0);
    }
  },
  input(s, k, v) {
    if (k === 'progress') {
      s.t = v * 0.0098;
      s.paused = true;
    }
  },
  update(s, m, u) {
    const { record: r, progress: p } = m;
    const counts = new Uint16Array(86);
    for (let i = 0; i < m.count; i++) counts[r.hits[i].string]++;
    const max = Math.max(1, ...counts);
    u.root.querySelectorAll('.rack i').forEach((el, i) => {
      const h = ((counts[i] * 95) / max + 5).toFixed(1) + '%';
      if (el.style.height !== h) el.style.height = h;
    });
    u.set({
      total: m.count,
      zenith: ((Math.acos(-r.axis[1]) * 180) / Math.PI).toFixed(1),
      bearing: (((Math.atan2(r.axis[0], -r.axis[2]) * 180) / Math.PI + 360) % 360).toFixed(1),
      sum: r.sum.toLocaleString('en-US'),
      span: m.duration.toFixed(2),
      time: m.elapsed.toFixed(3),
      note:
        s.view === 4
          ? 'DOM 79–31  /  光学模块示意'
          : m.event[0] + '   ·   ' + m.event[1] + '   /   时序模拟',
    });
    u.range('progress', Math.round(p * 1000));
    u.pressed('track', s.track);
    u.pressed('array', s.array);
    graph(u, 'photon', ({ bar, stroke, fade }) => {
      const grad = fade(spectrum, true);
      for (let i = 0; i < 64; i++) {
        const x = i / 64,
          h = (r.bins[i] / r.max) * 0.9 + 0.04;
        bar(x, 1 - h, 0.012, h, x < p ? grad : '#9ac0d03f');
      }
      stroke(
        [
          [p, 0],
          [p, 1],
        ],
        '#efffff',
        1.7,
      );
    });
    graph(u, 'polar', ({ g, w, h, stroke, dot, label }) => {
      const c = '#5cb1d066',
        x = 0.5 + r.axis[0] * 0.4,
        y = 0.5 + r.axis[2] * 0.4;
      for (const d of [0.16, 0.29, 0.4]) dot(0.5, 0.5, d * w, null, c);
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24,
          t = i % 6 ? 0.37 : 0.025;
        stroke(
          [
            [0.5 + t * Math.cos(a), 0.5 + t * Math.sin(a)],
            [0.5 + 0.4 * Math.cos(a), 0.5 + 0.4 * Math.sin(a)],
          ],
          c,
        );
      }
      for (const [k, a, b] of [
        ['N', 0.5, 0.034],
        ['S', 0.5, 0.97],
        ['E', 0.965, 0.5],
        ['W', 0.04, 0.5],
      ])
        label(k, a, b, '#a6cfdf', 'center', 9.4);
      stroke(
        [
          [0.5, 0.5],
          [x, y],
        ],
        '#6cffff',
        1.8,
      );
      dot(x, y, w * 0.078, '#66eefa29');
      dot(x, y, w * 0.031, '#63faff', '#abffff');
    });
  },
});

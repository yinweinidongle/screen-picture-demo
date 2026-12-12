/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mark,
  svg,
  icon,
  tabs,
  ticks,
  scopeBox,
  graph,
  pointer,
  rail,
  num,
  command,
  out,
  lines,
  seek,
  clamp,
} from '../../shared/frontier/station.js';
import { hubs, layers, series, totals, sample } from './flow.js';
import { create } from './scene.js';
const crest = mark(
  '<path d="M2 33 24 4l22 29-22 11Z M10 36 24 16l14 20-14 7Z M17 39l7-12 7 12" stroke-width="2.27"/><path d="M24 4v40M2 33h44" opacity=".56"/>',
);
const art = [
  'M18 13 Q18 7 27 7h18q9 0 9 6v15q0 7-7 7H25q-7 0-7-7z M18 22h36M36 7v15M26 28h3m14 0h3 M27 35l-7 7m25-7 7 7',
  'M6 39 30 7h12l24 32ZM36 11v6m0 4v5m0 5v7M19 24h34',
  'M5 30h62 M6 36h60M18 42V8h4v34m28 0V8h4v34M6 29 18 12q17 24 34 0l12 17',
  'M6 16h13l16 9 16-9h15 M13 11h-1a9 4 0 1 0 1 0m46 0h1a9 4 0 1 1-1 0 M23 28q13-12 26 0l-4 8H27Z M30 39H6m53-7H50',
];
const left = `<div class="tower-modes"><div class="eyeline"><b>交通分层</b><span>04</span></div>
${layers
  .map(
    (l, i) =>
      `<button class="stratum" data-act="layer:${i}" style="--c:${l.color}"><i>${svg('0 0 72 64', `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 45 36 32l33 13-33 14Z" fill="currentColor" fill-opacity=".12"/><path d="M3 50 36 63l33-13" opacity=".4"/><path d="${art[i]}" stroke-width="2.6"/></g>`)}</i><div><b>${l.name}</b> <small>${l.level}</small> <strong>${out('tr' + i)} <em>人/h</em></strong><div><u></u></div></div></button>`,
  )
  .reverse()
  .join('')}
</div>
<div class="switch-row">${command('pins', '地标', 'focus')}${command('paths', '航迹', 'route')}</div>`;
const right = `<section class="sky-info"><div class="eyeline"><b>枢纽换乘</b>${out('where')}</div>
${tabs(
  'hub',
  hubs.map((h) => h.name),
)}
<div class="through"><label>每小时客流</label>${num('sum', '人')}<p>较上小时　${out('delta')}</p></div>
<div class="four-bars">${lines(4, (i) => `<i style="--c:${layers[i].color}"></i>`)}</div>
</section>
<section class="traffic-series">
<div class="eyeline"><b>全天流量</b>${out('hm')}</div>
${scopeBox('flow', '各层客流随时间变化，可拖动选择时刻')}
${ticks(['00', '06', '12', '18', '24'])}
<div class="time-choice">${rail('minute', 0, 1439, 1, '城市时间，分钟')}</div>
${tabs('period', [
  ['晨光', 'sun'],
  ['落日', 'orbit'],
  ['深夜', 'moon'],
])}
</section>`;
const stages = [
  ['全城', 'globe', 'METROPOLIS'],
  ['轨道', 'route', 'RAIL'],
  ['街道', 'truck', 'STREET'],
  ['连廊', 'layers', 'BRIDGE'],
  ['低空', 'plane', 'AIR'],
];
const overlay = `<div class="sky-key compact-only">${out('where')}<span>${out('hm')}</span>${command('nextTime', '换时段', 'moon')}</div><div class="camera-name wide-only">${out('camera')}<i></i>${out('en')}</div><div class="pod-camera">${command('follow', '跟随飞行舱', 'plane')}</div>`;
const format = (n) => n.toLocaleString('en-US');
const charts = hubs.map(series),
  slices = [446, 1118, 1320];
atlas({
  title: '云阶',
  name: 'SKY CITY',
  logo: crest,
  icon: 'layers',
  left,
  right,
  leftName: '交通分层',
  rightName: '枢纽换乘',
  views: stages,
  overlay,
  heading: '<b>立体城市交通</b><span>VERTICAL METROPOLIS</span>',
  initial: { hub: 0, minute: 1118, paths: true, pins: true, follow: true },
  actions: `<div class="scene-select wide-only">${command('prev', '上一视角', 'back')}<small>0${out('cameraNum')} <i>/</i> 05</small>${command('next', '下一视角', 'back')}</div>`,
  sample,
  create,
  inputs: ['minute'],
  groups: ['hub'],
  tourTime: 9.18,
  init(u) {
    pointer(u, 'flow', (x, y, s) => {
      s.minute = Math.min(1439, Math.round(x * 1440));
    });
  },
  center: (s) => [0, s.view === 1 ? 0.027 : 0.035],
  portrait: (s, a) => [0, a < 1 ? 0.021 : 0],
  act(s, k, v, u) {
    if (k === 'prev' || k === 'next') seek(u, (s.view + (k === 'prev' ? 4 : 1)) % 5);
    if (k === 'pins' || k === 'paths') {
      s[k] = !s[k];
      if (k === 'pins' && s.pins && s.view !== 0) seek(u, 0);
    }
    if (k === 'layer') seek(u, +v + 1);
    if (k === 'hub') {
      if (s.view === 4) s.follow = false;
      const open = s.drawer;
      u.go(s.view, { fade: s.view === 4 });
      s.drawer = open;
    }
    if (k === 'period') s.minute = slices[+v];
    if (k === 'nextTime') s.minute = slices[(slices.indexOf(s.minute) + 1) % 3];
    if (k === 'follow') {
      s.follow = !s.follow;
      u.go(4, { fade: true });
    }
  },
  update(s, m, u) {
    const { h, time, total, traffic, delta } = m;
    const data = charts[s.hub];
    const peak = Math.max(...data.map(totals));
    u.set({
      sum: format(total),
      delta: (delta >= 0 ? '+' : '−') + format(Math.abs(delta)) + ' 人',
      hm: time,
      where: h.name + ' · ' + h.code,
      camera: ['全城鸟瞰', '地下轨道', '地面街区', '空中连廊', '低空航线'][s.view],
      en: stages[s.view][2],
      cameraNum: s.view + 1,
    });
    u.choices('period', slices.indexOf(s.minute));
    u.choices('layer', s.view - 1);
    for (const key of ['paths', 'pins', 'follow']) u.pressed(key, s[key]);
    for (const [i, v] of traffic.entries()) {
      u.text('tr' + i, format(v));
      u.$('[data-act="layer:' + i + '"] u').style.width =
        clamp((v / layers[i].volume) * 0.822) * 100 + '%';
      u.$('.four-bars i:nth-child(' + (i + 1) + ')').style.flex = v;
    }
    graph(u, 'flow', ({ bar, dot, stroke, fade }) => {
      for (let i = 0; i < 5; i++) bar(0, 0.09 + i * 0.214, 1, 0.007, '#fff3');
      const x = s.minute / 1440;
      for (let i = 3; i >= 0; i--) {
        const pts = data.map((row, k) => [
          k / 24,
          0.963 - (0.863 * totals(row.slice(0, i + 1))) / peak,
        ]);
        const c = layers[i].color;
        stroke([[0, 0.972], ...pts, [1, 0.972]], null, 0, fade([c + 'c6', c + '44']));
        stroke(pts, c, 1.14);
      }
      stroke(
        [
          [x, 0],
          [x, 1],
        ],
        '#fff9',
        1.2,
      );
      dot(x, 0.963 - (0.863 * total) / peak, 3.63, '#fff', '#0c3251');
    });
  },
});

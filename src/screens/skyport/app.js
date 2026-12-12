/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import {
  button,
  num,
  out,
  icon,
  metrics,
  rail,
  panel,
  plot,
  trend,
} from '../../shared/voyage/widgets.js';
import { sample, flights, notable, approach } from './schedule.js';
import { create } from './scene.js';
import { pad } from '../../shared/voyage/math.js';
const dates = ['08:40', '08:48'];
const heading = `<div class="airfield-id"><b>YUN</b> <i></i> 云海国际机场 <small>RWY 09 / 27</small></div>`;
const left = `<section class="boarding">
 <div class="pass"><b>${out('code')}</b><span>${out('type')} ${icon('plane')}</span></div>
 <div class="distance"><div>${out('from')}<label>${out('src')}</label></div>${icon('plane')}<div>${out('to')}<label>${out('dest')}</label></div></div>
 <div class="ticket-foot"><span>机位　<b>${out('gate')}</b></span><span>跑道　<b>09</b></span></div></section>
${panel(
  '航班动态',
  'FLIGHTS',
  `<div class="schedule">${flights.map(([id, , from, , to], i) => `<button data-act="flight:${i}"><span>${id}<small>${dates[i]}</small></span><span>${i ? from : to}<small>${i ? '到达' : '出发'}</small></span><i>${i ? '降落' : '起飞'}</i>${icon('next')}</button>`).join('')}</div>
<p>点选航班切换起降回放</p>`,
  '',
  'flights',
)}
${panel(
  '航站楼运行',
  'T2',
  `${metrics([
    ['进港旅客', 'arriving', '人'],
    ['出港旅客', 'leaving', '人'],
  ])}${trend('flow', '旅客量')}`,
  '',
  'traffic',
)}`;
const compass = `<svg viewBox="0 0 150 150" class="rose" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="75" cy="75" r="59" stroke-width="4" stroke-dasharray="1 4.15"/><circle cx="75" cy="75" r="50" stroke-width=".5"/><circle cx="75" cy="75" r="32" stroke-width=".5" stroke-dasharray="1 3"/><path d="M75 24v102M24 75h102" stroke-width=".36"/></g><g id="wind-arrow"><path d="M75 22l-8 55 8-6 8 6Z" fill="var(--gold)"/><path d="M75 125l-8-47 8 7 8-7Z" fill="#f7fcff"/></g><g fill="currentColor" text-anchor="middle" font-size="11"><text x="75" y="11">N</text><text x="75" y="149">S</text><text x="144" y="79">E</text><text x="7" y="79">W</text></g></svg>`;
const right = `${panel(
  '飞行遥测',
  'LIVE',
  `<div class="phase">${num('speed', 'km/h')}<span>${out('phase')}</span></div>
${metrics([
  ['离地高度', 'height', 'm'],
  ['垂直速度', 'up', 'm/s'],
])}
<div class="track-graph">${trend('curve', '高度 / m')}<i></i></div>
<div class="gear"><span>俯仰角　${out('angle')}°</span><b>起落架　${out('gear')}</b></div>`,
  '',
  'telemetry',
)}
${panel(
  '机场气象',
  'WX',
  `<div class="weather">${compass}<div><label>风向　${out('wind')}°</label>${num('breeze', 'm/s')}</div></div>
${metrics([
  ['能见度', 'vis', 'km'],
  ['气温', 'temp', '°C'],
  ['气压', 'hpa', 'hPa'],
])}`,
  '',
  'weather-panel',
)}
<div class="availability"><div>${icon('tower')}<span>机位占用</span><b>12 / 12</b></div>
<div class="bays">${Array.from({ length: 12 }, (_, i) => `<button data-act="gate:${i}" title="查看 A${pad(i + 1)} 机位">${pad(i + 1)}</button>`).join('')}</div></div>`;
const actions = `<div class="timeline">${button('replay', 'reset', '重新回放')}<b>${out('type')}</b>${rail('progress', 0, 53.9, 0.1, '航班回放进度')}<span>${out('sec')} / 54 s</span>${button('rate', null, '切换回放速度', '1×')}</div>`;
const ground = `<div class="scope">${icon('focus')} <b>${out('code')}</b> / TWR 01</div>`;
function update(s, m, ui) {
  const [code, from, src, to, dest, gate] = m.record;
  const wind = 71 + 8 * Math.sin(s.t * 0.14);
  ui.set({
    code,
    from,
    src,
    to,
    dest,
    gate,
    type: s.inbound ? '降落' : '起飞',
    phase: m.phase,
    gear: m.gear > 0.99 ? '放下' : m.gear > 0.01 ? '收起中' : '已收起',
    sec: pad(Math.floor(m.q)),
    height: m.y.toFixed(1),
    angle: ((m.pitch * 180) / Math.PI).toFixed(1),
    speed: (m.speed * 3.6).toFixed(0),
    up: m.climb.toFixed(1),
    arriving: (7520 + Math.floor(s.t * 0.83)).toLocaleString('en-US'),
    leaving: (7196 + Math.floor(s.t * 0.95)).toLocaleString('en-US'),
    wind: pad(Math.round(wind), 3),
    breeze: (3.4 + 0.72 * Math.sin(s.t * 0.17)).toFixed(1),
    vis: s.night ? 9 : 14,
    temp: s.night ? 19 : 25,
    hpa: '1016',
  });
  ui.$('#wind-arrow').setAttribute('transform', 'rotate(' + wind + ' 75 75)');
  ui.choices('flight', s.inbound);
  ui.choices('gate', s.view === 2 ? s.gate : -1);
  ui.range('progress', m.q);
  const curve = ui.$('#curve');
  if (curve.dataset.flight !== String(s.inbound)) {
    curve.dataset.flight = s.inbound;
    const heights = Array.from({ length: 55 }, (_, i) =>
      Number(approach(i, s.inbound).y.toFixed(1)),
    );
    plot(ui.root, 'curve', heights, {
      unit: 'm',
      ticks: ['0 s', '18', '36', '54 s'],
      max: s.inbound ? 108 : 270,
      labels: heights.map((_, i) => i + ' s'),
    });
  }
  ui.$('.track-graph>i').style.left = 1 + (m.q / 54) * 97 + '%';
  ui.button(
    'night',
    s.night ? '切换白天' : '切换夜航',
    s.night ? 'sun' : 'moon',
    s.night ? '日间' : '夜航',
  );
  ui.button('rate', '切换回放速度', null, s.rate + '×');
}
boot({
  title: '凌空 · 国际机场',
  name: 'SKYPORT   /   AIRSIDE',
  icon: 'plane',
  heading,
  left,
  right,
  actions,
  ground,
  tools: button('night', 'moon', '切换夜航', '夜航'),
  epoch: 31200,
  leftName: '航班动态',
  rightName: '飞行遥测',
  initial: { offset: -notable[0], night: false, inbound: 0, gate: 7 },
  create,
  sample,
  update,
  views: [
    ['起降跟拍', 'plane'],
    ['航站全景', 'layers'],
    ['机坪保障', 'truck'],
    ['塔台视角', 'tower'],
    ['机翼视角', 'wind'],
  ],
  init(ui) {
    const f = [
      982, 766, 525, 627, 640, 705, 1080, 1325, 1489, 1740, 1815, 1742, 2040, 1870, 1410, 1730,
      1645, 1975, 1679, 1453, 1298, 1288, 934, 820,
    ];
    plot(ui.root, 'flow', f, {
      bars: true,
      labels: f.map((_, i) => pad(i) + ':00'),
      ticks: ['0 时', '06', '12', '18', '23 时'],
      unit: '人次',
    });
  },
  act(s, k, v, ui) {
    if (k === 'flight') {
      s.inbound = +v;
      s.offset = s.t - notable[s.inbound];
      ui.go(0);
    }
    if (k === 'night') s.night = !s.night;
    if (k === 'gate') {
      s.gate = +v;
      ui.go(2);
    }
    if (k === 'rate') s.rate = s.rate === 2 ? 0.5 : s.rate * 2;
    if (k === 'replay') {
      s.offset = s.t;
      s.paused = false;
      ui.go(0);
    }
  },
  input(s, key, v) {
    if (key === 'progress') s.offset = s.t - v;
  },
});

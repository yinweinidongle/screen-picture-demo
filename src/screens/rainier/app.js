/* SPDX-License-Identifier: MIT */
import bytes from '../../../assets/geo/rainier.bin';
import {
  mapRoom,
  panel,
  crest,
  title,
  num,
  out,
  icon,
  choice,
  toggler,
  command,
  field,
  scopeBox,
  graph,
  listenPlot,
  plotKeys,
  clamp,
  mod,
  svg,
} from '../../shared/atlas/control.js';
import { decode } from './elevation.js';
import { survey, scale } from './patrol.js';
import { create } from './scene.js';

const dem = decode(bytes),
  plan = survey(dem);
const alt = (h) => Math.round(h * 1000).toLocaleString('en-US');
const modeNames = ['自然', '高程', '坡度'];
const legend = [
  ['低海拔', '永久积雪'],
  ['700 m', '4,390 m'],
  ['0°', '60° +'],
];
const readout = panel(
  `
 <h2><i></i>${out('reading')} <small>DEM　·　31 m</small></h2>
 <div class="altitude">${num('elevation', 'm')}</div>
 <p class="location">${out('latitude')}° N　${out('longitude')}° W</p>
 <div class="aspect">
  <div class="angle">${svg('0 0 70 34', '<path d="M2 32H68" opacity=".5" stroke="currentColor"/><path d="M4 30H62L4 30Z" id="incline" fill="currentColor" opacity=".25"/><path d="M4 30H62" id="ruler" stroke="currentColor" stroke-width="2.25"/>')}</div>
  <div><label>地形坡度</label>${num('slope', '°')}</div>
  ${command('track', '定位', 'focus')}
 </div>`,
  'sample',
);
const mode = panel(
  `
 ${title('地表分析', 'RELIEF')}
 ${choice('mode', modeNames)}
 <div class="legend"><i></i><div>${out('low')}${out('high')}</div></div>
 ${field('snow', '模拟雪线', 'm', 1650, 3950, 50)}
 ${toggler('contours', '等高线 100 m', 'layers')}
 ${toggler('clouds', '山间云雾', 'wind')}
 ${toggler('labels', '地理标注', 'focus')}
 ${toggler('route', '巡护航迹', 'route')}
`,
  'analysis',
);
const stations = panel(
  `
 ${title('航线节点', 'WAYPOINTS')}
 <div class="stops">${plan.stations
   .map(
     (p, i) => `<button data-act="stop:${i}" class="stop">
 <b>0${i + 1}</b><span>${p.name}</span><small>${(p.t * plan.length).toFixed(1)} km</small>${icon('next')}</button>`,
   )
   .join('')}</div>`,
  'stations',
);
const profile = `<div class="profile">
 <div class="callsign">${icon('route')}<span>巡护航线<small>ROUTE　01</small></span></div>
 <div class="chart"><div class="caption"><b>高程剖面</b><span>${out('distance')} / ${plan.length.toFixed(1)} km</span></div>
 ${scopeBox('profile', '巡护航线高程剖面，拖动或按方向键调整巡护位置')}
 </div>
 <div class="telemetry">
  <div><span>对地高度</span>${num('agl', 'm')}</div>
  <div><span>水平速度</span>${num('speed', 'km/h')}</div>
 </div>
 ${command('fast', '6×')}
</div>`;
const normalized = (h) => 1 - (h - 1.14) / 3.87;
const points = plan.samples.map((p, i) => [i / (plan.samples.length - 1), normalized(p.h)]);
const path = plan.samples.map((p, i) => [i / (plan.samples.length - 1), normalized(p.flight)]);
function draw(u, m) {
  graph(u, 'profile', ({ w, h, bar, stroke, dot, fade }) => {
    for (const y of [2, 3, 4]) bar(0, normalized(y), 1, 1 / h, '#e1eaf22e');
    stroke([[0, 1], ...points, [1, 1]], null, 0, fade(['#fffceaa6', '#afd1e23c']));
    stroke(points, '#f9f4dfce', 1);
    stroke(path, '#ff924d', 1.38);
    for (const p of plan.stations) dot(p.t, normalized(p.flight), 2.37, '#ffc183');
    bar(m.t, 0, 1.2 / w, 1, '#ffeecc');
    dot(m.t, normalized(m.flight), 3.74, '#f97821', '#fff9e3');
  });
}
function scrub(s, t) {
  s.spot = null;
  s.progress = clamp(t);
  s.route = true;
  s.paused = true;
  s.tour = false;
}
mapRoom({
  title: '雪线 · 雷尼尔山地巡护',
  name: 'RAINIER　 /　 AERIAL SURVEY',
  icon: 'mountain',
  logo: crest(
    '<path d="M2 39 17 13l5 8 6-12 18 30ZM11 24l5 2 3-3 4 3 5-8 4 6 6-1M9 39l7-9 5 2 5-4 9 11" stroke-width="2.4"/><circle cx="9" cy="10" r="3.6" fill="currentColor" stroke="none"/>',
  ),
  heading: `<b>46° 51′ N</b> <i></i> 北美　/　喀斯喀特山脉 <i></i> <b>121° 46′ W</b>`,
  leftName: '地形采样',
  rightName: '图层与航点',
  views: [
    ['南坡全景', 'mountain', 'SOUTH'],
    ['火山口', 'focus', 'CRATER'],
    ['冰川谷', 'wave', 'GLACIER'],
    ['伴飞', 'plane', 'CHASE'],
    ['地形图', 'layers', 'ATLAS'],
  ],
  initial: {
    snow: 2450,
    mode: 0,
    spot: null,
    progress: 0.168,
    fast: true,
    labels: true,
    route: true,
    contours: false,
    clouds: true,
    anchor: null,
  },
  controls: ['snow'],
  selectors: ['mode'],
  switches: ['clouds', 'labels', 'route', 'contours', 'fast'],
  left: readout,
  right: mode + stations,
  actions: profile,
  ground: '<div class="usgs">USGS　3DEP<br>垂直放大　1.18×</div>',
  center: (s) => [0.005, s.view === 3 ? 0.023 : 0.036],
  portrait: () => [0, 0.025],
  sample: plan.sample,
  create: (ctx) => create(ctx, dem, plan),
  init(u) {
    listenPlot(u, 'profile', (x) => scrub(u.s, x));
    plotKeys(u, 'profile', {
      max: 1000,
      step: 5,
      current: (s) => Math.round(s.progress * 1000),
      change: (s, v) => scrub(s, v / 1000),
      describe: (v) => ((v * plan.length) / 1000).toFixed(1) + ' 千米',
    });
    u.incline = u.$('#incline');
    u.ruler = u.$('#ruler');
  },
  animate(s, m, u, dt) {
    if (!s.paused)
      s.progress = mod(s.progress + (dt * m.speed * (s.fast ? scale : 1)) / (3600 * plan.length));
  },
  visit(s, from, to) {
    s.anchor = null;
    s.spot = null;
    if (to === 3) s.route = true;
  },
  act(s, k, v, u) {
    if (k === 'track') {
      const point = s.spot ?? plan.sample(s).point;
      u.go(2);
      s.spot = point;
      s.anchor = point;
    }
    // Changing the sample should leave the inspection camera where the user put it.
    if (k === 'measure' || k === 'unpick') s.tour = false;
    if (k === 'stop') {
      const target = plan.stations[v];
      u.go(2);
      s.route = true;
      s.spot = target;
      s.progress = target.t;
      s.anchor = target;
    }
    if (k === 'route' && !s.route && s.view === 3) u.go(0);
  },
  update(s, m, u) {
    if (u.root.dataset.modeMap !== String(s.mode)) u.root.dataset.modeMap = s.mode;
    const p = m.point,
      degree = (p.slope * Math.PI) / 180,
      dx = 4 + 54 * Math.cos(degree),
      dy = 30 - 29 * Math.sin(degree);
    u.incline.setAttribute('d', `M4 30H${dx}V${dy}Z`);
    u.ruler.setAttribute('d', `M4 30L${dx} ${dy}`);
    u.set({
      reading: p.name ?? (s.spot ? '地面采样' : '机下海拔'),
      elevation: alt(p.h),
      slope: p.slope.toFixed(1),
      latitude: p.lat.toFixed(4),
      longitude: Math.abs(p.lon).toFixed(4),
      distance: m.dist.toFixed(1),
      agl: alt(m.flight - m.h),
      speed: m.speed,
      low: legend[s.mode][0],
      high: legend[s.mode][1],
    });
    u.button('fast', s.fast ? '切换为原速' : '切换为六倍速', null, s.fast ? '6×' : '1×');
    u.choices('stop', plan.stations.indexOf(s.spot));
    draw(u, m);
  },
});

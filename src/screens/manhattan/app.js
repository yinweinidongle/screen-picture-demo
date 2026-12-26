/* SPDX-License-Identifier: MIT */
import bytes from '../../../assets/geo/manhattan.bin';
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
  scopeBox,
  scope,
  graph,
  listenPlot,
  plotKeys,
  clamp,
  mod,
  pad,
} from '../../shared/atlas/control.js';
import { decode, locate, freedomTower } from './geography.js';
import { sample, day, crossings } from './traffic.js';
import { create } from './scene.js';

const city = decode(bytes);
const format = (n) => n.toLocaleString('en-US');
const label = (t) => pad(Math.floor(t / 60) % 24) + ':' + pad(Math.floor(t % 60));
const layers = [
  ['实景', '建筑与路网', '低流量', '高流量'],
  ['压力', '通行压力', '畅通', '拥挤'],
  ['楼高', '屋顶高度', '0 m', '350 m +'],
];
const traffic = panel(
  `
 ${title('跨河车流', 'EAST RIVER')}
 <div class="traffic-total">${num('total', '辆 / h')} <div>${num('speed', 'km/h')}<label>平均车速</label></div></div>
 <div class="direction"><span>入岛 ${num('n')}</span><span>出岛 ${num('out')}</span></div>
 <div class="day-graph">${scopeBox('flowChart', '全天双向车流，拖动或使用方向键切换纽约当地模拟时刻')}</div>
 <div class="ticks"><span>00</span><span>06</span><span>12</span><span>18</span><span>24 h</span></div>
 <div class="clock-row"><span>${icon('sun')}纽约时间</span>${out('time')}${command('cycle', '推演', 'play')}</div>`,
  'volume',
);

const bridges = panel(
  `
 ${title('桥梁通行', '辆 / h')}
 <div class="bridges">${crossings
   .map(
     (b, i) => `<button class="bridge" data-act="crossing:${i}" aria-label="定位${b.name}">
 <span class="row-number">0${i + 1}</span>
 <span class="name">${b.name}</span>
 ${num('cross' + i)}
 <span class="track"><i></i></span><span class="slow">${out('speed' + i)} km/h</span>
 ${icon('next')}
 </button>`,
   )
   .join('')}</div>`,
  'passages',
);
const probe = panel(
  `
 ${title('建筑探查', out('code'))}
 <div class="inset">${scopeBox('overview', '曼哈顿下城岸线、道路、所选建筑和观察方向')}</div>
 <div class="probe-header"><div><p>屋顶高度</p>${num('height', 'm')}</div>${command('focus', '聚焦', 'focus')}</div>
 <div class="coordinates">${out('coords')}</div>`,
  'probe',
);
const filters = panel(
  `
 ${title('地图图层', 'LAYERS')}
 ${choice(
   'layer',
   layers.map((a) => a[0]),
 )}
 <div class="spectrum">${out('lo')}<i></i>${out('hi')}</div>
 ${toggler('vehicles', '道路车流', 'route')}
 ${toggler('routes', '跨河流向', 'orbit')}
 ${toggler('labels', '地标标注', 'tower')}`,
  'plates',
);

const plan = new Path2D(),
  network = new Path2D();
function strokePath(path, pts) {
  for (const [j, [x, z]] of pts.entries())
    if (j) path.lineTo(x, z);
    else path.moveTo(x, z);
}
for (const land of city.land)
  for (const ring of land) {
    strokePath(plan, ring);
    plan.closePath();
  }
for (const street of city.streets) if (street.grade >= 1) strokePath(network, street.points);
function drawPlan(u, b, s) {
  scope(u, 'overview', (g, w, h) => {
    const scale = Math.min(w / 43, h / 26);
    g.save();
    g.translate(w * 0.46, h * 0.51);
    g.scale(scale, scale);
    // Keep a selected peripheral building visible on the north-up locator.
    g.translate(-clamp(b.x, -10, 20) * 0.76, -clamp(b.z, -22, 19) * 0.76);
    g.fillStyle = '#154153';
    g.fill(plan, 'evenodd');
    g.strokeStyle = '#3c7c88';
    g.lineWidth = 0.88 / scale;
    g.stroke(plan);
    g.strokeStyle = '#92e3ef36';
    g.lineWidth = 0.53 / scale;
    g.stroke(network);
    for (const c of crossings) {
      g.strokeStyle = '#f9c170';
      g.lineWidth = 0.84 / scale;
      g.beginPath();
      g.moveTo(...c.start);
      g.lineTo(...c.end);
      g.stroke();
    }
    g.translate(b.x, b.z);
    g.rotate(((s.bearing ?? 0) * Math.PI) / 180);
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, (h * 0.31) / scale, -2.16, -0.98);
    g.fillStyle = '#b1ffff33';
    g.fill();
    g.beginPath();
    g.arc(0, 0, 4.7 / scale, 0, Math.PI * 2);
    g.fillStyle = '#f4ae51';
    g.fill();
    g.lineWidth = 1.6 / scale;
    g.strokeStyle = 'white';
    g.stroke();
    g.restore();
  });
}
const scaleY = Math.max(...day.map((m) => Math.max(m.n, m.out))) * 1.06;
const values = ['n', 'out'].map((k) => day.map((p, i) => [i / 96, 1 - p[k] / scaleY]));
function drawTraffic(u, s, m) {
  graph(u, 'flowChart', ({ stroke, bar, dot, fade, w, h }) => {
    for (let i = 0; i <= 4; i++) {
      bar(i / 4, 0, 1 / w, 1, '#92ecff20');
      bar(0, i / 4, 1, 1 / h, '#92ecff1f');
    }
    const pos = s.minute / 1440;
    bar(pos, 0, 1.2 / w, 1, '#f3ffffc4');
    for (const [i, k] of ['n', 'out'].entries()) {
      const c = i === 0 ? '#62f4e4' : '#ffae61';
      stroke([[0, 1], ...values[i], [1, 1]], null, 0, fade([c + '58', c + '05']));
      stroke(values[i], c, 1.52);
      dot(pos, 1 - m[k] / scaleY, Math.max(2.6, w * 0.013), c, '#f2ffff');
    }
  });
}
function setTime(s, t) {
  s.minute = clamp(Math.round(t), 0, 1439);
  s.tour = false;
  s.cycle = false;
}

mapRoom({
  title: '夜脉 · 曼哈顿交通孪生',
  name: 'MANHATTAN　 /　 MOBILITY',
  icon: 'route',
  logo: crest(
    '<path d="M3 37h42M4 40h40M10 36V12h5v24M33 36V12h5v24M10 15 3 27m12-12q9 25 18 0m5 0 7 12M19 24v11m10-11v11M24 28v7M6 25v10m36-10v10" stroke-width="2.4"/><circle cx="24" cy="11" r="3" fill="currentColor" stroke="none"/>',
  ),
  heading: `<i></i><span>下城路网</span><b>/</b> NYC　·　40° 43′ N <i></i>`,
  leftName: '交通分析',
  rightName: '地图图层',
  views: [
    ['下城全景', 'globe', 'DOWNTOWN'],
    ['天际线', 'tower', 'SKYLINE'],
    ['布鲁克林桥', 'route', 'BROOKLYN'],
    ['东河', 'ship', 'EAST RIVER'],
    ['俯瞰', 'layers', 'OVERHEAD'],
  ],
  initial: {
    minute: 1130,
    cycle: false,
    vehicles: true,
    labels: true,
    routes: true,
    selected: city.landmark.index,
    marked: false,
    focused: false,
    layer: 0,
    crossing: -1,
  },
  selectors: ['layer'],
  switches: ['vehicles', 'labels', 'routes', 'cycle'],
  left: traffic + bridges,
  right: probe + filters,
  ground: '<div class="gesture">点选楼宇<br>拖动旋转</div>',
  sample,
  create: (ctx) => create(ctx, city),
  center: () => [0, -0.055],
  time: (s) => s.minute * 60,
  init(u) {
    u.rows = Array.from(u.root.querySelectorAll('.bridge .track i'));
    listenPlot(u, 'flowChart', (x) => setTime(u.s, x * 1440));
    plotKeys(u, 'flowChart', {
      min: 0,
      max: 1439,
      step: 15,
      current: (s) => Math.floor(s.minute),
      change: setTime,
      describe: label,
    });
  },
  animate(s, m, u, dt) {
    if (s.cycle && !s.paused) s.minute = mod(s.minute + dt * 47, 1440);
  },
  visit(s, _from, to) {
    s.focused = false;
    s.marked = false;
    s.crossing = to === 2 ? 0 : -1;
  },
  act(s, k, v, u) {
    if (k === 'cycle' && s.cycle) {
      s.tour = false;
      s.paused = false;
    }
    if (k === 'crossing') {
      u.go(v === 0 ? 2 : 3);
      s.crossing = v;
    }
    if (k === 'building') {
      if (s.focused) {
        u.go(1);
        s.focused = true;
      }
      s.selected = v;
      s.marked = true;
      s.tour = false;
    }
    if (k === 'clear') {
      s.marked = false;
    }
    if (k === 'focus') {
      u.go(1);
      s.marked = true;
      s.focused = true;
    }
  },
  update(s, m, u) {
    const b = city.buildings[s.selected],
      [x, z] = locate(b.x, b.z);
    if (u.root.dataset.layer !== String(s.layer)) u.root.dataset.layer = s.layer;
    u.button(
      'cycle',
      s.cycle ? '停止推演' : '全天推演',
      s.cycle ? 'pause' : 'play',
      s.cycle ? '停止' : '推演',
    );
    u.choices('crossing', s.crossing);
    u.set({
      time: label(s.minute),
      total: format(m.total),
      speed: m.speed.toFixed(1),
      n: format(m.n),
      out: format(m.out),
      code: b.id === freedomTower ? 'ONE WTC' : '#' + b.id,
      height: b.height.toFixed(1),
      coords: `${z.toFixed(4)}° N　${Math.abs(x).toFixed(4)}° W`,
      lo: layers[s.layer][2],
      hi: layers[s.layer][3],
    });
    for (const [i, bridge] of m.bridges.entries()) {
      const fill = u.rows[i];
      fill.style.width = bridge.pressure * 100 + '%';
      fill.style.backgroundColor =
        bridge.pressure > 0.89 ? '#ff895e' : bridge.pressure > 0.73 ? '#ffc578' : '#5ce8d8';
      u.set({ ['speed' + i]: bridge.speed, ['cross' + i]: format(bridge.total) });
    }
    drawTraffic(u, s, m);
    drawPlan(u, b, s);
  },
});

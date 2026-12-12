/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import {
  icon,
  button,
  panel,
  metrics,
  segments,
  trend,
  plot,
  rail,
  num,
  out,
} from '../../shared/voyage/widgets.js';
import { clock, pad, mod } from '../../shared/voyage/math.js';
import { create } from './scene.js';
import { length, cycle, blocks, filled, slots, phases, crane } from './voyage.js';

const logo = `<svg viewBox="0 0 52 52" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-linejoin="round" stroke-width="3"><path d="M6 29v-8l20-7 20 7v8L26 40Zm20-15v26m-17-6 17 9 17-9M15 18V9h22v9"/><path d="M20 9V5h12v4M6 43q6 6 12 1t12 0 16-1"/></g><path fill="currentColor" d="M10 24l12-4v13l-12-6Zm20-4 12 4v3l-12 6Z"/></svg>`;
const cranes = ['01', '02', '03']
  .map(
    (n, i) =>
      `<button data-act="crane:${i}">${icon('crane')}<span>STS-${n}</span><i></i>${out('motion' + i)}${num('hoist' + i, 'm')}</button>`,
  )
  .join('');
const zones = blocks.map(
  (b, i) =>
    `<button data-act="zone:${i}" title="${i < 16 ? 'A' : 'B'}${pad((i % 16) + 1)} · ${b.filled}/${b.slots}" style="--bin:${b.filled / b.slots > 0.8 ? '#ff8e55' : b.filled / b.slots > 0.62 ? '#f4c869' : '#4cdfc2'};--fill:${(100 * b.filled) / b.slots}%">${pad((i % 16) + 1)}</button>`,
);
const phasesUI = phases
  .map((phase, i) => `<button data-act="step:${i}"><em>${pad(i + 1)}</em>${phase[1]}</button>`)
  .join('');
const left =
  panel(
    '港口吞吐量',
    '',
    `
 <div class="number-line">${num('throughput', 'TEU')}<span>${out('compare')}</span></div>
 ${trend('traffic', '吞吐量 TEU')}
 ${metrics([
   ['进口重箱', 'inbound', 'TEU'],
   ['出口重箱', 'outbound', 'TEU'],
   ['空箱', 'empty', 'TEU'],
 ])}`,
    segments('range', ['当日', '近七日']),
    'volume',
  ) +
  panel(
    '泊位作业',
    'BERTH 02',
    `<button class="ship-link" data-act="view:1">${icon('ship', 36)}<span>远星号<small>ORION / 782</small></span><b>靠泊中</b>${icon('next', 15)}</button>
 <div class="bar-meta"><label>装卸进度</label>${num('fraction', '%')}</div><div class="bar"><i></i></div>
 ${metrics([
   ['计划箱量', 'plan', 'TEU'],
   ['已完成', 'done', 'TEU'],
   ['剩余', 'todo', 'TEU'],
 ])}`,
    '',
    'berth',
  ) +
  panel(
    '岸桥机组',
    'QUAY CRANE',
    `<div class="list-label"><span>设备编号</span><span>当前动作</span><span>吊具高度</span></div><div class="equipment">${cranes}</div>`,
    '',
    'cranes',
  );
const right =
  panel(
    '单箱追踪',
    'TRACKING',
    `<div class="id-tag">${icon('box', 26)} TC 9018 <span>40′ HC</span></div>
 <div class="phase-banner"><i></i>${out('step')}${num('weight', 't')}</div>
 <div class="sequence">${phasesUI}</div><div class="seek">${rail('progress', 0, length - 0.05, 0.05, '装卸流程')}<div><span>${out('elapsed')}</span><span>01:56</span></div></div>`,
    '',
    'tracking',
  ) +
  panel(
    '水平运输',
    'AGV / 07',
    `<button data-act="view:3" class="truck-link">${icon('truck', 34)}<b>${out('vehicle')}</b><span>${out('track')}</span>${icon('next', 14)}</button>
 ${metrics([
   ['车速', 'speed', 'km/h'],
   ['电量', 'battery', '%'],
   ['本班运输', 'trips', '次'],
 ])}`,
    '',
    'agvs',
  ) +
  panel(
    '堆场占用',
    '',
    `<div class="stock">${out('zoneName')} ${num('occupancy', '%')} <label>${out('stock')}</label></div><div class="baymap"><span>A</span><div>${zones.slice(0, 16).join('')}</div><span>B</span><div>${zones.slice(16).join('')}</div></div>
 <div class="legend"><span>≤ 62%</span><span>62 – 80%</span><span>＞ 80%</span></div>`,
    button('heat', 'layers', '堆场热力图', '热力图'),
    'stockpile',
  );
const hours = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const sums = [798, 928, 1091, 973, 1274, 1189, 1032, 896, 1234, 1380, 1176, 1285, 1535, 1280];
const weeks = [16982, 15713, 19320, 17044, 18172, 17274];
const sum = (a) => a.reduce((n, m) => n + m, 0);
const sep = (n) => n.toLocaleString('en-US');
let period = '';
function update(s, m, ui) {
  const turns = Math.floor(s.t / length),
    count = 1624 + turns * 2;
  const throughput = [...sums];
  throughput[throughput.length - 1] += turns * 2;
  const all = sum(throughput) + (s.range ? sum(weeks) : 0);
  const inbound = Math.round(all * 0.431),
    outbound = Math.round(all * 0.478);
  const plan = 2400;
  const f = (100 * (count % plan)) / plan;
  const zone = s.zone < 0 ? { filled, slots } : blocks[s.zone];
  ui.set({
    throughput: sep(all),
    compare: s.range ? '周环比  +4.6%' : '日同比  +6.8%',
    inbound: sep(inbound),
    outbound: sep(outbound),
    empty: sep(all - inbound - outbound),
    fraction: f.toFixed(1),
    plan: sep(plan),
    done: sep(count % plan),
    todo: sep(plan - (count % plan)),
    step: phases[m.p][1],
    weight: '27.6',
    elapsed: clock(m.t).slice(3),
    speed: (m.speed * 3.6).toFixed(1),
    battery: Math.round(89 - m.t * 0.032),
    trips: 32 + turns + (m.t >= 76 ? 1 : 0),
    vehicle: m.speed > 0.05 ? '行驶中' : m.t < 43 ? '接箱等待' : '交付等待',
    track: m.t < 43 ? '02 泊位' : m.t < 77 ? '前往 A11' : '返回码头',
    zoneName: s.zone < 0 ? '全港' : (s.zone > 15 ? 'B' : 'A') + pad((s.zone % 16) + 1),
    occupancy: ((100 * zone.filled) / zone.slots).toFixed(1),
    stock: sep(zone.filled) + ' / ' + sep(zone.slots) + ' 箱位',
  });
  ui.$('.bar i').style.width = f + '%';
  ui.range('progress', m.t);
  for (let i = 0; i < 3; i++) {
    const t = mod(m.t + [36, 0, 81][i], length);
    ui.text('hoist' + i, crane(t).y.toFixed(1));
    ui.text(
      'motion' + i,
      t < 5
        ? '锁定'
        : t < 13
          ? '起升'
          : t < 27
            ? '横移'
            : t < 41
              ? '交付'
              : t < 52
                ? '提钩'
                : t < 72
                  ? '回程'
                  : '待机',
    );
  }
  ui.choices('crane', s.view === 2 ? s.crane : -1);
  ui.choices('range', s.range);
  ui.choices('step', m.p);
  ui.choices('zone', s.zone);
  ui.pressed('heat', s.heat && s.view === 4);
  ui.button(
    'night',
    s.night ? '切换黄昏' : '切换夜景',
    s.night ? 'sun' : 'moon',
    s.night ? '黄昏' : '夜景',
  );
  if (period !== s.range + '-' + turns) {
    period = s.range + '-' + turns;
    plot(ui.root, 'traffic', s.range ? [...weeks, sum(throughput)] : throughput, {
      unit: 'TEU',
      bars: true,
      ticks: s.range
        ? ['前六日', '前四日', '前两日', '今日']
        : ['05:00', '09:00', '13:00', '18:00'],
      labels: s.range
        ? ['前六日', '前五日', '前四日', '前三日', '前两日', '昨日', '今日']
        : hours.map((h) => pad(h) + ':00'),
    });
  }
}
boot({
  title: '潮汐港 · 无人码头调度中心',
  name: 'TIDEPORT   /   AUTOMATED TERMINAL',
  icon: 'ship',
  logo,
  heading:
    '<div class="region"><i></i>东港作业区 <span>02</span><em></em>潮位 2.6 m<em></em>东南风 4.8 m/s</div>',
  tools: button('night', 'moon', '切换夜景', '夜景'),
  left,
  right,
  views: [
    ['全港总览', 'layers'],
    ['船舶近景', 'ship'],
    ['吊装跟随', 'crane'],
    ['无人运输', 'truck'],
    ['堆场俯瞰', 'grid'],
  ],
  leftName: '港口作业',
  rightName: '单箱追踪',
  initial: { crane: 1, night: false, range: 0, heat: false, zone: -1 },
  start: 16,
  epoch: 66545,
  create,
  update,
  sample: (s) => cycle(s.t),
  act(s, key, v, ui) {
    if (key === 'range') s.range = +v;
    if (key === 'night') s.night = !s.night;
    if (key === 'zone') {
      const next = s.zone === +v ? -1 : +v;
      ui.go(4);
      s.zone = next;
    }
    if (key === 'crane') {
      ui.go(2);
      s.crane = +v;
    }
    if (key === 'heat') {
      s.heat = s.view !== 4 || !s.heat;
      ui.go(4);
    }
    if (key === 'step') {
      s.t = Math.floor(s.t / length) * length + phases[+v][0] + 0.08;
      ui.go(2);
    }
  },
  visit(s) {
    s.zone = -1;
    s.crane = 1;
  },
  input(s, k, v) {
    if (k === 'progress') {
      s.t = Math.floor(s.t / length) * length + v;
      s.paused = true;
    }
  },
});

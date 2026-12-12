/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import {
  panel,
  metrics,
  trend,
  plot,
  gauge,
  num,
  out,
  rail,
  segments,
  button,
  icon,
} from '../../shared/voyage/widgets.js';
import { compute, name, profiles, modules } from './telemetry.js';
import { create } from './scene.js';
const logo = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M5 6H45L37 15H18L15 20H33L25 29H11L5 42H-4L11 13H2Z"/><path fill="currentColor" opacity=".65" d="M32 26h12L29 42H16Z"/></svg>`;
const heading = `<div class="band"><span>算力集群 04</span><span>GPU <b>10,240</b></span><span>机柜 <b>128</b></span></div>`;
const rackKeys = Array.from(
  { length: modules },
  (_, i) =>
    `<button data-act="rack:${i}" title="机柜 ${name(i)}" aria-label="机柜 ${name(i)}">${name(i)}</button>`,
).join('');
const left =
  panel(
    '集群算力',
    'FP16',
    `<div class="big-stat">${num('flops', 'PFLOPS')}<i></i></div>
 ${metrics([
   ['GPU 利用率', 'usage', '%'],
   ['网络吞吐', 'bw', 'Tb/s'],
 ])}
 <div class="plot-name"><span>GPU 负载</span><span>IT 功率占比</span></div>
 ${trend('ripple', '负载及IT 功率占比')}`,
    '',
    'compute',
  ) +
  panel(
    '机柜热分布',
    '04 / 32',
    `<div class="rack-matrix">${rackKeys}</div>
 <div class="legend"><span>26°C</span><i></i><span>90°C</span></div>
 <div class="rack-meta"><span>${out('name')} · 机柜</span>${num('rackUsage', '%')}${num('rackTemp', '°C')}</div>
 <button class="drill" data-act="view:2">查看服务器结构 ${icon('next', 14)}</button>`,
    '',
    'rack-panel',
  );
const right =
  panel(
    '能效分析',
    'PUE',
    `<div class="energy">${gauge('pue', '电能使用效率', '')}<div>${metrics([
      ['全站功率', 'power', 'MW'],
      ['单厅 IT 负载', 'it', 'kW'],
    ])}</div></div>
 <div class="allocation"><i></i><i></i><i></i></div><div class="shares"><span>计算</span><span>水泵</span><span>辅助</span></div>`,
    '',
    'power',
  ) +
  panel(
    '液冷调度',
    'CDU 04',
    `<div class="cycle">${icon('drop', 26)}<div><label>供水</label>${num('supply', '°C')}</div><div class="pipe"></div><div><label>回水</label>${num('ret', '°C')}</div></div>
 ${segments(
   'profile',
   profiles.map((p) => p.label),
 )}
 ${[
   ['load', '计算负载', 5, 100, '%'],
   ['flow', '循环流量', 52, 245, 'm³/h'],
   ['feed', '供水设定', 17, 32, '°C'],
 ]
   .map(
     ([k, title, lo, hi, unit]) =>
       `<label class="knob"><span>${title}${num(k, unit)}</span>${rail(k, lo, hi, 1, title)}</label>`,
   )
   .join('')}
 <button data-act="boost" class="boost">${icon('wind', 18)}${out('advice')}${icon('next', 14)}</button>`,
    '',
    'cooling',
  );
const actions = `<div class="inspect"><span>${out('part')}</span>${rail('peel', 0, 100, 1, '拆解进度')}${button('peel', '', '切换拆解', '合拢')}</div><div class="trace-legend"><i></i>供水管路<i></i>回水管路<i></i>数据光纤</div>`;
let tick = '';
function update(s, m, ui) {
  const hot = m.hot > 76,
    warm = m.hot > 66;
  ui.root.dataset.state = hot ? 'hot' : warm ? 'warm' : 'normal';
  ui.set({
    usage: m.used.toFixed(1),
    flops: m.flops.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ','),
    bw: m.bandwidth.toFixed(1),
    pue: m.pue.toFixed(2),
    power: (m.facility / 1000).toFixed(2),
    it: m.total.toFixed(0),
    load: s.load,
    flow: s.flow,
    feed: s.feed,
    supply: m.supply.toFixed(1),
    ret: m.ret.toFixed(1),
    name: name(s.rack),
    rackUsage: m.active.u.toFixed(1),
    rackTemp: m.active.junction.toFixed(1),
    part: s.view === 3 ? '芯片封装' : '机箱拆解',
    advice:
      (hot ? '高温提示 · ' : warm ? '温升关注 · ' : '') +
      (s.flow < 220 ? '增强冷却' : '恢复标准流量'),
  });
  ui.arc('pue', (m.pue - 1) / 0.5);
  ui.choices(
    'profile',
    profiles.findIndex((p) => p.load === s.load && p.flow === s.flow),
  );
  ui.choices('rack', s.rack);
  ui.range('load', s.load);
  ui.range('flow', s.flow);
  ui.range('feed', s.feed);
  ui.range('peel', s.opening);
  ui.button('peel', '切换拆解', null, s.opening > 50 ? '合拢' : '展开');
  const id = [Math.floor(s.t / 2), s.load, s.flow, s.feed, s.rack].join('/');
  if (tick === id) return;
  tick = id;
  const hist = Array.from({ length: 36 }, (_, i) => compute({ ...s, t: s.t + (i - 35) * 2 }));
  const flow = hist.map((v) => +((v.split[0] / 1620) * 100).toFixed(1));
  plot(
    ui.root,
    'ripple',
    hist.map((m) => +m.used.toFixed(1)),
    {
      second: flow,
      max: 105,
      unit: '%',
      labels: hist.map((_, i) => 70 - 2 * i + 's'),
      names: ['GPU ', 'IT '],
      ticks: ['−70 s', '−50 s', '−30 s', '−10 s', '现在'],
    },
  );
  ui.root.querySelectorAll('.rack-matrix button').forEach((el, i) => {
    const val = m.row[i].junction;
    const hue = val < 47 ? 187 : val < 61 ? 102 : val < 69 ? 65 : val < 76 ? 41 : 9;
    el.style.setProperty('--rack', 'hsl(' + hue + 'deg 91% 64%)');
    el.title = name(i) + ' · ' + val.toFixed(1) + ' °C';
  });
  ui.root.querySelectorAll('.allocation i').forEach((el, i) => (el.style.flexGrow = m.split[i]));
}
boot({
  title: '澈算 · AI 智算中心',
  name: 'FLUX   /   COMPUTE INFRASTRUCTURE',
  icon: 'chip',
  logo,
  heading,
  left,
  right,
  actions,
  epoch: 47404,
  tools: button('standard', 'reset', '恢复默认参数', '复位'),
  views: [
    ['机房总览', 'layers'],
    ['冷通道', 'rack'],
    ['服务器', 'layers'],
    ['芯片封装', 'chip'],
    ['热场分布', 'gauge'],
  ],
  leftName: '综合算力',
  rightName: '液冷调度',
  initial: { rack: 20, load: 86, flow: 172, feed: 21, opening: 100 },
  sample: compute,
  create,
  update,
  act(s, key, value, ui) {
    if (key === 'profile') {
      const { load, flow } = profiles[+value];
      s.load = load;
      s.flow = flow;
    }
    if (key === 'rack') {
      s.rack = +value;
      s.drawer = '';
      if (s.view === 2 || s.view === 3) ui.go(0);
    }
    if (key === 'boost') s.flow = s.flow >= 220 ? 172 : 231;
    if (key === 'standard') {
      Object.assign(s, { load: 86, flow: 172, feed: 21, opening: 100, rack: 20 });
      ui.go(0);
    }
    if (key === 'peel') s.opening = s.opening > 50 ? 0 : 100;
  },
  input(s, id, value) {
    if (id === 'peel') s.opening = value;
    else if (['feed', 'flow', 'load'].includes(id)) s[id] = value;
  },
});

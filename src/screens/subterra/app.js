/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import {
  icon,
  button,
  rail,
  out,
  num,
  plot,
  trend,
  gauge,
  metrics,
} from '../../shared/voyage/widgets.js';
import { clock, pad } from '../../shared/voyage/math.js';
import { sample, types, branches, network } from './network.js';
import { create } from './scene.js';
const title = (name, en) => `<h2>${name}<small>${en}</small></h2>`;
const logo = `<svg viewBox="0 0 42 42" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M3 25V8h9v13m6 0V2h7v19M31 21V11h8v15M2 29h24v8h13M2 37h15v-4M32 29h8"/><circle cx="17" cy="37" r="3"/></svg>`;
const heading = `<div class="blocks">${icon('layers')} 新港示范区 &nbsp; / &nbsp; 04 分区</div>`;
const left = `<section class="catalog">${title('地下管网', 'UTILITIES')}<div class="net-select">
${types.map(([label, en, color], k) => `<button style="--tone:#${color.toString(16)}" data-act="system:${k}">${icon(['drop', 'power', 'wave'][k])}<div><b>${label}</b><small>${en}</small></div>${num('flow' + k, 'm³/h')}</button>`).join('')}</div>
<div class="tag"><label>街区抬升</label>${num('lift', 'm')}</div>${rail('lift', 0, 12, 0.1, '街区抬升距离')}</section>
<section class="pump">${title('供水泵房', 'PUMP')}
<div class="motors">${[1, 2, 3].map((i) => `<button data-act="view:3" aria-label="查看泵房 P0${i}"><svg viewBox="-25 -25 50 50"><circle r="23" stroke="currentColor" fill="none" stroke-width="1.1" stroke-dasharray="2 2"/><g>${[0, 1, 2, 3, 4, 5].map((j) => `<path transform="rotate(${j * 60})" d="M3-5 Q-8-11-6-18 Q1-21 7-17 Q0-13 4-5Z" fill="currentColor"/>`).join('')}</g><circle r="3" fill="currentColor"/></svg>P0${i}<small>${out('on' + i)}</small></button>`).join('')}</div>
${metrics([
  ['运行转速', 'rpm', 'rpm'],
  ['运行台数', 'pump', '/ 3'],
])}
<div class="tag"><label>供水需求</label>${num('demand', '%')}</div>${rail('demand', 45, 155, 1, '供水需求比例')}</section>`;
const right = `<section class="branch">${title('分区流量', 'FLOW')}
<div class="volume"><b>${out('kind')}</b>${num('total', 'm³/h')}</div>
<div class="distribution">${branches.map(([x, name], i) => `<button data-act="zone:${i}"><span>${name}</span><i><b></b></i>${num('zone' + i)}</button>`).join('')}</div>
${trend('flow24', '流量')}
</section>
<section class="storage">${title('雨水调蓄', 'STORAGE')}
<button class="tank" data-act="view:4">${gauge('ratio', '蓄水率', '%')}<div><label>蓄水量</label>${num('tank', 'm³')}<label>雨强</label>${num('intensity', 'mm/h')}</div></button>
<div class="tag"><label>降雨峰值</label>${num('rain', 'mm/h')}</div>${rail('rain', 0, 100, 1, '降雨强度峰值')}</section>`;
const actions = `<div class="dayline">${icon('sun')}<span>${out('hour')}</span>${rail('hour', 0, 23.99, 0.01, '日内流量曲线回放')}<span>24:00</span>${icon('moon')}</div>`;
function update(s, m, ui) {
  ui.set({
    lift: s.lift.toFixed(1),
    hour: clock(m.hour * 3600).slice(0, 5),
    pump: m.pump,
    rpm: m.rpm,
    kind: types[s.selected][0],
    demand: s.demand,
    total: m.total.toFixed(1),
    ratio: Math.round(m.storage * 100),
    tank: Math.round(m.storage * 1600),
    intensity: m.intensity.toFixed(1),
    rain: s.rain,
  });
  ui.range('hour', m.hour);
  for (const input of ['lift', 'demand', 'rain']) ui.range(input, s[input]);
  ui.arc('ratio', m.storage);
  const motors = ui.$('.motors').children;
  m.gross.forEach((v, i) => {
    const on = i < m.pump;
    ui.text('flow' + i, Math.round(v));
    ui.text('on' + (i + 1), on ? '运行' : '待机');
    motors[i].dataset.active = on;
    if (on)
      motors[i].querySelector('g').setAttribute('transform', 'rotate(' + ((s.t * 122) % 360) + ')');
  });
  for (const [k, share] of m.ratios.entries()) {
    ui.text('zone' + k, m.rates[s.selected][k].toFixed(1));
    ui.$('.distribution').children[k].querySelector('b').style.width = share * 210 + '%';
  }
  ui.choices('system', s.selected);
  ui.choices('zone', s.zone);
  const c = ui.$('#flow24');
  const id = s.selected + ' ' + s.demand + ' ' + s.rain;
  if (c.dataset.values !== id) {
    c.dataset.values = id;
    const f = Array.from({ length: 24 }, (_, i) =>
      Math.round(network(i, s.demand, s.rain).gross[s.selected]),
    );
    plot(ui.root, 'flow24', f, {
      unit: 'm³/h',
      labels: f.map((_, i) => pad(i) + ':00'),
      ticks: ['00', '06', '12', '18', '23 时'],
      color: '#' + types[s.selected][2].toString(16),
    });
  }
}
function select(s, ui, view) {
  const drawer = s.drawer;
  if (view !== s.view) ui.go(view);
  s.drawer = drawer;
}
boot({
  title: '城脉 · 地下管网',
  name: 'SUBTERRA   /   UTILITY NETWORK',
  logo,
  heading,
  left,
  right,
  actions,
  icon: 'layers',
  time: (s, m) => m.hour * 3600,
  leftName: '管网控制',
  rightName: '分区流量',
  initial: { selected: 0, zone: 2, offset: 9.14, lift: 3.4, demand: 100, rain: 43 },
  create,
  update,
  sample,
  views: [
    ['地上地下', 'layers'],
    ['街区全景', 'tower'],
    ['管线追踪', 'route'],
    ['泵房巡查', 'gauge'],
    ['雨水调蓄', 'drop'],
  ],
  act(s, k, v, ui) {
    if (k === 'system') {
      s.selected = +v;
      ui.go(2);
    }
    if (k === 'zone') {
      s.zone = +v;
      ui.go(2);
    }
    if (k === 'pipe') {
      s.selected = Math.floor(+v / 4);
      s.zone = +v % 4;
      ui.go(2);
    }
  },
  input(s, k, v, ui) {
    if (k === 'hour') s.offset = v - s.t * 0.041;
    else s[k] = v;
    if (k === 'demand') select(s, ui, 3);
    if (k === 'rain') select(s, ui, 4);
    if (k === 'lift') select(s, ui, 0);
  },
});

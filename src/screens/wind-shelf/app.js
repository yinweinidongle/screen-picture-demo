/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { icon, button, rail, out, num, metrics, trend, plot } from '../../shared/voyage/widgets.js';
import { sample, units, output, curve } from './forecast.js';
import { create } from './scene.js';
import { pad } from '../../shared/voyage/math.js';
const h = (name, key) => `<h2>${name}<small>${key}</small></h2>`;
const logo = `<svg viewBox="0 0 42 42" stroke="currentColor" fill="none"><g transform="translate(20,19)">${[0, 1, 2].map((i) => `<path transform="rotate(${i * 120})" fill="currentColor" d="M0-3Q-3-10 3-18L2-5Z"/>`).join('')}<circle r="2.6" stroke-width="2"/></g><path d="M20 22v14M4 34q3-3 8 0m12 0q5 3 12 0M6 38q4-3 12 0t18 0" stroke-width="1.7"/></svg>`;
const heading = `<div class="status"><i></i>北湾海域 <b>/</b> 01 号风场</div>`;
const left = `<section class="field-data">${h('场站出力', 'GENERATION')}
<div class="total">${num('power', 'MW')}<label>全场功率</label></div>
<div class="line"><i></i></div>
<div class="stat"><span>额定装机 124 MW</span><span>${out('share')} %</span></div>
${metrics([
  ['并网机组', 'online', '/ 20'],
  ['送出功率', 'export', 'MW'],
])}
${trend('each', '各机组有功功率')}</section>
<section class="weather">${h('海上来流', 'INFLOW')}
<div class="wind">
<svg viewBox="-51 -51 102 102" aria-hidden="true">
<circle r="46" stroke="currentColor" fill="none" stroke-width="3" stroke-dasharray=".92 3.1"/>
<circle r="37" stroke="#b7dbd769" fill="none"/><path d="M0-34v68M-34 0h68" stroke="#aacdcc57" stroke-dasharray="3 3"/>
<g id="bearing"><path d="M0 42-6 2l6 4 6-4Z" fill="#ffdb8c"/><path d="M0-41-6-1l6-4 6 4Z" fill="#a3faff"/></g>
<circle r="3" fill="white"/></svg>
<div><label>轮毂平均来流</label>${num('gust', 'm/s')} <span>${out('direction')}°</span></div></div>
<div class="tune"><label>基准风速</label>${num('speed', 'm/s')}</div>${rail('speed', 0, 28, 0.1, '基准风速')}
<div class="tune"><label>来流方位</label>${num('direction', '°')}</div>${rail('direction', 0, 359, 1, '来流方位')}</section>`;
const field = `<div class="unit-grid">${[...units].map((m, i) => `<button data-act="unit:${i}" style="grid-column:${m.col + 1};grid-row:${4 - m.row}" aria-label="选择风机 ${i + 1}"><i></i>${pad(i + 1)}</button>`).join('')}</div>`;
const right = `<section class="turbines">${h('机组阵列', 'WT / 20')}${field}<div class="stat keymap"><span>并网</span><span>待机</span><span>已选</span></div></section>
<section class="individual">${h('单机监测', 'TURBINE')}<div class="locate"><b>${out('name')}</b><em>${out('state')}</em></div>
${metrics([
  ['功率', 'mw', 'MW'],
  ['转速', 'rpm', 'rpm'],
])}
<div class="curve-label">功率曲线 <span>MW</span></div>
<div class="machine-curve">${trend('characteristic', '单机有功功率')}<i></i></div>
<div class="stat"><span>入风 ${out('local')} m/s</span><span>尾流损失 ${out('loss')} %</span></div>
<div class="controls">${button('isolate', 'power', '模拟机组启停', '单机停机')}${button('lines', 'wind', '切换尾流示踪', '尾流示踪')}</div></section>`;
const ground = `<div class="sea-tag">${out('note')}</div>`;
function update(s, m, ui) {
  const a = m.current;
  ui.set({
    power: m.power.toFixed(2),
    share: (m.factor * 100).toFixed(1),
    online: m.active,
    export: m.exported.toFixed(1),
    gust: m.gust.toFixed(1),
    speed: s.speed.toFixed(1),
    direction: pad(s.direction, 3),
    name: a.name,
    state: a.stopped ? '已停机' : a.rpm ? '并网发电' : '待机',
    mw: a.power.toFixed(2),
    rpm: a.rpm.toFixed(1),
    local: a.v.toFixed(1),
    loss: (a.loss * 100).toFixed(1),
    note:
      s.view === 3
        ? '海床剖视　/　5 组集电回路'
        : s.view === 2
          ? a.name + '　·　机舱近景'
          : s.view === 1
            ? '尾流示意　/　' + m.active + ' 台发电中'
            : '',
  });
  ui.$('.line i').style.width = m.factor * 100 + '%';
  ui.$('#bearing').setAttribute('transform', 'rotate(' + -s.direction + ')');
  ui.$('.machine-curve>i').style.left = 1 + Math.min(1, a.v / 28) * 97 + '%';
  ui.choices('unit', s.selected);
  ui.pressed('lines', s.lines || s.view === 1);
  ui.button(
    'night',
    s.night ? '切换日间' : '切换夜景',
    s.night ? 'sun' : 'moon',
    s.night ? '日间' : '夜景',
  );
  ui.button(
    'isolate',
    a.stopped ? '模拟机组重启' : '模拟机组停机',
    'power',
    a.stopped ? '单机重启' : '单机停机',
  );
  ui.range('speed', s.speed);
  ui.range('direction', s.direction);
  const c = ui.$('#each');
  const bars = m.machines.map((mach) => Number(mach.power.toFixed(1)));
  const key = bars.join();
  if (c.dataset.values !== key) {
    c.dataset.values = key;
    plot(ui.root, 'each', bars, {
      bars: true,
      max: output,
      unit: 'MW',
      labels: units.map((p) => p.name),
      ticks: ['01', '05', '10', '15', '20'],
    });
  }
  for (let i = 0; i < 20; i++) {
    const btn = ui.$('.unit-grid').children[i];
    btn.dataset.on = m.machines[i].rpm > 0;
    btn.title = units[i].name + ' · ' + m.machines[i].power.toFixed(2) + ' MW';
  }
}
boot({
  title: '岚海 · 海上风电场',
  name: 'OFFSHORE  /  NORTH BAY',
  icon: 'wind',
  logo,
  heading,
  left,
  right,
  ground,
  tools: button('night', 'moon', '切换夜景', '夜景'),
  leftName: '来流调节',
  rightName: '风机阵列',
  epoch: 61726,
  initial: { selected: 2, idle: [], direction: 17, speed: 10.9, night: false, lines: false },
  views: [
    ['风场近景', 'wind'],
    ['阵列尾流', 'layers'],
    ['机舱环视', 'focus'],
    ['海底集电', 'route'],
    ['海上升压站', 'tower'],
  ],
  sample,
  create,
  update,
  init(ui) {
    const f = Array.from({ length: 57 }, (_, i) => Number(curve(i * 0.5).toFixed(2)));
    plot(ui.root, 'characteristic', f, {
      labels: f.map((_, i) => i / 2 + ' m/s'),
      ticks: ['0', '7', '14', '21', '28 m/s'],
      max: 6.5,
      unit: 'MW',
      color: 'var(--gold)',
    });
  },
  act(s, k, v, ui) {
    if (k === 'night') s.night = !s.night;
    if (k === 'lines') {
      s.lines = !s.lines;
      if (s.view === 1) {
        s.lines = false;
        ui.go(0);
      } else if (s.view >= 3) ui.go(1);
    }
    if (k === 'unit') {
      s.selected = +v;
      ui.go(0);
    }
    if (k === 'isolate') {
      s.idle = s.idle.includes(s.selected)
        ? s.idle.filter((i) => i !== s.selected)
        : s.idle.concat(s.selected);
    }
  },
  input(s, k, v) {
    s[k] = v;
  },
});

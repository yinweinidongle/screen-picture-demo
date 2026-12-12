/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { num, button, rail, metrics, icon, out } from '../../shared/voyage/widgets.js';
import { pad } from '../../shared/voyage/math.js';
import { sample, good, chosen, flagged, dies, steps, visits, half } from './process.js';
import { create } from './scene.js';
const source = `<svg viewBox="-20 -20 40 40" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle r="17"/><path d="M0-17v34M-17 0h34M-9-14v28M9-14v28M-14-9h28M-14 9h28"/><path stroke-width="3" d="M0-9h9V0H0Z"/></svg>`;
const heading = `<div class="batch"><small>LOT</small> WF-0327 <i></i> <small>WAFER ID</small> F12–08</div>`;
const bands = ['#278a92', '#e8922d', '#ed5458'];
const h = (name, art) => `<h2>${icon(art)}${name}</h2>`;
const left = `<section class="lot">${h('生产批次', 'layers')}
<div class="total">${num('lot', '/ 25 片')}<em>${out('label')}</em></div>
<div class="segments-bar">${Array.from({ length: 25 }, (_, i) => `<i class="${i < 7 ? 'done' : i === 7 ? 'active' : ''}"></i>`).join('')}</div>
${metrics([
  ['晶圆直径', 'size', 'mm'],
  ['制程层数', 'mask', '层'],
])}</section>
<section class="workflow">${h('工序追踪', 'route')}<div class="steps">${steps.map(([t, name, english], i) => `<button data-act="step:${i}"><i>${pad(i + 1)}</i><b>${name}<small>${english}</small></b>${icon('next')}</button>`).join('')}</div></section>`;
const map = `<div class="wafer-select"><svg viewBox="0 0 250 250" role="group" aria-label="晶粒分布图">
<circle cx="125" cy="125" r="121.4" stroke="#264863" stroke-width="1.4" fill="#d6e4ed"/>
<g>${dies.map(({ i, j, status }, idx) => `<rect data-act="die:${idx}" x="${120.7 + i * 10.23}" y="${120.7 + j * 10.23}" width="8.78" height="8.78" rx="1.14" fill="${bands[status]}"/>`).join('')}</g><rect class="pointer" x="-6" y="-6" width="12" height="12" rx="1" pointer-events="none" fill="none" stroke="#051b3d" stroke-width="2.37"/></svg></div>`;
const right = `<section class="analysis"><div class="mode-head">${h('晶粒分布', 'grid')}${button('map', 'layers', '切换分级着色', '分级')}</div>
${map}<div class="keys">${['通过', '复检', '缺陷'].map((k, i) => `<span><i style="background:${bands[i]}"></i>${k} <b>${dies.filter((d) => d.status === i).length}</b></span>`).join('')}</div>
<div class="score"><label>批内样片良率</label>${num('yield', '%')}</div></section>
<section class="details">${h('单颗检测', 'chip')}
<div class="die-index"><b>${out('die')}</b><span>${out('status')}</span></div>
<div class="score"><label>相对光强</label>${num('signal', '%')}</div>
<div class="contrast"><i></i></div>
<div class="pair">${button('fault', 'next', '下一处缺陷', '下一缺陷')}${button('view:4', 'focus', '观察选中晶粒', '放大')}</div></section>`;
const actions = `<div class="run">${button('restart', 'reset', '从取片重新回放')}<b>${out('label')}</b>${rail('seek', 0, 53.98, 0.01, '晶圆工序时间')}<span>${out('seconds')} s</span>${button('rate', null, '切换播放倍速', '1×')}</div>`;
const ground = `<div class="micron"><span>${out('die')}</span> · 晶粒结构示意</div>`;
function update(s, m, ui) {
  const d = m.selected;
  ui.set({
    label: m.label,
    lot: '08',
    size: 300,
    mask: 24,
    seconds: m.q.toFixed(1),
    yield: ((good / dies.length) * 100).toFixed(2),
    signal: d.signal.toFixed(1),
    die: 'X' + pad(d.i + half + 1) + '　Y' + pad(d.j + half + 1),
    status: ['通过', '复检', '缺陷'][d.status],
  });
  ui.choices('step', m.step);
  ui.$('.die-index span').style.color = bands[d.status];
  ui.$('.pointer').setAttribute(
    'transform',
    'translate(' + (125 + d.i * 10.23) + ' ' + (125 + d.j * 10.23) + ')',
  );
  ui.$('.contrast i').style.width = d.signal + '%';
  ui.$('.contrast i').style.background = bands[d.status];
  ui.range('seek', m.q);
  ui.pressed('map', s.map);
  ui.pressed('view:4', s.view === 4);
  ui.button('rate', '切换播放倍速', null, s.rate + '×');
}
function focus(s, idx, ui) {
  s.selected = idx;
  if (s.view !== 4) ui.go(4);
}
boot({
  title: '微光 · 晶圆制造',
  name: 'WAFER FAB   /   BAY 03',
  icon: 'chip',
  logo: source,
  heading,
  left,
  right,
  actions,
  ground,
  epoch: 20552,
  leftName: '工序追踪',
  rightName: '晶粒检测',
  initial: { selected: chosen, offset: 34.9, map: false },
  views: [
    ['晶圆特写', 'focus'],
    ['洁净室', 'layers'],
    ['机械移载', 'tools'],
    ['步进曝光', 'sun'],
    ['晶粒检测', 'chip'],
  ],
  create,
  sample,
  update,
  visit(s, from, next) {
    if (from === 4 && next !== 4 && s.resume) {
      s.paused = false;
      s.resume = false;
    }
    if (next === 2 && !sample(s).moving) s.offset = visits[3] - s.t;
    if (next === 3) s.offset = visits[2] - s.t;
    if (next === 4) {
      s.offset = visits[4] - s.t;
      if (!s.tour) {
        s.resume = !s.paused;
        s.paused = true;
      }
    }
  },
  act(s, k, v, ui) {
    if (k === 'step') {
      const at = +v;
      ui.go(at % 2 ? 2 : at === 2 ? 3 : 0);
      s.offset = visits[at] - s.t;
    }
    if (k === 'map') {
      s.map = !s.map;
      if (s.view !== 4) ui.go(0);
    }
    if (k === 'die') focus(s, +v, ui);
    if (k === 'fault') focus(s, flagged[(flagged.indexOf(s.selected) + 1) % flagged.length], ui);
    if (k === 'rate') s.rate = s.rate === 2 ? 0.5 : s.rate * 2;
    if (k === 'restart') {
      s.paused = false;
      ui.go(2);
      s.offset = -s.t;
    }
  },
  input(s, k, v, ui) {
    if (k === 'seek') {
      if (s.view === 4 || s.view === 3) ui.go(0);
      s.offset = v - s.t;
    }
  },
});

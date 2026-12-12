/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { rail, out, num, metrics, icon, button, plot, trend } from '../../shared/voyage/widgets.js';
import { orders, sample, phases, landmarks, stock, throughput } from './dispatch.js';
import { create } from './scene.js';
import { pad } from '../../shared/voyage/math.js';
const h = (label, k) => `<h2><b>${label}</b><small>${k}</small></h2>`;
const heading = `<div class="depot">${icon('grid')} <span>仓库 03</span> 智能存取区</div>`;
const left = `<section class="capacity">${h('仓储利用率', 'CAPACITY')}
<div class="store">${num('fill', '%')}<small>${out('used')} / ${stock.length} 位</small></div>
<div class="dense">${Array.from({ length: 65 }, (_, i) => `<i></i>`).join('')}</div>
<div class="numbers"><span>${icon('layers')} 5 巷道 · 7 层</span><span>空位 ${out('empty')}</span></div>
</section><section class="orders">${h('订单回放', 'QUEUE')}
<div class="jobs">${orders.map(([code, name, , , , , gate], i) => `<button data-act="order:${i}">${icon('box')}<div><b>${code}</b><small>${name}</small></div><em>${gate}</em>${icon('next')}</button>`).join('')}</div>
<div class="info">${icon('focus')} <span>货位</span><b>${out('slot')}</b></div></section>`;
const right = `<section class="cycle">${h('实时追踪', 'LIVE')}
<div class="task"><b>${out('job')}</b><span>${out('handler')}</span></div>
<div class="journey">${phases.map(([t, name], i) => `<button data-act="step:${i}"><i>${pad(i + 1)}</i><span>${name}</span><b>${pad(t.toFixed(0))} s</b></button>`).join('')}</div>
</section><section class="output">${h('出库效率', 'THROUGHPUT')}
${metrics([
  ['本班完成', 'complete', '箱'],
  ['处理速率', 'rate', '箱/h'],
])}
${trend('shift', '每小时出库量')}</section>`;
const actions = `<div class="seek">${button('start', 'reset', '从头回放')}<b>${out('action')}</b>${rail('progress', 0, 61.99, 0.01, '订单回放进度')}<span>${out('time')} / 62 s</span>${button('rate', null, '切换播放速度', '1×')}</div>`;
function update(s, m, ui) {
  const [code, , x, y, d] = m.o;
  ui.set({
    fill: ((m.occupied / stock.length) * 100).toFixed(1),
    used: m.occupied,
    empty: stock.length - m.occupied,
    slot: '03' + (d > 0 ? 'B' : 'A') + ' / ' + pad(x + 1) + ' / L' + (y + 1),
    job: code,
    handler: m.handler,
    complete: m.completed.toLocaleString('en-US'),
    rate: m.rate,
    action: phases[m.phase][1],
    time: pad(Math.floor(m.q)),
  });
  ui.range('progress', m.q);
  ui.choices('step', m.phase);
  ui.choices('order', s.order);
  Array.from(ui.$('.journey').children).forEach((el, i) => (el.dataset.done = i < m.phase));
  ui.button('rate', '切换播放速度', null, s.rate + '×');
  const step = Math.floor(s.t / 5);
  if (ui.$('#shift').dataset.t !== String(step)) {
    ui.$('#shift').dataset.t = step;
    const series = Array.from({ length: 17 }, (_, i) => throughput((step + i - 16) * 5));
    series[16] = m.rate;
    plot(ui.root, 'shift', series, {
      ticks: ['−80 s', '−40 s', '当前'],
      labels: series.map((_, i) => (i - 16) * 5 + ' s'),
      unit: '箱/h',
      min: 450,
      max: 820,
      axis: true,
    });
  }
}
boot({
  title: '纵横 · 立体物流中心',
  name: 'CARGO GRID  /  ASRS',
  icon: 'box',
  heading,
  left,
  right,
  actions,
  epoch: 29460,
  leftName: '选择订单',
  rightName: '物流追踪',
  initial: { order: 0, offset: 25.3 },
  views: [
    ['仓储全景', 'layers'],
    ['跟随货箱', 'focus'],
    ['堆垛机', 'crane'],
    ['读码复核', 'radar'],
    ['分拣出库', 'route'],
  ],
  sample,
  update,
  create,
  init(ui) {
    Array.from(ui.$('.dense').children).forEach((e, i) => {
      const members = stock.filter((p) => p.aisle === Math.floor(i / 13) - 2 && p.k === i % 13);
      e.style.opacity = 0.17 + 0.83 * (members.filter((j) => j.occupied).length / 14) ** 2;
    });
  },
  visit(s, from, to) {
    if (s.tour && to === 1 && from === 0) s.offset = 5.21 - s.t;
    else if (to === 2) s.offset = 30.81 - s.t;
    else if (to === 3) s.offset = 40.71 - s.t;
    else if (to === 4) s.offset = 53.6 - s.t;
  },
  act(s, k, v, ui) {
    if (k === 'order') {
      s.order = +v;
      ui.go(1);
      s.offset = 4.52 - s.t;
    }
    if (k === 'step') {
      const j = +v;
      ui.go([1, 1, 2, 2, 3, 4, 4][j]);
      s.offset = landmarks[j] - s.t;
    }
    if (k === 'start') {
      ui.go(1);
      s.offset = -s.t;
      s.paused = false;
    }
    if (k === 'rate') s.rate = s.rate >= 2 ? 0.5 : s.rate * 2;
  },
  input(s, k, v, ui) {
    if (k === 'progress') {
      if (s.view > 1) ui.go(1);
      s.offset = v - s.t;
    }
  },
});

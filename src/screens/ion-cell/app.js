/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mark,
  num,
  scopeBox,
  mono,
  command,
  tabs,
  ticks,
  graph,
  pointer,
  seq,
  out,
  lines,
  css,
  seek,
  icon,
  rail,
} from '../../shared/frontier/station.js';
import { sample, potential, advance } from './charge.js';
import { create } from './scene.js';
const left = `<section class="level-panel"><p>荷电状态 <i>SOC</i></p>
 <div class="state-number">${num('soc', '%')}</div>
 <div class="blocks">${lines(36, (i) => '<i></i>')}</div>
 ${rail('soc', 0, 100, 1, '荷电状态')}
 ${ticks(['0%', '50%', '100%'])}
 ${tabs('mode', [
   ['充电', 'plus'],
   ['放电', 'minus'],
 ])}
 </section>
 <section class="cell-build">${command('unroll', '卷芯展开', 'layers')}${command('explode', '分离端盖', 'box')}${command('circuit', '电子回路', 'route')}</section>`;
const right = `<section class="u-monitor">
<div class="g-label"><span>电压曲线</span>${num('volt', 'V')}</div>
${scopeBox('cell-voltage', '模拟电压随荷电状态变化的曲线')}
${ticks(['0', '25', '50', '75', '100%'])}
</section>
<section class="traffic">
 <div class="g-label"><span>锂离子分布</span><small>示意粒子数</small></div>
 <div class="gate"><span>正极</span>${out('arrow')}<b>负极</b></div>
 <div class="inventory"><i></i></div>
 <div class="g-label">${mono('p')}${mono('n')}</div>
 <div class="ion-note">${out('note')}</div>
 ${command('close', '进入微观视图', 'next')}
</section>`;
atlas({
  title: '锂电池内部',
  name: 'CELL / 01',
  icon: 'power',
  logo: mark(
    '<path d="M7 19 25 2h13L23 19h17L15 46h-4l9-18H7Z" fill="currentColor" stroke="none"/>',
  ),
  heading: '<b>LITHIUM</b><span>ION</span><i></i><strong>离子旅程</strong>',
  views: [
    ['电芯', 'box'],
    ['卷绕', 'layers'],
    ['极片', 'grid'],
    ['嵌入', 'focus'],
    ['回路', 'route'],
  ],
  left,
  right,
  leftName: '充放电',
  rightName: '电极分布',
  initial: {
    electrode: -1,
    soc: 63,
    mode: 0,
    unroll: true,
    explode: true,
    circuit: true,
    chargeFlow: 1.4,
  },
  groups: ['mode'],
  center: () => [-0.013, -0.015],
  portrait: (s, a) => [0, 0.021],
  sample,
  create,
  overlay: `<div class="cell-bar wide-only"><i></i><span>${out('state')}</span></div><div class="cell-mobile compact-only">${num('soc', '%')}${rail('mini-soc', 0, 100, 1, '设置电量')}${command('switch', '放电', 'power')}</div>`,
  animate(s, m, u, dt) {
    advance(s, dt);
  },
  init(u) {
    pointer(u, 'cell-voltage', (x, y, s) => {
      s.soc = Math.round(x * 100);
      s.paused = true;
    });
  },
  input(s, k, v) {
    s.soc = v;
    s.paused = true;
  },
  visit(s, f, to) {
    if (to === 1) s.unroll = true;
    if (to === 4) s.circuit = true;
  },
  act(s, k, v, u) {
    if (k === 'side') {
      s.electrode = +v;
      u.go(3);
    }
    if (k === 'switch') {
      s.mode = 1 - s.mode;
      s.paused = false;
    }
    if (k === 'mode') s.paused = false;
    if (k === 'unroll' || k === 'explode') {
      if (s.view >= 2) seek(u, 0);
      s[k] = !s[k];
    }
    if (k === 'circuit') s[k] = !s[k];
    if (k === 'close') seek(u, s.view >= 2 ? 0 : 2);
  },
  update(s, m, u) {
    const d = s.mode === 0;
    u.set({
      volt: m.voltage.toFixed(2),
      soc: Math.round(s.soc),
      p: m.positive,
      n: m.negative,
      arrow: d ? 'Li⁺　→' : '←　Li⁺',
      state: !m.moving ? '已到端点' : s.paused ? '暂停' : d ? '充电中' : '放电中',
      note: d ? '充电时，锂离子向负极移动。' : '放电时，锂离子返回正极。',
    });
    u.range('soc', s.soc);
    u.range('mini-soc', s.soc);
    for (const k of ['unroll', 'explode', 'circuit']) u.pressed(k, s[k]);
    u.button('switch', d ? '放电' : '充电', 'power', d ? '放电' : '充电');
    u.button(
      'close',
      s.view >= 2 ? '返回电芯' : '进入微观视图',
      'next',
      s.view >= 2 ? '返回电芯' : '进入微观视图',
    );
    u.root
      .querySelectorAll('.blocks i')
      .forEach((el, i) => el.classList.toggle('lit', i < Math.round(m.fraction * 36)));
    css(u, 'negative', s.soc + '%');
    graph(u, 'cell-voltage', ({ bar, stroke, dot, fade }) => {
      for (let q = 0; q < 5; q++) bar(q / 4, 0, 0.002, 1, '#fff3');
      for (let q = 0; q < 4; q++) bar(0, 0.05 + 0.3 * q, 1, 0.008, '#fff2');
      const y = (x) => 0.92 - 0.786 * (potential(x, s.mode) - 3.1),
        points = seq(99, (j) => [j / 98, y(j / 98)]);
      stroke([[0, 1], ...points, [1, 1]], null, 0, fade(['#baed5947', '#bded5900']));
      stroke(points, '#c3fa56', 1.7);
      stroke(
        [
          [m.fraction, 0],
          [m.fraction, 1],
        ],
        '#ffffff95',
      );
      dot(m.fraction, y(m.fraction), 4.1, '#c0f041', '#fff');
    });
  },
});

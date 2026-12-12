/* SPDX-License-Identifier: MIT */
import {
  atlas,
  icon,
  command,
  mark,
  tabs,
  scopeBox,
  graph,
  field,
  out,
  num,
  mono,
  seek,
  css,
  pointer,
} from '../../shared/frontier/station.js';
import { cuts, feed, sample } from './column.js';
import { create } from './scene.js';
const left = `<section class="feed">
 <div class="engrave">进料组成 <small>FEED</small></div>
 ${tabs('feed', feed)}
 <div class="balance">${scopeBox('balance', '馏分比例环图，选择不同扇区查看对应产品')}<div>${num('yield', '%')}<small>${out('choice')}</small></div></div>
 <div class="streams">${cuts.map(([name, , y, c], i) => `<button data-act="cut:${i}" style="--paint:${c}"><i></i><span>${name}</span>${mono('v' + i, '%')}</button>`).join('')}</div>
 </section>
 <section class="cycle">
 <div class="engrave">塔盘剖视 <small>TRAYS</small></div>
 <div class="pair">${command('casing', '外壳', 'box')}${command('bubbles', '气泡', 'drop')}${command('stream', '流向', 'route')}</div>
 ${field('ratePct', '动画速率', '%', 30, 180)}</section>`;
const right = `<section class="ladder">
 <div class="engrave">分馏剖面 <small>PROFILE</small></div>
 <div class="cut-head"><span>↑ 塔顶</span><span>相对低温</span></div>
 <div class="tower-choice">
 ${cuts.map(([title, k, y, c], i) => `<button data-act="cut:${i}" style="--paint:${c}"><i></i><span>${title}<small>${k}</small></span>${icon('focus', 16)}</button>`).join('')}
 </div>
 <div class="cut-head"><span>↓ 塔底</span><span>相对高温</span></div>
 </section>
 <section class="current-cut"><small>当前出口 &nbsp; / &nbsp; ${out('part')}</small><h2>${out('choice')}</h2>${command('zoom', '沿塔盘查看', 'next')}</section>`;
atlas({
  title: '馏程',
  name: 'DISTILLATION',
  logo: mark(
    '<path d="M11 42V12q0-9 13-9t13 9v30M4 42h40M11 14h26M11 22h26M11 30h26M37 8h8V3M37 18h8v6M11 26H4v10" stroke-width="3.3"/>',
  ),
  icon: 'tower',
  heading: '<strong>原油分馏塔</strong><b>COLUMN &nbsp; / &nbsp; 01</b>',
  views: [
    ['装置', 'tower'],
    ['塔顶', 'sun'],
    ['塔盘', 'layers'],
    ['管路', 'route'],
    ['进料', 'drop'],
  ],
  left,
  right,
  leftName: '馏分比例',
  rightName: '塔层选择',
  groups: ['feed', 'cut'],
  inputs: ['ratePct'],
  initial: { feed: 1, cut: 2, ratePct: 100, casing: false, bubbles: true, stream: true },
  center: (s) => [-0.018, -0.035],
  portrait: (s, a) => [0, a < 0.79 ? 0.015 : 0],
  create,
  sample,
  overlay: `<div class="ref-note wide-only">${icon('info', 15)} 物料比例为模拟值　/　点击出口查看塔盘</div>
 <div class="ref-mobile compact-only">${command('prev-cut', '上一层', 'next')}${out('choice')}${mono('yield', '%')}${command('next-cut', '下一层', 'next')}</div>`,
  init(u) {
    pointer(u, 'balance', (x, y, s, u) => {
      let target =
        (((Math.atan2(y - 0.5, x - 0.5) + Math.PI * 2.5) % (Math.PI * 2)) * 50) / Math.PI;
      const k = sample(s).split.findIndex((amount) => (target -= amount) < 0);
      if (k >= 0 && k !== s.cut) u.act('cut:' + k);
    });
  },
  visit(s, f, to) {
    if (to === 2) {
      s.casing = false;
      s.bubbles = true;
    }
    if (to === 3) s.stream = true;
  },
  act(s, k, v, u) {
    if (k.endsWith('-cut')) {
      s.cut = (s.cut + (k === 'prev-cut' ? 5 : 1)) % 6;
      k = 'cut';
    }
    if (k === 'cut') {
      if (s.view === 2) u.go(2);
      else if (s.view !== 0) seek(u, 0);
    }
    if (k === 'zoom') seek(u, s.view === 2 ? 0 : 2);
    if (['casing', 'bubbles', 'stream'].includes(k)) {
      s[k] = !s[k];
      if (k === 'bubbles' && s.bubbles) s.casing = false;
    }
  },
  update(s, m, u) {
    css(u, 'selected', m.item[3]);
    u.set({ choice: m.item[0], yield: m.value, part: m.item[1] });
    u.button(
      'zoom',
      s.view === 2 ? '返回全塔' : '沿塔盘查看',
      'next',
      s.view === 2 ? '返回全塔' : '沿塔盘查看',
    );
    for (const k of ['casing', 'bubbles', 'stream']) u.pressed(k, s[k]);
    m.split.forEach((v, i) => u.text('v' + i, v));
    graph(u, 'balance', ({ g, w, h }) => {
      let a = -Math.PI * 0.5;
      m.split.forEach((v, i) => {
        const end = a + (Math.PI * 2 * v) / 100;
        g.beginPath();
        g.arc(w / 2, h / 2, w * (i === s.cut ? 0.414 : 0.383), a + 0.016, end - 0.016);
        g.lineWidth = w * (i === s.cut ? 0.117 : 0.078);
        g.strokeStyle = cuts[i][3];
        g.stroke();
        a = end;
      });
    });
  },
});

/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mark,
  out,
  mono,
  lines,
  icon,
  field,
  command,
  tabs,
  svg,
  litPath,
  scopeBox,
  graph,
  bit,
  seek,
} from '../../shared/frontier/station.js';
import { sample, parts } from './cell.js';
import { create } from './scene.js';
const left = `<section class="electrode">
 <small>单元拆解 &nbsp; / &nbsp; ${out('idx')} — 09</small>
 <h2>${out('part')}</h2>
 <p>${out('note')}</p>
 <div class="parts">${parts.map(([n, h], k) => `<button data-act="layer:${k}" aria-label="${n}" title="${n}" style="--w:${h * 1.89 + 0.38}rem;--shade:${['#566370', '#b56c42', '#94a3a9', '#eca673', '#29c8a4', '#65c4bb', '#91a0a8', '#42777e', '#475d72'][k]}"><i></i>${k + 1}</button>`).join('')}</div>
 ${field('spread', '展开距离', '%', 0, 100)}
 <div class="pop">${command('packed', '合拢', 'box')}${command('spread-all', '完全展开', 'layers')}</div></section>`;
const right = `<section class="spawn">
 <div class="pe-label">物质迁移 <small>PEM</small></div>
 <div class="chem">
  ${svg(
    '0 0 240 93',
    `
  <g stroke-width="1.5" color="#e45e27">${litPath('M33 61V20H92', 18, 0)}</g>
  <g stroke-width="1.5" color="#1667c5">${litPath('M148 20H207V61', 18, 1)}</g>
  <rect x="96" y="7" width="48" height="77" rx="4" fill="#c4eee5"/>
  ${lines(6, (i) => `<path d="M${101 + i * 7.6},13v65" stroke="#37a794" stroke-dasharray="2 4"/>`)}
  <g color="#008a79" stroke-width="2">${litPath('M50 49H190', 26, 0.15)}</g>
  <circle cx="33" cy="64" r="22" fill="#ffe2cd"/><circle cx="207" cy="64" r="22" fill="#d9ebfd"/>
  <g font-size="17" font-weight="700" text-anchor="middle"><text x="33" y="70" fill="#a14918">O₂</text><text x="207" y="70" fill="#1d60a4">H₂</text><text x="120" y="38" fill="#126c60">H⁺</text></g>`,
  )}
 </div>
 ${tabs('channel', ['全部', '质子', '气体'])}
 ${field('drive', '相对电流', '%', 0, 100)}</section>
 <section class="yield">
 <div class="pe-label">产气粒子数 <small>模拟 / 周期</small></div>
 <div class="mole"><span>H₂</span>${mono('h2')}<i>O₂</i>${mono('o2')}</div>
 ${scopeBox('moles', '氢氧分子数量比例，氢气为氧气的两倍')}
 <div class="ratio">理想计量比 <b>2 H₂O → 2 H₂ + O₂</b></div>
 </section>`;
atlas({
  title: '氢源',
  name: 'HYDROGEN',
  icon: 'layers',
  logo: mark(
    '<path stroke-width="3" d="M7 7v35M40 7v35M16 7v35M31 7v35M7 23h33"/><circle cx="23" cy="23" r="8" fill="currentColor"/>',
  ),
  heading: '<b>PEM</b><span>质子交换膜电解槽</span>',
  views: [
    ['拆解', 'layers'],
    ['整机', 'box'],
    ['阳极', 'drop'],
    ['膜层', 'signal'],
    ['阴极', 'wind'],
  ],
  left,
  right,
  leftName: '部件拆解',
  rightName: '物质迁移',
  initial: { layer: 4, channel: 0, spread: 82, drive: 78 },
  inputs: ['spread', 'drive'],
  groups: ['layer', 'channel'],
  overlay: `<div class="pe-tag wide-only"><strong>H<sub>2</sub></strong><b>绿氢制备</b><small>单元剖视 · 比例示意</small></div>
 <div class="pe-mobile compact-only">${command('packed', '合拢', 'box')}${field('smallspread', '拆解', '%', 0, 100, 'spread')}${command('spread-all', '展开', 'layers')}</div>`,
  sample,
  create,
  center: (s) => [-0.022, 0.078],
  portrait: () => [0, 0.03],
  start: 4.8,
  visit(s, from, to) {
    if (to === 1) s.spread = 0;
    else if (to === 0 && from !== 0) s.spread = 82;
    else if (to > 1) s.spread = 96;
    if (to > 1) {
      s.layer = [4, 4, 1, 4, 7][to];
      s.channel = to === 3 ? 1 : 2;
    } else if (to === 1) s.channel = 0;
  },
  input(s, k, v, u) {
    if (k === 'drive') return;
    if (s.view !== 0) seek(u, 0);
    s.spread = v;
  },
  act(s, k, v, u) {
    if (k === 'layer' && s.view !== 0) seek(u, 0);
    if (k === 'packed') seek(u, 1);
    if (k === 'spread-all') {
      seek(u, 0);
      s.spread = 100;
    }
    if (k === 'channel' && v === '1') seek(u, 3);
    if (k === 'channel' && v !== '1' && s.view !== 0) seek(u, 0);
  },
  update(s, m, u) {
    u.set({
      part: m.part[0],
      note: m.part[2],
      idx: '0' + (s.layer + 1),
      h2: m.hydrogen,
      o2: m.oxygen,
    });
    u.range('smallspread', s.spread);
    u.pressed('packed', s.spread === 0);
    u.pressed('spread-all', s.spread === 100);
    bit(u, 'current', s.drive > 0);
    graph(u, 'moles', ({ bar, dot, fade, w, h }) => {
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 36; k++) {
          const fraction = m.flow * (j ? 0.5 : 1);
          const c = j ? '#cb6333' : '#1d77ce';
          bar(k / 36, 0.12 + j * 0.47, 0.018, 0.36, k / 36 < fraction ? c : '#1d4b5c18');
        }
    });
  },
});

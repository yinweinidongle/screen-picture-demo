/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mark,
  svg,
  lines,
  guide,
  rule,
  scopeBox,
  graph,
  command,
  out,
  num,
  icon,
  clamp,
  mono,
} from '../../shared/frontier/station.js';
import { zones, links, choices, sample } from './network.js';
import { create } from './scene.js';
const lobe =
  'M10 4C8 1 4 3 5 6 1 7 1 11 3 12 0 15 3 19 6 18 6 22 11 23 11 18V5ZM14 4C16 1 20 3 19 6 23 7 23 11 21 12 24 15 21 19 18 18 18 22 13 23 13 18V5ZM6 11Q10 11 11 15M18 11Q14 11 13 15';
const left = `<section class="brain">
<p>NEUROPIL &nbsp; / &nbsp; ${out('ident')}</p><h2>${out('zone')}</h2>
<span>模拟连接图　·　邻域探索</span>
<div class="expand">${num('count', '脑区')}<i></i>${num('active', '连接')}</div>
</section>
<section class="reach">
 ${rule('追踪深度', 'HOPS')}
 <div class="hop">${lines(5, (i) => `<button data-act="step:${i + 1}">${i + 1}</button>`)}</div>
 <input type="range" min="1" max="5" step="1" id="steps" aria-label="追踪跳数"/>
 <div class="connection-actions">${command('isolate', '仅看通路', 'route')}${command('labels', '脑区名', 'info')}</div>
</section>`;
// The central and posterior regions overlap in a frontal projection.
// Separate the two into independent touch targets on this schematic map.
const nodes = [
  [23, 99],
  [65, 68],
  [103, 36],
  [148, 75],
  [193, 36],
  [231, 68],
  [273, 99],
  [85, 153],
  [148, 180],
  [211, 153],
  [148, 19],
  [148, 128],
];
const right = `<section class="inspect">
 <small>01 / SEED</small><h2>选择起始脑区</h2>
 <div class="zones">${choices.map((n) => `<button data-act="focus:${n}"><i style="background:#${zones[n][3].toString(16)}"></i>${zones[n][0]}</button>`).join('')}</div>
 </section>
 <section class="wiring">
 <div class="w-title">拓扑关系 ${mono('steps', '跳')}</div>
 <div class="link-map">${svg('0 0 296 206', links.map(([a, b], i) => `<path class="wire" d="M${nodes[a].join(' ')} Q148 ${(nodes[a][1] + nodes[b][1]) / 2 + 28} ${nodes[b].join(' ')}"/>`).join(''))}
 ${nodes.map(([x, y], i) => `<button class="knot" style="left:${(x / 296) * 100}%;top:${(y / 206) * 100}%" data-act="focus:${i}" aria-label="${zones[i][0]}" title="${zones[i][0]}"><i></i></button>`).join('')}</div>
 ${guide(['起点', '#fff4df'], ['已连接', '#ffbb70'], ['未到达', '#686382'])}
 </section>
 <section class="hops">
 ${rule('各层脑区数量', '0 → 5')}
 ${scopeBox('layers', '逐跳可达的脑区数')}
 </section>`;
atlas({
  title: '果蝇全脑连接组',
  name: 'DROSOPHILA   /   CONNECTOME',
  icon: lobe,
  left,
  right,
  leftName: '连接深度',
  rightName: '脑区图谱',
  logo: mark(
    `<path d="M1 19Q8 5 19 20T48 19 M1 29Q8 43 19 28T48 29 M3 25q8-30 21 0t21-1 M3 24q8 30 21 0t21 1"/><circle cx="24" cy="24" r="5" fill="#ffc580"/>`,
  ),
  heading: '<i></i><span>CONNECTOME</span><b>12</b><small>个脑区</small>',
  views: [
    ['正面', 'focus'],
    ['局部', 'radar'],
    ['背侧', 'layers'],
    ['剖面', 'wave'],
    ['后侧', 'orbit'],
  ],
  initial: { focus: 0, steps: 3, isolate: false, labels: true },
  inputs: ['steps'],
  groups: ['focus'],
  overlay: `<div class="brain-tools compact-only">${out('zone')}${command('decr', '减少一跳', 'minus')}${mono('steps', '跳')}${command('incr', '增加一跳', 'plus')}</div>`,
  center: (s) => (s.view === 1 ? [-0.053, 0] : [-0.113, -0.015]),
  sample,
  create,
  act(s, k, v, u) {
    if (k === 'isolate' || k === 'labels') s[k] = !s[k];
    if (k === 'step') s.steps = +v;
    if (k === 'incr' || k === 'decr') s.steps = clamp(s.steps + (k === 'incr' ? 1 : -1), 1, 5);
    if (k === 'focus' && s.view === 1) u.go(1);
  },
  update(s, m, u) {
    u.set({ count: m.count, active: m.active, zone: m.zone[0], ident: m.zone[1] });
    u.choices('step', s.steps);
    u.pressed('isolate', s.isolate);
    u.pressed('labels', s.labels);
    u.root
      .querySelectorAll('.wire')
      .forEach((el, i) => el.classList.toggle('mapped', m.edges[i][0] <= s.steps));
    u.root
      .querySelectorAll('.knot')
      .forEach((el, i) => el.classList.toggle('reached', m.tiers[i] <= s.steps));
    graph(u, 'layers', ({ bar, label, fade }) => {
      for (let i = 0; i <= 5; i++) {
        const n = m.tiers.filter((j) => j === i).length,
          h = n * 0.105,
          x = i / 6 + 0.083;
        bar(
          x - 0.053,
          0.78 - h,
          0.106,
          h + 0.008,
          i <= s.steps ? fade(['#ffd49f', '#a582ff']) : '#544668',
        );
        label(n + '', x, 0.69 - h, '#eee4ff', 'center', 11);
        label(i + '', x, 0.925, '#b6a1cb', 'center', 10);
      }
    });
  },
});

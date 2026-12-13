/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  group,
  field,
  value,
  big,
  scope,
  scopeBox,
  command,
  listenPlot,
  out,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
import { show, program } from './score.js';
exhibit({
  id: 56,
  title: '千羽 · 光影编队',
  name: 'AERIAL BALLET',
  icon: 'orbit',
  heading: '<b>●</b>　RIVER STAGE　　 /　　 SHOW 01',
  first: '节目',
  second: '灯光',
  initial: { offset: 0, glow: 82, follow: false },
  inputs: ['glow'],
  flags: ['follow'],
  views: ['江畔 focus', '侧幕 orbit', '穹顶 layers', '单灯 radar', '远景 camera'],
  left: section('演出曲目', 'CUE LIST', group('cue', program, 'queue')),
  right: section(
    '灯光矩阵',
    'LED',
    big('飞行器', 'count', '架') +
      field('glow', '光强', '%', 5, 100) +
      value('观察单元', 'serial') +
      command('follow', '高亮单灯轨迹', 'route'),
  ),
  actions: `<div class="sequence"><b>${out('cue')}</b>${scopeBox('score', '拖动编队时间轴')}${out('clock')}</div>`,
  create,
  sample: show,
  init(u) {
    listenPlot(u, 'score', (x) => (u.s.offset = x * 39.999 - u.s.t));
  },
  act(s, k, v, u) {
    if (k === 'cue') s.offset = 10 * v - s.t;
  },
  update(s, m, u) {
    u.set({
      cue: program[m.i],
      clock: m.t.toFixed(1).padStart(4, '0') + ' / 40 s',
      serial: 'D–0526',
      count: '10,000',
    });
    u.choices('cue', m.i);
    scope(u, 'score', (g, w, h) => {
      for (let j = 0; j < 128; j++) {
        g.fillStyle = j / 128 <= m.t / 40 ? '#62ffff' : '#77739b';
        g.fillRect(
          (j * w) / 128,
          h * 0.22,
          w / 180,
          h * (0.2 + 0.46 * Math.abs(Math.cos(j * 0.25))),
        );
      }
      g.fillStyle = '#fff';
      g.fillRect((w * m.t) / 40, 0, 2, h);
    });
  },
});

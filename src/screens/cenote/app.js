/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  value,
  big,
  chart,
  field,
  command,
  ticks,
  curve,
  listenPlot,
  seek,
} from '../../shared/dimensions/exhibit.js';
import { create, axis } from './scene.js';
exhibit({
  id: 57,
  title: '潜境',
  name: 'CENOTE  /  CAVE SURVEY',
  icon: 'drop',
  heading: '◈　CENOTE　　/　　K–07',
  first: '潜水表',
  second: '测绘',
  views: ['天窗 sun', '潜行 drop', '石林 mountain', '回望 reset', '洞图 route'],
  initial: { chain: 18, lamp: 72, cruise: false },
  inputs: ['lamp'],
  flags: ['cruise'],
  left: section(
    '当前位置',
    'DEPTH',
    big('水下深度', 'depth', 'm') +
      value('沿洞轴', 'path', 'm') +
      field('lamp', '探灯强度', '%', 0, 100),
    'gauge',
  ),
  right: section(
    '纵剖面',
    '0 — 120 M',
    chart('洞道纵剖面，拖动定位') +
      ticks(['入口', '石林', '深潭']) +
      field('chain', '潜行位置', '%', 0, 100) +
      command('cruise', '沿洞道潜行', 'play'),
  ),
  init(u) {
    listenPlot(u, 'plot', (x) => {
      u.s.cruise = false;
      seek(u, 1);
      u.s.chain = x * 100;
    });
  },
  act(s, k, v, u) {
    if (k === 'cruise' && s.cruise) {
      u.go(1);
      s.cruise = true;
      s.paused = false;
      if (s.chain >= 100) s.chain = 0;
    }
  },
  input(s, k, v, u) {
    if (k === 'chain') {
      s.cruise = false;
      seek(u, 1);
    }
  },
  visit(s, a, b) {
    s.cruise = false;
    if (b !== 1 && b !== 4) s.chain = [18, 18, 54, 83][b];
  },
  animate(s, m, u, dt) {
    if (s.cruise && !s.paused) {
      s.chain = Math.min(100, s.chain + dt * 2.5);
      if (s.chain >= 100) s.cruise = false;
    }
  },
  create,
  update(s, m, u) {
    const f = s.chain / 100;
    u.set({
      depth: (24 - axis(f)[1]).toFixed(1),
      path: (120 * f).toFixed(1),
      chain: Math.round(s.chain),
    });
    u.range('chain', s.chain);
    curve(u, (x) => 0.5 + axis(x)[1] / 9, f, '#7bf4db');
  },
});

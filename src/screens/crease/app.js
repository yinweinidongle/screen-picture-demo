/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  field,
  value,
  big,
  group,
  command,
  chart,
  curve,
  ticks,
  listenPlot,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
import { dimensions } from './paper.js';
exhibit({
  id: 63,
  title: '折界',
  name: 'DEPLOYABLE STRUCTURES',
  icon: 'layers',
  heading: '<b>MIURA–ORI</b>　　.　　RIGID FOLDING',
  first: '折叠',
  second: '包络',
  views: ['轴测 box', '俯视 grid', '折痕 layers', '端面 focus', '包络 orbit'],
  initial: { theta: 37, shape: 0, outline: false, auto: false },
  inputs: ['theta'],
  groups: ['shape'],
  flags: ['outline', 'auto'],
  left: section(
    '三浦折板',
    'FIG. 09',
    group('shape', ['方阵', '长廊', '窄幅']) +
      field('theta', '折叠角', '°', 0, 59, 0.1) +
      command('auto', '折叠与展开', 'play'),
  ),
  right: section(
    '投影面积',
    'PLAN',
    big('展开比例', 'percent', '%') +
      chart('角度和投影面积') +
      ticks(['0°', '30°', '59°']) +
      value('包络宽', 'width', 'm') +
      value('包络深', 'length', 'm') +
      value('起伏', 'h', 'm') +
      command('outline', '空间包络', 'box'),
  ),
  create,
  init(u) {
    listenPlot(u, 'plot', (t) => {
      u.s.auto = false;
      u.s.theta = Math.round(t * 59);
    });
  },
  sample: (s) => dimensions(s.theta, s.shape),
  input(s) {
    s.auto = false;
  },
  visit(s, a, b) {
    s.outline = b === 4;
  },
  act(s, k) {
    if (k === 'auto') {
      s.paused = false;
      s.offset = Math.acos(1 - s.theta / 29.5) - s.t;
    }
  },
  animate(s) {
    if (s.auto && !s.paused) s.theta = +(29.5 * (1 - Math.cos(s.t + s.offset))).toFixed(1);
  },
  update(s, m, u) {
    u.set({
      percent: (100 * m.ratio).toFixed(1),
      width: m.width.toFixed(2),
      length: m.length.toFixed(2),
      h: m.h.toFixed(2),
    });
    curve(u, (x) => dimensions(x * 59, s.shape).ratio, s.theta / 59, '#094ab6');
  },
});

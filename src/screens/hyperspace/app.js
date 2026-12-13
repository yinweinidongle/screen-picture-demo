/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  field,
  group,
  value,
  chart,
  graph,
  command,
  ticks,
  listenPlot,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
import { frame } from './poly.js';
exhibit({
  id: 66,
  title: '四维',
  name: 'H Y P E R S P A C E',
  icon: 'box',
  heading: 'R⁴　 →　 R³　　 <b>PROJECTION LAB</b>',
  first: '变换',
  second: '截面',
  views: ['投影 box', '正交 grid', '内观 focus', '截面 layers', '双旋 orbit'],
  initial: { turn: 18, beta: 11, auto: true, slice: false, cut: 0, form: 0 },
  groups: ['form'],
  inputs: ['beta', 'cut'],
  flags: ['auto', 'slice'],
  left: section(
    '投影几何',
    '4D',
    group('form', ['超立方体', '正十六胞体', '环面'], 'forms') +
      field('turn', 'XW 旋转', '°', 0, 360) +
      field('beta', 'YW 旋转', '°', 0, 180) +
      command('auto', '连续旋转', 'reset'),
  ),
  right: section(
    '第四轴截面',
    'W = k',
    chart('各顶点的 W 坐标及截面') +
      ticks(['−2', '0', '+2']) +
      field('cut', '切面位置', '', -1.5, 1.5, 0.01) +
      value('截线段数', 'number') +
      command('slice', '显示截面', 'layers'),
  ),
  init(u) {
    listenPlot(u, 'plot', (x) => {
      u.s.cut = +Math.max(-1.5, Math.min(1.5, 4 * x - 2)).toFixed(2);
      u.s.slice = true;
    });
  },
  create,
  sample: (s) => frame(s),
  input(s, k) {
    if (k === 'turn') s.auto = false;
    if (k === 'cut') s.slice = true;
  },
  visit(s, a, b) {
    s.slice = b === 3;
    if (b === 4 && a !== 4) {
      s.previousForm = s.form;
      s.form = 2;
    } else if (a === 4 && b !== 4 && s.form === 2) s.form = s.previousForm ?? 0;
  },
  animate(s, m, u, dt) {
    if (!s.paused && s.auto) s.turn = (s.turn + dt * 15) % 360;
  },
  update(s, m, u) {
    u.text('turn', s.turn.toFixed(1));
    u.range('turn', s.turn);
    u.text('number', m.cross.length);
    graph(u, 'plot', ({ bar, dot }) => {
      bar(0.499, 0, 0.005, 1, '#907fa7');
      const v = m.points.length;
      for (let i = 0; i < v; i += Math.ceil(v / 48)) {
        const x = m.points[i][3] / 4 + 0.5;
        bar(0.5, 0.04 + (0.92 * i) / v, x - 0.5, 0.008, '#9582ff');
        dot(x, 0.04 + (0.92 * i) / v, 2, '#dccbff');
      }
      bar(0.5 + s.cut / 4, 0, 0.009, 1, '#f4c45f');
    });
  },
});

/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  group,
  field,
  value,
  big,
  curve,
  chart,
  command,
  ticks,
  listenPlot,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
import { motion, phase } from './motion.js';
const scrub = (s, v) => {
  s.offset = Math.min(0.999999, v / 100) - s.t / 6;
  s.paused = true;
};
exhibit({
  id: 61,
  title: '瞬身 / 翻腾分析',
  name: 'KINETIC　 ·　 PERFORMANCE LAB',
  icon: 'plane',
  heading: 'FORWARD FLIP　 /　 <b>120 帧　慢放</b>',
  first: '动作',
  second: '骨架',
  views: ['连拍 route', '跟拍 camera', '正面 focus', '轨迹 orbit', '定格 layers'],
  initial: { offset: 0.38, pose: 0, bones: false, echo: true },
  groups: ['pose'],
  flags: ['bones', 'echo'],
  left: section(
    '前空翻',
    '01　/　02',
    big('重心高度', 'height', 'm') +
      chart('重心抛物线') +
      ticks(['起跳', '腾空', '落地']) +
      group('pose', ['抱膝', '屈体']),
  ),
  right: section(
    '关节分析',
    'RIG',
    value('膝关节内角', 'knee', '°') +
      value('翻转角', 'spin', '°') +
      command('bones', '骨架模式', 'layers') +
      command('echo', '叠加姿态', 'orbit'),
  ),
  actions: field('frame', '动作帧', '/ 120', 0, 120),
  sample: (s) => motion(phase(s), s.pose),
  create,
  input(s, k, v) {
    scrub(s, v / 1.2);
  },
  init(u) {
    listenPlot(u, 'plot', (x) => scrub(u.s, x * 100));
  },
  visit(s, a, b) {
    s.echo = b === 0 || b === 4;
    s.bones = b === 3;
    if (b === 4 && !s.tour) s.paused = true;
  },
  update(s, m, u) {
    const frame = Math.round(m.p * 120);
    u.range('frame', frame);
    u.set({
      frame,
      height: m.y.toFixed(2),
      knee: Math.round(180 - m.knee),
      spin: Math.round(m.spin),
    });
    curve(u, (x) => 4 * x * (1 - x), m.p, '#dcfa38');
  },
});

/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  field,
  group,
  big,
  value,
  chart,
  ticks,
  curve,
  command,
  seek,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
exhibit({
  id: 55,
  title: '时序',
  name: 'HAUTE HORLOGERIE',
  icon: 'gauge',
  heading: '<b>ATELIER</b>　 ·　 CALIBRE 055',
  first: '机芯',
  second: '振频',
  views: ['全貌 gauge', '齿轮 orbit', '摆轮 focus', '分解 layers', '背透 reset'],
  initial: { split: 0, pace: 1, trace: false },
  inputs: ['split'],
  groups: ['pace'],
  flags: ['trace'],
  left: section(
    '镂空机械腕表',
    'Nº 055',
    '<p>手动上链　/　玫瑰金表壳</p>' +
      big('动力储存', 'reserve', 'h') +
      field('split', '分层拆解', '%', 0, 100) +
      command('trace', '显示传动链', 'power'),
    'case',
  ),
  right: section(
    '摆轮游丝',
    'ÉCHAPPEMENT',
    value('振频', 'freq', 'Hz') +
      chart('摆轮相位') +
      ticks(['− 0.8 s', '− 0.4 s', '0 s']) +
      value('摆角', 'swing', '°') +
      group('pace', ['慢放', '原速', '加速']),
  ),
  create,
  visit(s, a, b) {
    s.split = b === 3 ? 85 : 0;
  },
  input(s, k, v, u) {
    if (k === 'split' && s.view !== 3) {
      seek(u, 3);
      s.split = v;
    }
  },
  act(s, k) {
    if (k === 'pace') s.rate = [0.125, 1, 8][s.pace];
  },
  update(s, m, u) {
    u.set({
      reserve: Math.max(0, 48 - s.t / 3600).toFixed(2),
      freq: 2.5,
      swing: Math.round(260 * Math.sin(s.t * 5 * Math.PI)),
    });
    curve(u, (x) => 0.5 + 0.47 * Math.sin(x * 4 * Math.PI + s.t * 5 * Math.PI), 1, '#f1c589');
  },
});

/* SPDX-License-Identifier: MIT */
import { exhibit, section, field, group, command, big } from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
const names = ['柱头', '栌斗', '下拱', '交栱', '散斗', '上栱', '替木', '檩枋', '檐椽'];
exhibit({
  id: 64,
  title: '榫境',
  name: 'TIMBER JOINERY',
  icon: 'layers',
  heading: '木　构　图　志　　　/　　　<b>卷　十</b>',
  first: '装配',
  second: '传力',
  views: ['柱头 tower', '仰视 layers', '咬合 focus', '分解 box', '正立 grid'],
  initial: { course: 9, gap: 10, load: 45, stress: false },
  inputs: ['gap', 'load'],
  flags: ['stress'],
  groups: ['course'],
  left: section('装配次序', '', group('course', ['全部拆下', ...names], 'steps')),
  right: section(
    '斗拱节点',
    '',
    big('已装层数', 'num', '/ 09') +
      field('gap', '构件分离', '%', 0, 100) +
      field('load', '示意荷载', 'kN', 0, 100) +
      command('stress', '传力路径', 'power') +
      '<p>选取左侧层次，逐层查看斗口与横栱之间的连接。</p>',
  ),
  create,
  visit(s, a, b) {
    s.gap = b === 3 ? 84 : b === 2 ? 40 : 0;
    s.course = b === 2 ? 5 : 9;
  },
  input(s, k) {
    if (k === 'load') s.stress = true;
  },
  update(s, m, u) {
    u.text('num', String(s.course).padStart(2, '0'));
  },
});

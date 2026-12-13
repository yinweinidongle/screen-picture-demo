/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  field,
  command,
  big,
  value,
  chart,
  graph,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
exhibit({
  id: 59,
  title: '万羽',
  name: 'MURMURATION',
  icon: 'wind',
  heading: 'WETLANDS　　 <b>18 : 42</b> 　　　秋季归巢',
  first: '群体行为',
  second: '观测',
  views: ['湖畔 sun', '跟飞 plane', '俯瞰 orbit', '邻域 radar', '湿地 wave'],
  inputs: ['align', 'close', 'apart'],
  flags: ['neighbors'],
  initial: { align: 58, close: 48, apart: 54, neighbors: false },
  left: section(
    '暮色归巢',
    '',
    big('鸟群规模', 'count', '只') + chart('鸟群水平分布') + value('焦点鸟邻居', 'near', '只'),
  ),
  right: section(
    '行为实验',
    'FLOCK',
    field('align', '方向一致', '%', 0, 100) +
      field('close', '群体聚合', '%', 0, 100) +
      field('apart', '保持间距', '%', 0, 100) +
      command('neighbors', '显示邻域', 'radar'),
  ),
  create,
  update(s, m, u) {
    u.set({ count: '2,400', near: s.near ?? '—' });
    graph(u, 'plot', ({ bar }) =>
      s.bins?.forEach((v, i) => bar(i / 36, 1 - v, 0.021, v, '#ffd7a1')),
    );
  },
});

/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  field,
  section,
  command,
  group,
  big,
  seq,
  graph,
  chart,
  listenPlot,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
import { catalog } from './stars.js';
exhibit({
  id: 65,
  title: '星　移',
  name: 'STELLAR PARALLAX',
  icon: 'orbit',
  first: '星图',
  second: '测距',
  heading: '✧　　　C E L E S T I A L　 A T L A S　　　✧',
  views: ['地球 globe', '侧观 orbit', '星间 plane', '远望 focus', '天顶 layers'],
  initial: { sky: 0, star: 0, epoch: 0, lines: true },
  groups: ['sky', 'star'],
  inputs: ['epoch'],
  flags: ['lines'],
  left: section(
    '星图集',
    'CATALOG',
    group('sky', ['北斗七星', '猎户座']) +
      `<div class="list">${seq(7, (i) => `<button data-act="star:${i}"><span data-out="name${i}"></span><small data-out="en${i}"></small></button>`).join('')}</div>`,
  ),
  right: section(
    '距地球',
    'DISTANCE',
    big('', 'distance', 'ly') +
      chart('七颗恒星的距离，点选查看') +
      field('epoch', '模拟年代', '万年', -10, 10, 0.1) +
      command('lines', '星座连线', 'route'),
  ),
  init(u) {
    listenPlot(u, 'plot', (x) => (u.s.star = Math.min(6, Math.floor(7 * x))));
  },
  create,
  update(s, m, u) {
    let list = catalog[s.sky];
    list.forEach(([name, en], i) => u.set({ ['name' + i]: name, ['en' + i]: en }));
    u.text('distance', list[s.star][2]);
    graph(u, 'plot', ({ bar }) =>
      list.forEach((v, i) => {
        const r = v[2] / (s.sky ? 1400 : 130);
        bar((i + 0.14) / 7, 1 - r, 0.085, r, i === s.star ? '#ffe1a1' : '#7aa4d99c');
      }),
    );
  },
});

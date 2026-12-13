/* SPDX-License-Identifier: MIT */
import { exhibit, section, group, field, big, command } from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
exhibit({
  id: 60,
  title: '幻构',
  name: 'MUSEUM OF PERSPECTIVE',
  icon: 'box',
  heading: '<b>06</b> / 12　　　PERSPECTIVE STUDIES',
  first: '装置',
  second: '视点',
  views: ['正面 focus', '偏移 orbit', '侧面 box', '悬顶 layers', '近观 camera'],
  initial: { work: 0, gap: 93, sun: 37 },
  inputs: ['gap', 'sun'],
  groups: ['work'],
  left: section(
    '空间错视展',
    'VOL. III',
    '<p>沿展厅绕行，寻找让悬片拼合的唯一视点。</p>' +
      group('work', ['永结', '回环', '螺旋'], 'piece') +
      field('gap', '悬片纵深', '%', 0, 100),
  ),
  right: section(
    '观测点',
    'POINT A',
    big('视点吻合度', 'lock', '%') +
      field('sun', '灯光方向', '°', -80, 80) +
      command('align', '回到对齐点', 'focus'),
  ),
  create,
  act(s, k, v, u) {
    if (k === 'align') u.go(0);
  },
  update(s, m, u) {
    u.set({ lock: u.root.dataset.renderer === 'static' ? '—' : (s.lock ?? 100) });
  },
});

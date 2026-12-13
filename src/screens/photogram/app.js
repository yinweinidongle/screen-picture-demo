/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  group,
  field,
  value,
  big,
  command,
  seq,
} from '../../shared/dimensions/exhibit.js';
import { create, contactPrints } from './scene.js';
exhibit({
  id: 62,
  title: '重现',
  name: 'MULTI–VIEW LAB',
  icon: 'camera',
  heading: 'PROJECT　 / 　<b>03　螺旋贝壳</b> 　　·　　SYNTHETIC SET',
  first: '影像',
  second: '重建',
  views: ['视锥 camera', '交会 focus', '点云 radar', '表面 box', '微距 layers'],
  initial: { photo: 1, step: 2, stride: 1, frustum: true },
  inputs: ['stride'],
  groups: ['photo', 'step'],
  flags: ['frustum'],
  left: section(
    '环拍视图',
    '12 CAM',
    `<div class="film">${seq(12, (i) => `<button data-act="photo:${i}" aria-label="相机 ${i + 1}"><canvas id="pic${i}" width="144" height="100"></canvas><span>${String(i + 1).padStart(2, '0')}</span></button>`).join('')}</div>`,
  ),
  right: section(
    '表面采样',
    'XYZ',
    big('有效采样点', 'points') +
      field('stride', '采样步长', '点', 1, 12) +
      value('参考机位', 'source') +
      value('方位间隔', 'angle', '°') +
      command('frustum', '显示相机', 'camera'),
  ),
  actions: group('step', ['稀疏特征', '稠密点云', '高斯光斑', '着色网格']),
  init: contactPrints,
  visit(s, a, b) {
    if (a === b) return;
    s.frustum = b < 2;
    s.step = [2, 0, 1, 3, 2][b];
  },
  create,
  act(s, k, v, u) {
    if (k === 'photo') {
      u.go(1);
      s.frustum = true;
    }
  },
  update(s, m, u) {
    u.set({
      source: 'CAM ' + String(s.photo + 1).padStart(2, '0'),
      angle: '30',
      points:
        s.step === 3
          ? '42,900'
          : Math.ceil(42900 / (s.stride * (s.step === 0 ? 24 : 1))).toLocaleString('en-US'),
    });
  },
});

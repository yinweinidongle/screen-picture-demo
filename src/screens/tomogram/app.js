/* SPDX-License-Identifier: MIT */
import {
  exhibit,
  section,
  field,
  group,
  value,
  scope,
  scopeBox,
  listenPlot,
  seq,
} from '../../shared/dimensions/exhibit.js';
import { create } from './scene.js';
import { volume, n, flaws, planes, indexAt } from './volume.js';
const image = volume(),
  buffers = seq(3, () => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    return c.getContext('2d');
  }),
  masks = ['XY', 'XZ', 'YZ'];
exhibit({
  id: 58,
  title: '透界　工业 CT',
  name: 'VOLUMETRIC INSPECTION',
  icon: 'focus',
  first: '剖切',
  second: '三视图',
  heading: 'AX–04　 /　 128³ VOXELS　 /　 0.5 mm',
  views: ['体绘制 box', '顶视 layers', '正视 focus', '侧视 grid', '斜切 tools'],
  left:
    section(
      '断层重建',
      'AX–04',
      group('mode', ['透射', '实体', '剖切']) +
        field('depth', '截面偏移', 'mm', -31, 31, 0.5) +
        field('az', '方位角', '°', -180, 180) +
        field('tilt', '仰角', '°', -90, 90) +
        field('density', '吸收强度', '%', 2, 100),
    ) +
    section(
      '内部缺陷',
      'ROI',
      group('flaw', ['01 气孔', '02 缩孔', '03 孔洞'], 'defects') +
        value('等效直径', 'diam', 'mm') +
        value('体素位置', 'voxel'),
    ),
  right: masks
    .map((k, i) => section(k, 'MPR · 0' + (i + 1), scopeBox('slice' + i, k + ' 断层图')))
    .join(''),
  initial: { xyz: flaws[0].slice(0, 3), depth: 0, az: 20, tilt: 18, mode: 0, flaw: 0, density: 34 },
  inputs: ['depth', 'az', 'tilt', 'density'],
  groups: ['mode', 'flaw'],
  create: (ctx) => create(ctx, image),
  init(u) {
    planes.forEach(([a, b], i) =>
      listenPlot(u, 'slice' + i, (x, y) => {
        const s = u.s;
        s.xyz[a] = Math.min(n - 1, Math.floor(x * n));
        s.xyz[b] = Math.min(n - 1, Math.floor((1 - y) * n));
        s.flaw = -1;
      }),
    );
  },
  input(s, k) {
    if (k !== 'density') s.mode = 2;
  },
  act(s, k, v) {
    if (k === 'flaw') {
      s.xyz = flaws[v].slice(0, 3);
      s.mode = 2;
      s.az = s.tilt = 0;
      s.depth = (s.xyz[2] - 64) * 0.5;
    }
  },
  visit(s, a, b) {
    s.mode = b === 0 ? 0 : b === 4 ? 2 : 1;
    if (b === 4) {
      s.az = 32;
      s.tilt = 28;
      s.depth = 1;
    }
  },
  update(s, m, u) {
    u.set({ voxel: s.xyz.join(' · '), diam: flaws[s.flaw]?.[3] ?? '—' });
    planes.forEach(([a, b], i) =>
      scope(u, 'slice' + i, (g, w, h) => {
        const key = s.xyz[3 - a - b];
        if (buffers[i].index !== key) {
          buffers[i].index = key;
          const p = s.xyz.slice(),
            pixels = g.createImageData(n, n);
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              p[a] = x;
              p[b] = n - 1 - y;
              const v = image[indexAt(...p)],
                k = 4 * (x + n * y);
              pixels.data.set(v === 255 ? [255, 120, 50, 255] : [v, v, v, 255], k);
            }
          buffers[i].putImageData(pixels, 0, 0);
        }
        g.drawImage(buffers[i].canvas, 0, 0, w, h);
        g.fillStyle = '#5deaf8c7';
        g.fillRect(0, h * (1 - (s.xyz[b] + 0.5) / n), w, 1);
        g.fillRect((w * (s.xyz[a] + 0.5)) / n, 0, 1, h);
      }),
    );
  },
});

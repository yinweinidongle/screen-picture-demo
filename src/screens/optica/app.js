/* SPDX-License-Identifier: MIT */
import {
  bench,
  field,
  scope,
  scopeBox,
  svg,
  num,
  seek,
  icon,
  stats,
} from '../../shared/prism/ui.js';
import { sample, stops } from './tracer.js';
import { create } from './scene.js';
import { finder } from './finder.js';
const lens =
  'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M4 6h11m4-1-6 10m9 0H10m6 6-6-10M5 19l6-10M2 8l6 11';
const logo = svg(
  '0 0 48 48',
  `<circle cx="24" cy="24" r="22" fill="currentColor"/><circle cx="24" cy="24" r="13" stroke="#fff" stroke-width="1.5" fill="none"/><circle cx="24" cy="24" r="5" fill="#fff"/>`,
);
const cut = svg(
  '0 0 270 94',
  `<g color="currentColor" fill="currentColor" stroke="currentColor"><path d="M0 47h270" stroke-dasharray="1 5" fill="none" /><path d="M26 8h76v7H35L32 21H20ZM128 13H213L216 19H249V23H129Z" fill-opacity=".13"/>
 <g id="group">${[29, 62, 96, 158, 184, 213].map((x, i) => `<path transform="translate(${x} 47) scale(${i % 2 === 0 ? 1 : -0.52} ${1 - i * 0.054})" d="M-6-29Q-14 0-6 29L2 29Q19 0 2-29Z" fill="#719ead" fill-opacity=".4"/>`).join('')}</g><path d="M128 10V39m0 16V84" stroke-width="4"/><path d="M20 73v12h79v-5H32v-7ZM128 73h119v-3h-6v11H127Z" fill-opacity=".13"/></g>`,
);
const left = `<div class="diagram">${cut}
 <div class="code"><span>50 mm</span><span>1 : 1.4</span><span>Ø 78</span></div></div>
 <div class="modify">${field('split', '分解间距', '%', 0, 100)}
 ${field('tilt', '入射角', '°', -4, 4, 0.2)}
 <div class="lens-pass"><label>通过光线</label>${num('accepted', '/ 25')}</div></div>`;
const right = `<section class="viewfinder">
 <h2><b></b> 取景器 <small>50 mm</small></h2>
 ${scopeBox('test', '合成取景测试，依焦点和光圈改变虚化程度')}
 ${field('focus', '对焦距离', 'm', 8, 100, 1)}
 <div class="presets">${[15, 27, 46, 90].map((v, i) => `<button data-act="target:${v}">${['近花', '中景', '远花', '灯火'][i]}</button>`).join('')}</div>
 </section>
 <section class="data">${stats([
   ['入瞳直径', 'aperture', 'mm'],
   ['相对进光量', 'ratio', '%'],
 ])}</section>`;
const views = [
  ['镜头全貌', 'camera', '01'],
  ['镜组分解', 'layers', '02'],
  ['光圈叶片', lens, '03'],
  ['折射光路', 'route', '04'],
  ['前组镀膜', 'focus', '05'],
];
const knob = `<div class="bezel">${num('apertureStop')}<div class="marks">${stops.map((v, i) => `<button data-act="f:${i}">${v}</button>`).join('')}</div></div>`;
bench({
  title: '折光 · 镜头实验室',
  name: 'OPTICA   /   BENCH 06',
  logo,
  icon: lens,
  heading: '<b>50</b> &nbsp; MM &nbsp; / &nbsp; PRIME &nbsp; LENS',
  views,
  leftName: '镜组与光路',
  rightName: '取景调焦',
  left,
  right,
  ground: knob,
  overlay: `<div class="compact-only lens-index"><span>Ø ${num('aperture', 'mm')}<small>入瞳直径</small></span>${scopeBox('glass', '实时虚化取景')}<span>${num('ratio', '%')}<small>相对进光量</small></span></div>`,
  initial: { fstop: 2, focus: 15, split: 60, tilt: 0 },
  sample,
  create,
  center: (s) => [0, s.immersive ? 0 : 0.014],
  input(s, k, v, u) {
    s[k] = v;
    if (k === 'tilt') seek(u, 3);
    if (k === 'split') seek(u, 1);
  },
  act(s, k, v) {
    if (k === 'f') s.fstop = +v;
    if (k === 'target') s.focus = +v;
  },
  update(s, m, u) {
    u.set({
      focus: m.f.toFixed(1),
      aperture: m.hole.toFixed(1),
      ratio: (100 * (1.4 / m.stop) ** 2).toFixed(1),
      apertureStop: 'ƒ / ' + m.stop,
      accepted: m.passing,
      split: s.split,
      tilt: s.tilt.toFixed(1),
    });
    u.choices('target', s.focus);
    u.choices('f', s.fstop);
    for (const k of ['focus', 'split', 'tilt']) u.range(k, s[k]);
    for (const name of ['test', 'glass']) {
      const preview = u.$('#' + name);
      const key = [s.fstop, s.focus, preview.clientWidth, preview.clientHeight].join(':');
      if (preview.dataset.preview !== key) {
        scope(u, name, (g, w, h) => finder(g, w, h, m));
        preview.dataset.preview = key;
      }
    }
    u.root.dataset.ray = s.view === 3;
  },
});

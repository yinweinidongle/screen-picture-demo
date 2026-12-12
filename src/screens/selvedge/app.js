/* SPDX-License-Identifier: MIT */
import {
  bench,
  field,
  num,
  out,
  seq,
  segments,
  command,
  seek,
  icon,
} from '../../shared/prism/ui.js';
import { swatches, pins, loom, over, sample } from './cloth.js';
import { create } from './scene.js';
const textile = 'M2 2v20M7 2v20M12 2v20M17 2v20M22 2v20M1 5h22M1 10h22M1 15h22M1 20h22';
const left = `<section class="choose">
 <h2><small>01 &nbsp;/&nbsp; COLORWAY</small>面料色卡</h2>
 <div class="swatches">${swatches.map(([title, c, d], i) => `<button data-act="fabric:${i}" aria-label="${title}" style="--bg:#${c.toString(16).padStart(6, '0')};--shine:#${d.toString(16).padStart(6, '0')}"><i></i><span>${title}</span></button>`).join('')}</div>
 </section>
 <section class="cell">
 <h2><small>02 &nbsp;/&nbsp; INTERLACE</small>经纬组织</h2>
 <button data-act="view:3" class="weave" aria-label="放大织物组织">
 <div class="matrix">${seq(96, (i) => `<i></i>`).join('')}</div>
 <div>${out('texture')} <small>${icon('expand', 14)} 放大</small></div>
 </button>
 ${segments('weave', loom)}</section>`;
const right = `<section class="control">
 <h2><small>03 &nbsp;/&nbsp; MOTION</small>悬挂实验</h2>
 ${segments('pin', pins)}
 ${field('wind', '风速', 'm/s', 0, 100)}
 ${field('weight', '面密度', 'g/m²', 0, 100)}
 <div class="lift">${command('gust', '扬起布料', 'wind')}${command('fresh', '整平', 'reset')}</div>
 </section>
 <section class="paper">
  <div><label>平均伸长</label>${num('stretch', '%')}</div>
  <div class="temp"></div><div><small>舒展</small><small>受拉</small></div>
 </section>`;
bench({
  title: '经纬',
  name: 'TEXTILE ATELIER',
  icon: textile,
  heading: '<i>Atelier</i><b>数字织物实验室</b>',
  views: [
    ['垂坠', 'layers'],
    ['侧光', 'sun'],
    ['褶面', 'wave'],
    ['织法', 'grid'],
    ['张力', 'chart'],
  ],
  leftName: '色卡织法',
  rightName: '悬挂实验',
  left,
  right,
  create,
  sample,
  actions: `<div class="compact-only move-hint">${out('grip')}</div>`,
  overlay: `<div class="compact-only palette"><div class="samples">${swatches.map(([name, col], i) => `<button data-act="fabric:${i}" aria-label="${name}" style="--tint:#${col.toString(16).padStart(6, '0')}"></button>`).join('')}</div>${command('fan', '扬起布料', 'wind')}</div><div class="instruction wide-only">${icon('M3 12h17M8 7l-5 5 5 5M17 7l5 5-5 5', 15)}${out('grip')}</div>`,
  initial: { fabric: 0, pin: 0, wind: 40, weight: 25, weave: 2, revision: 0, kick: -100 },
  center: (s) => (s.immersive ? [0, 0] : [0, 0.043]),
  input(s, k, v, u) {
    s[k] = v;
    if (s.view === 3) seek(u, 0);
  },
  act(s, k, v, u) {
    if (['fabric', 'pin', 'weave'].includes(k)) s[k] = +v;
    if (k === 'fan') k = 'gust';
    if (k === 'gust') {
      s.kick = s.t;
      s.paused = false;
    }
    if (k === 'fresh') {
      s.revision++;
      s.kick = -100;
    }
    if (s.view === 3 && ['gust', 'fresh', 'pin'].includes(k)) seek(u, 0);
  },
  update(s, m, u) {
    if (s.view === 3) u.text('grip', '交织微距 · 平面拖动旋转');
    u.set({ weight: Math.round(m.weight), wind: m.wind.toFixed(1), texture: loom[s.weave] });
    if (u.root.dataset.renderer === 'static') u.set({ stretch: '—', grip: '静态机位' });
    for (const k of ['fabric', 'pin', 'weave']) u.choices(k, s[k]);
    for (const k of ['wind', 'weight']) u.range(k, s[k]);
    const swatch = '#' + m.fabric[1].toString(16).padStart(6, '0');
    u.root.style.setProperty('--swatch', swatch);
    if (u.$('.matrix').dataset.weave !== String(s.weave)) {
      u.$('.matrix').dataset.weave = s.weave;
      u.root
        .querySelectorAll('.matrix i')
        .forEach((e, i) => e.classList.toggle('warp', over(i % 12, Math.floor(i / 12), s.weave)));
    }
  },
});

/* SPDX-License-Identifier: MIT */
import {
  atlas,
  icon,
  field,
  command,
  num,
  mono,
  out,
  svg,
  scopeBox,
  graph,
  seq,
  pointer,
  labels,
  mark,
  ticks,
  clamp,
} from '../../shared/frontier/station.js';
import { presets, sample, period } from './lattice.js';
import { create } from './scene.js';
const cone = 'M2 9 12 3l10 6-10 6ZM2 15l10 6 10-6';
const logo = mark(
  '<path stroke-width="3" d="M24 3 43 13v22L24 45 5 35V13Z M14 8l19 10v22M14 40V18l19-10M14 18l10 6 9-6M24 24v21"/>',
);
const left = `<section class="lab-index"><small>SPECIMEN &nbsp; / &nbsp; C—02</small><h2>双层石墨烯</h2><p>旋转上层晶格，比较莫尔周期。</p></section>
<section class="angle-control">
 <div class="knob">
 ${scopeBox('knob', '拖动刻度盘调整两层晶格夹角')}
 <div><small>层间转角</small>${num('angle', '°')}</div>
 </div>
 <div class="nudge">${command('minus-angle', '减小角度', 'minus')}${command('scan', '扫角', 'play')}${command('plus-angle', '增大角度', 'plus')}</div>
 <input id="theta" type="range" aria-label="层间转角" min=".5" max="6" step=".01">
 ${ticks(['0.5°', '6.0°'])}
 <div class="angles">${presets.map((a, i) => `<button data-act="preset:${i}">${a.toFixed(1)}°</button>`).join('')}</div>
</section>
<section class="layers">
 <button data-act="top">${icon(cone)}<span>上层晶格</span><small>A</small><i></i></button>
 <button data-act="bottom">${icon(cone)}<span>下层晶格</span><small>B</small><i></i></button>
 ${field('gap', '分层展示', '%', 0, 100)}
</section>`;
const right = `<section class="formula">
 <div class="big"><label>莫尔周期　λ</label>${num('nm', 'nm')}<small>λ = a / [2 sin(θ/2)]</small></div>
 <div class="slope"><div class="legend">周期与转角 <small>nm / °</small></div>${scopeBox('slope', '转角与莫尔周期的关系')}${ticks(['0.5°', '3.25°', '6°'])}</div>
 <div class="extent">${labels([
   ['晶格常数', 'cell', 'nm'],
   ['超晶胞面积', 'area', 'nm²'],
 ])}
 ${command('modulate', '叠加配准色', 'grid')}</div></section>`;
atlas({
  title: '叠境',
  name: 'MOIRÉ / LAB',
  icon: cone,
  logo,
  heading: '<div class="paper-title">材料显微台 <i></i> <b>TWISTED BILAYER</b></div>',
  views: [
    ['双层', 'layers'],
    ['垂直', 'focus'],
    ['原子', 'orbit'],
    ['超胞', 'grid'],
    ['层间', 'box'],
  ],
  left,
  right,
  leftName: '转角控制',
  rightName: '晶格测量',
  initial: { theta: 2.3, top: true, bottom: true, modulate: true, gap: 64, scan: false, phase: 0 },
  inputs: ['gap'],
  center: () => [0.09, 0.098],
  portrait: (s, a) => [0, a < 1 ? 0.025 : 0],
  overlay: `<div class="reg-mark wide-only">${svg('0 0 48 48', '<path d="M24 1v46M1 24h46" stroke="currentColor"/><circle cx="24" cy="24" r="16" stroke="currentColor" fill="none"/>')}<span>${out('mode')}</span><b>${out('index')}</b></div>
 <div class="mobile-graphene compact-only">${command('minus-angle', '向左微调', 'minus')}${mono('angle', '°')}<span>λ</span>${mono('nm', 'nm')}${command('plus-angle', '向右微调', 'plus')}</div>`,
  init(u) {
    const change = (s, v) => {
      s.scan = false;
      s.theta = +clamp(v, 0.5, 6).toFixed(2);
    };
    pointer(u, 'knob', (x, y, s) => {
      const a = Math.atan2(x - 0.5, 0.5 - y);
      change(s, 3.25 + (a / 2.49) * 2.75);
    });
    pointer(u, 'slope', (x, y, s) => change(s, 0.5 + x * 5.5));
  },
  input(s, k, v, u) {
    if (k === 'theta') {
      s.scan = false;
      s.theta = v;
    }
    if (k === 'gap' && s.view === 2) u.go(0);
  },
  act(s, k, v, u) {
    const a = sample(s).angle;
    if (k === 'scan') {
      if (s.scan) s.theta = a;
      else {
        s.phase = Math.acos(clamp((3.25 - a) / 2.75, -1, 1)) - s.t * 0.29;
        s.paused = false;
      }
      s.scan = !s.scan;
    }
    if (k === 'preset' || k.endsWith('-angle')) {
      s.scan = false;
      s.theta =
        k === 'preset'
          ? presets[+v]
          : +clamp(a + (k === 'minus-angle' ? -0.05 : 0.05), 0.5, 6).toFixed(2);
    }
    if (['top', 'bottom', 'modulate'].includes(k)) {
      if (s.view === 3) u.go(1);
      s[k] = !s[k];
      if (!s.top && !s.bottom) s[k === 'top' ? 'bottom' : 'top'] = true;
    }
  },
  create,
  sample,
  update(s, m, u) {
    u.set({
      angle: m.angle.toFixed(2),
      nm: m.cycle.toFixed(2),
      area: m.area.toFixed(2),
      cell: '0.246',
      mode: ['层间距放大示意', '垂直观察', '碳键微距', '相对配准图', '侧向观察'][s.view],
      index: 'FIG. 0' + (s.view + 1),
    });
    u.range('theta', m.angle);
    u.choices('preset', presets.indexOf(m.angle));
    for (const k of ['scan', 'top', 'bottom', 'modulate']) u.pressed(k, s[k]);
    u.button(
      'scan',
      s.scan ? '停止扫角' : '扫角',
      s.scan ? 'pause' : 'play',
      s.scan ? '停止' : '扫角',
    );
    graph(u, 'slope', ({ stroke, bar, dot, fade }) => {
      const points = seq(150, (i) => [i / 149, 0.98 - period(0.5 + (i / 149) * 5.5) / 29.8]);
      for (let k = 0; k <= 3; k++) bar(0, 0.04 + k * 0.31, 1, 0.01, '#bbdfdb30');
      const x = (m.angle - 0.5) / 5.5,
        y = 0.98 - m.cycle / 29.8;
      stroke([[0, 1], ...points, [1, 1]], null, 0, fade(['#75ecdd66', '#75ecdd00']));
      stroke(points, '#81e8d7', 1.8);
      stroke(
        [
          [x, 0.02],
          [x, 1],
        ],
        '#ffb659',
      );
      dot(x, y, 3.5, '#ffb659');
    });
    graph(u, 'knob', ({ stroke, dot, w, label }) => {
      const xy = (a, d) => [0.5 + Math.sin(a) * d, 0.5 - Math.cos(a) * d];
      const angle = ((m.angle - 3.25) / 2.75) * 2.49;
      for (let k = 0; k <= 110; k++) {
        const a = -2.49 + (4.98 * k) / 110;
        stroke(
          [xy(a, k % 10 ? 0.444 : 0.406), xy(a, 0.484)],
          a > angle ? '#a4b9b7' : '#006d69',
          k % 10 ? 1 : 1.7,
        );
      }
      dot(0.5, 0.5, w * 0.36, '#fdfffc', '#d0ded8');
      dot(0.5, 0.5, w * 0.328, null, '#f3f6f4');
      stroke(
        seq(80, (i) => xy(-2.49 + ((angle + 2.49) * i) / 79, 0.36)),
        '#00867a',
        2.8,
      );
      dot(...xy(angle, 0.36), w * 0.033, '#ec6d36', '#ffffff');
      label('θ', 0.5, 0.86, '#00746c', 'center', 16);
    });
  },
});

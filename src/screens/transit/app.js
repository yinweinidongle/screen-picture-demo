/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mark,
  readout,
  mono,
  rule,
  out,
  num,
  command,
  field,
  scopeBox,
  graph,
  seq,
  ticks,
  rail,
  tabs,
  css,
} from '../../shared/frontier/station.js';
import { sample, bands, spectrum, lightcurve } from './spectrum.js';
import { create } from './scene.js';
const left = `<section class="ident"><small>TRANSITING EXOPLANET</small><h2>WASP-39 <em>b</em></h2><span>热气态巨行星　/　室女座</span></section>
<section class="observed">${rule('相对亮度', 'FLUX')}
${readout('light', '%')}
<div class="photometry">${scopeBox('light', '模拟凌星光变曲线')}${rail('phase', 0, 999, 1, '行星轨道位置')}</div>
${ticks(['入凌前', '凌中', '出凌后'])}
${command('mid', '定位凌中', 'focus')}${command('rim', '恒星边缘', 'orbit')}
</section>`;
const right = `<section class="spectra">
<div class="cursor-read"><label>选中波长</label>${num('wave', 'μm')}<strong>${out('gas')}</strong>
<div>凌星深度　${mono('depth', '%')}</div>
</div>
<div class="trace-box">
<div class="line-title"><b>红外透射光谱</b><span>模拟谱线 &nbsp; / &nbsp; 3.5 – 5.0 μm</span></div>
<div class="slide-curve">${scopeBox('infrared', 'WASP-39 b 红外吸收带示意，拖动选波长')}${rail('lambda', 3500, 5000, 5, '波长，纳米')}</div>
${ticks(['3.5', '3.8', '4.1', '4.4', '4.7', '5.0'])}
</div>
<div class="gas-control">${tabs('band', ['短波', 'CO₂', '长波'])}${field('haze', '云霾强度', '%', 0, 100)}${command('ring', '大气轮廓', 'orbit')}</div>
</section>`;
atlas({
  title: '星痕',
  name: 'EXOPLANET ARCHIVE',
  icon: 'orbit',
  logo: mark(
    '<circle cx="24" cy="24" r="17"/><path d="M8 16C15 26 35 35 45 30M3 17c5-2 11 0 15 3" stroke-width="2.2"/><circle cx="32" cy="28" r="4" fill="currentColor"/>',
  ),
  heading: '<small>OBSERVATION　/　03</small><b>系外行星大气光谱</b>',
  left,
  right,
  leftName: '凌星光变',
  rightName: '红外光谱',
  views: [
    ['掠影', 'orbit', 'LIMB'],
    ['凌星', 'sun', 'TRANSIT'],
    ['大气', 'layers', 'LAYER'],
    ['轨道', 'globe', 'ORBIT'],
    ['昼侧', 'moon', 'DAY'],
  ],
  initial: { haze: 18, ring: true, lambda: 4300 },
  inputs: ['haze'],
  start: 68.9,
  overlay: `<div class="wavelength-tag wide-only"><i></i>${mono('wave', 'μm')}<label>大气边缘放大示意</label></div>
 <div class="spectrometer compact-only">${num('wave', 'μm')}${out('gas')}<div>${scopeBox('mini', '模拟吸收带')}${rail('smallwave', 3500, 5000, 5, '调整红外波长')}</div></div>`,
  center: (s) => (s.view === 0 ? [0.047, 0.093] : [0.055, 0.1]),
  portrait: (s, a) => [0, a < 1 ? 0.042 : 0],
  sample,
  create,
  input(s, k, v) {
    if (k === 'phase') {
      s.paused = true;
      s.t = v * 0.084;
    }
    if (k === 'lambda' || k === 'smallwave') s.lambda = v;
  },
  visit(s, from, to) {
    // Start an automatic crossing just before the midpoint. Manual camera
    // changes never alter the phase chosen on the light curve.
    if (s.tour && to === 1) s.t = 38;
  },
  act(s, k, v, u) {
    if (k === 'band') s.lambda = bands[+v] * 1000;
    if (k === 'mid' || k === 'rim') {
      s.t = k === 'mid' ? 42 : 68.9;
      s.paused = true;
      u.go(k === 'mid' ? 1 : 0);
    }
    if (k === 'ring') s.ring = !s.ring;
  },
  update(s, m, u) {
    u.range('phase', m.phase * 1000);
    u.range('lambda', s.lambda);
    u.range('smallwave', s.lambda);
    u.choices('band', bands.indexOf(m.k));
    u.pressed('ring', s.ring);
    u.set({
      light: m.light.toFixed(3),
      gas: m.label,
      wave: m.k.toFixed(3),
      depth: m.depth.toFixed(3),
    });
    css(u, 'nm', (((m.k - 3.5) / 1.5) * 100).toFixed(2) + '%');
    graph(u, 'light', ({ dot, stroke, bar, fade }) => {
      const y = (p) => 0.13 + (100 - lightcurve(p, m.depth)) * 0.33;
      const points = seq(120, (k) => [k / 119, y(k / 119)]);
      for (let i = 0; i < 5; i++) bar(i * 0.25, 0, 0.003, 1, '#dbc1a93a');
      stroke([[0, 1], ...points, [1, 1]], null, 0, fade(['#ffb3724a', '#f08a3a05']));
      stroke(points, '#fbcbaa', 1.55);
      stroke(
        [
          [m.phase, 0],
          [m.phase, 1],
        ],
        '#ffffff9e',
      );
      dot(m.phase, y(m.phase), 3.2, '#ffac53', '#fff4da');
    });
    for (const id of ['infrared', 'mini'])
      graph(u, id, ({ dot, stroke, bar, fade, h }) => {
        const y = (x) => 0.915 - (spectrum(x * 1.5 + 3.5, s.haze) - 2.055) * 4.38;
        const a = seq(180, (k) => [k / 179, y(k / 179)]);
        const x = (m.k - 3.5) / 1.5;
        for (let k = 0; k < 6; k++) bar(k * 0.2, 0, 0.0016, 1, '#ffedd532');
        for (let k = 0; k < 4; k++) bar(0, 0.18 + k * 0.25, 1, 0.85 / h, '#ffe5b72c');
        stroke([[0, 1], ...a, [1, 1]], null, 0, fade(['#ffa44580', '#ef8d3320', '#d2674a04']));
        for (let i = 1; i < 63; i++) {
          let d = i / 63,
            b = y(d) + 0.057 * Math.cos(238 * d);
          stroke(
            [
              [d, b - 0.04],
              [d, b + 0.04],
            ],
            '#d3d7f445',
          );
          dot(d, b, 1.44, '#ffd19aa0');
        }
        stroke(a, fade(['#91dfff', '#99ecec', '#f68654', '#ffd082'], true), 1.65);
        bar(0, 0.97, 1, 0.03, fade(['#2b75ab', '#48b692', '#eeaa66', '#ce6042', '#762133'], true));
        stroke(
          [
            [x, 0.02],
            [x, 1],
          ],
          '#ffd394',
          1.2,
        );
        dot(x, y(x), 4.2, '#f8bc7d', '#fff5d1');
      });
  },
});

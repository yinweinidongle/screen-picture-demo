/* SPDX-License-Identifier: MIT */
import {
  atlas,
  num,
  mono,
  out,
  mark,
  tabs,
  guide,
  command,
  scopeBox,
  graph,
  pointer,
  seq,
  lines,
  ticks,
  rail,
  icon,
  clamp,
} from '../../shared/frontier/station.js';
import { sample, widths, field as osc, pulse } from './wave.js';
import { create } from './scene.js';
const waveform = (n, x, w) =>
  lines(n, (i) => `${i ? 'L' : 'M'}${i * x} ${23 + osc(i - 32, 8, w) * 19}`);
const left = `<section class="optical">
 <div class="rack-title"><b>双脉冲场</b>${guide(['IR', '#fa633d'], ['XUV', '#73c6ff'])}</div>
 ${scopeBox('waveform', '红外及极紫外电场波形')}
 ${ticks(['−1,500', '0', '+1,500 as'])}
 </section>
 <section class="delay">
 <div class="rack-title">脉冲延迟 <span>DELAY</span>${command('scan', '连续扫描', 'wave')}</div>
 <div class="read-time">${command('back', '减少延迟', 'minus')}${num('delay', 'as')}${command('forward', '增加延迟', 'plus')}</div>
 ${rail('delay', 0, 1000, 5, '延迟，阿秒')}
 ${ticks(['0', '250', '500', '750', '1,000'])}
 </section>`;
const right = `<section class="fmap">
 <div class="rack-title"><b>能谱投影</b><span>SIM &nbsp; ${mono('energy', 'eV')}</span></div>
 ${scopeBox('map', '探测延迟与能量的模拟谱图')}
 ${ticks(['0', '500', '1,000 as'])}</section>
 <section class="laser">
 <div class="rack-title">脉宽 <span>FWHM / as</span></div>
 ${tabs('width', widths.map(String))}
 <div class="rack-title">光路通道</div>
 ${tabs('channel', ['双束', 'IR', 'XUV'])}</section>`;
atlas({
  title: '阿秒光脉冲',
  name: 'ATTOSECOND LAB',
  logo: mark(`<path d="${waveform(65, 0.75, 22)}" stroke-width="2.15"/>`),
  icon: 'wave',
  heading: `<span>电子动力学</span><i></i><b>XUV &nbsp; × &nbsp; IR</b>`,
  left,
  right,
  leftName: '脉冲延迟',
  rightName: '能谱控制',
  views: [
    ['光路', 'wave', '01'],
    ['入射', 'focus', '02'],
    ['靶区', 'power', '03'],
    ['收集', 'radar', '04'],
    ['俯视', 'grid', '05'],
  ],
  initial: { delay: 745, width: 1, channel: 0, sweep: false, startPhase: 0 },
  start: 8.14,
  groups: ['channel', 'width'],
  center: () => [-0.047, 0.108],
  portrait: (s, a) => [0, a < 1 ? 0.038 : 0],
  overlay: `<div class="laser-stamp wide-only"><div><span>时间尺度</span> 10⁻¹⁸ s</div><b>${out('scope')}</b><small>时空尺度夸张 · 模拟</small></div>
 <div class="laser-mobile compact-only"><span>延迟</span>${num('delay', 'as')}${command('scan', '扫描', 'wave')}${rail('delay-small', 0, 1000, 5, '脉冲延迟')}</div>`,
  create,
  sample,
  init(u) {
    pointer(u, 'map', (x, y, s) => {
      s.sweep = false;
      s.delay = 5 * Math.round(x * 200);
    });
  },
  act(s, k, v, u) {
    const d = sample(s).delay;
    if (k === 'back' || k === 'forward') {
      s.delay = clamp(d + (k === 'back' ? -5 : 5), 0, 1000);
      s.sweep = false;
    }
    if (k === 'scan') {
      if (s.sweep) s.delay = d;
      else {
        s.startPhase = Math.acos(1 - d / 500) - s.t * 0.61;
        s.paused = false;
      }
      s.sweep = !s.sweep;
    }
  },
  input(s, k, v) {
    s.sweep = false;
    s.delay = v;
  },
  update(s, m, u) {
    u.set({
      delay: m.delay,
      energy: m.energy.toFixed(2),
      scope: ['光路总览', '入射光阑', '相互作用区', '电子收集环', '光学平台'][s.view],
    });
    u.range('delay', m.delay);
    u.range('delay-small', m.delay);
    u.pressed('scan', s.sweep);
    graph(u, 'waveform', ({ bar, stroke }) => {
      for (let i = 0; i < 13; i++) bar(i / 12, 0, 0.002, 1, '#808ac72e');
      for (let i = 0; i < 5; i++) bar(0, i / 4, 1, 0.01, '#808ac733');
      for (let i = 0; i < 2; i++) {
        if (s.channel && s.channel !== i + 1) continue;
        const col = i ? '#6abaff' : '#ff7046';
        const f = (x) => x * 3000 - 1500 - (i ? m.delay : 0);
        const w = i ? m.width : 765;
        stroke(
          seq(220, (k) => [k / 219, 0.5 - 0.425 * Math.sqrt(pulse(f(k / 219), w))]),
          col + '57',
        );
        stroke(
          seq(480, (k) => [k / 479, 0.5 - 0.43 * osc(f(k / 479), i ? 69 : 590, w)]),
          col,
          1.7,
        );
      }
    });
    graph(u, 'map', ({ w, h, bar, stroke, dot, g }) => {
      const c = u.$('#map');
      const key = [w, h, m.width].join('/');
      if (key !== c._key) {
        const off = document.createElement('canvas');
        off.width = 216;
        off.height = 72;
        const q = off.getContext('2d'),
          data = q.createImageData(off.width, off.height);
        for (let y = 0; y < 72; y++)
          for (let x = 0; x < 216; x++) {
            const d = y / 72 - 0.5 + 0.3 * Math.cos(((x / 216) * Math.PI) / 1.2);
            const t =
              Math.exp((-d * d) / (0.011 + 0.025 * m.spread)) *
              (0.89 + 0.11 * Math.cos(d * 62 + x * 0.13));
            data.data.set(
              [16 + 227 * t ** 2, 20 + t * 115 + 82 * t ** 5, 40 + 175 * Math.sin(t * 2.94), 255],
              (y * 216 + x) * 4,
            );
          }
        q.putImageData(data, 0, 0);
        c._key = key;
        c._layer = off;
      }
      g.drawImage(c._layer, 0, 0, w, h);
      const x = m.delay / 1000;
      stroke(
        [
          [x, 0],
          [x, 1],
        ],
        '#ffefc9',
        1.4,
      );
      dot(x, 0.5 - 0.3 * m.streak, 3.65, '#ffb36a', '#fff');
    });
  },
});

/* SPDX-License-Identifier: MIT */
import {
  room,
  plotKeys,
  panel,
  dial,
  title,
  crest,
  out,
  num,
  metric,
  field,
  toggler,
  choice,
  scopeBox,
  graph,
  scope,
  ring,
  ticksRadial,
  samples2,
  ticks,
  listenPlot,
  tau,
} from '../../shared/atelier/control.js';
import { create } from './scene.js';
import { contraction, swim } from './pulse.js';

room({
  title: '浮光 · 水母观测舱',
  name: 'PELAGIC OBSERVATORY',
  icon: 'wave',
  logo: crest(
    `<path d="M6 24a18 18 0 0 1 36 0Q24 34 6 24ZM12 26Q13 11 24 6q11 6 12 20M8 19q16 8 32 0M18 29c1 6-8 6-5 12M23 30c2 6-5 6-2 15M29 29c-2 6 7 8 3 13M36 27q3 2 3 6"/><circle cx="17" cy="15" r=".9" fill="currentColor"/>`,
  ),
  heading: `<i></i>海洋生命观测　 <b>01</b>　藻蓝水域<i></i>`,
  leftName: '律动',
  rightName: '光场',
  views: [
    ['漂游', 'wave'],
    ['伞顶', 'focus'],
    ['口腕', 'layers'],
    ['伞缘', 'camera'],
    ['群落', 'orbit'],
  ],
  initial: {
    turn: 0.68,
    pulse: 26,
    drift: 42,
    palette: 0,
    filament: true,
    labels: false,
    clock: 0,
  },
  controls: ['pulse', 'drift'],
  selectors: ['palette'],
  switches: ['filament', 'labels'],
  left: panel(
    title('伞体律动', 'PULSATION') +
      dial(
        'beat',
        '一轮收缩与舒张的进度',
        `<span class="life">${out('pulse')}</span><small>次 / 分钟</small>`,
      ) +
      metric('伞体直径', 'width', 'cm') +
      scopeBox('cycle', '可拖动的收缩曲线') +
      ticks(['收缩', '舒张', '静息']) +
      field('pulse', '脉动频率', '次/分', 10, 55),
    'rhythm',
  ),
  right: panel(
    title('观测光谱', 'SPECTRUM') +
      choice('palette', ['霞光', '冰蓝', '紫晶'], 'spectra') +
      field('drift', '水流强度', '%', 0, 100) +
      toggler('filament', '发光触须', 'sun') +
      toggler('labels', '结构标注', 'info'),
    'water',
  ),
  actions: `<div class="telemetry"><span>伞缘收缩</span>${num('flex', '%')}<i></i>${out('stage')}</div>`,
  sample: swim,
  create,
  init(u) {
    function phaseAt(s, x) {
      s.turn = Math.floor(s.turn) + Math.min(0.9999, x);
      s.paused = true;
      s.tour = false;
    }
    listenPlot(u, 'cycle', (x) => phaseAt(u.s, x));
    plotKeys(u, 'cycle', {
      current: (s, m) => Math.round(m.phase * 100),
      change: (s, v) => phaseAt(s, v / 100),
      describe: (v) => '脉动相位 ' + v + '%',
    });
  },
  animate(s, m, u, dt) {
    if (!s.paused) {
      s.turn += (dt * s.pulse) / 60;
      s.clock += dt * (0.4 + s.drift / 70);
    }
  },
  update(s, m, u) {
    u.set({
      width: m.width.toFixed(1),
      flex: m.flex.toFixed(1),
      stage: m.phase < 0.31 ? '收缩期' : m.phase < 0.91 ? '舒张期' : '静息期',
    });
    scope(u, 'beat', (g, w, h) => {
      const r = w * 0.464,
        start = -Math.PI * 0.5;
      g.translate(w / 2, h / 2);
      ticksRadial(g, r, 60, 0, tau, '#bbdeed66', w * 0.006);
      ring(g, r * 0.82, 0, tau, w * 0.011, '#b5e9e52b');
      ring(g, r * 0.82, start, start + tau * m.phase, w * 0.015, '#82f3f6');
      ring(g, r * (0.61 - 0.05 * m.k), 0, tau, w * 0.004, '#94fffa4f');
      const a = start + tau * m.phase;
      g.fillStyle = '#ffe5bb';
      g.shadowColor = '#ffa477';
      g.shadowBlur = w * 0.04;
      g.beginPath();
      g.arc(r * 0.82 * Math.cos(a), r * 0.82 * Math.sin(a), r * 0.049, 0, tau);
      g.fill();
    });
    graph(u, 'cycle', ({ bar, dot, stroke, fade }) => {
      for (let i = 0; i < 4; i++) bar(0, 0.1 + i * 0.268, 1, 0.012, '#b2cde924');
      const path = samples2(120, (t) => 0.902 - 0.78 * contraction(t));
      stroke([[0, 1], ...path, [1, 1]], null, 0, fade(['#48ded982', '#31ded609']));
      stroke(path, '#97effa', 1.8);
      bar(m.phase, 0, 0.004, 1, '#ffe3c577');
      dot(m.phase, 0.902 - m.k * 0.78, 3.8, '#ffb586', '#fff5e2');
    });
  },
});

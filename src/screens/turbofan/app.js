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
  field,
  toggler,
  choice,
  scopeBox,
  graph,
  scope,
  ring,
  ticksRadial,
  ticks,
  listenPlot,
  tau,
  seq,
  bit,
  seek,
} from '../../shared/atelier/control.js';
import { create } from './scene.js';
import { cycle, banks } from './cycle.js';

const gauge = (id, caption) =>
  dial(
    'dial' + id,
    caption + '转速百分比',
    `<label>${caption}</label>${num(id, '%')}<small>${out(id + 'rpm')} RPM</small>`,
  );
room({
  title: '焰轴 · 涡扇发动机',
  name: 'AERO  /  ENGINE LAB',
  icon: 'orbit',
  logo: crest(
    `<circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="5"/>${seq(12, (i) => `<path transform="rotate(${i * 30} 24 24)" d="M23 19q-4-5-10-7l6-5q6 6 6 12Z" fill="currentColor" stroke="none"/>`).join('')}`,
  ),
  heading: `<span>AT–22</span>　高涵道比 · 双转子`,
  leftName: '发动机',
  rightName: '热剖面',
  views: [
    ['总览', 'layers', 'SYSTEM'],
    ['风扇', 'orbit', 'FAN'],
    ['压气机', 'focus', 'HPC'],
    ['燃烧室', 'sun', 'BURNER'],
    ['尾喷管', 'wave', 'NOZZLE'],
  ],
  initial: {
    throttle: 74,
    spread: 78,
    layout: 1,
    air: true,
    notes: false,
    lowAngle: 0.1,
    highAngle: 0,
    flow: 0,
    probe: 3,
  },
  controls: ['throttle', 'spread'],
  selectors: ['layout'],
  switches: ['air', 'notes'],
  left: panel(
    `<div class="thrust">${title('推力', 'THRUST')}${num('thrust', 'kN')}${field('throttle', '油门', '%', 0, 100)}</div><div class="two">${gauge('n1', 'N1 低压')}${gauge('n2', 'N2 高压')}</div>`,
    'power',
  ),
  right: panel(
    `<div class="temperature">${title('沿程温度', '°C')}<div class="temp-label">${out('zone')}　${num('probe', '°C')}</div>${scopeBox('profile', '沿压气、燃烧、膨胀流程拖动取样')}${ticks(banks)}</div>
  <div class="toggles">${choice('layout', ['整机', '剖切', '拆解'])}${field('spread', '轴向间距', '%', 0, 100)}
  <div class="flags">${toggler('air', '气流', 'wave')}${toggler('notes', '标注', 'info')}</div></div>`,
    'thermal',
  ),
  actions: `<div class="run"><b>TEST　07</b><i></i>转子慢放　1 / 180</div>`,
  sample: cycle,
  create,
  center: (s) => [0, s.view === 0 ? 0.043 : 0.068],
  portrait: () => [0, 0.015],
  init(u) {
    listenPlot(u, 'profile', (x) => {
      u.s.probe = Math.max(0, Math.min(5, Math.round((x - 0.055) / 0.178)));
    });
    plotKeys(u, 'profile', {
      max: banks.length - 1,
      current: (s) => s.probe,
      change: (s, v) => {
        s.probe = v;
      },
      describe: (v, m) => banks[v] + ' ' + m.temps[v].toFixed(0) + ' °C',
    });
  },
  visit(s, prev, i) {
    s.probe = [3, 1, 2, 3, 5][i];
    if (i === 2 || i === 3) {
      if (!s.layout) s.layout = 1;
    }
  },
  act(s, k, v, u) {
    if (k === 'layout' && (v !== 1 || s.view !== 0)) seek(u, 0);
    if (k === 'notes' && s.notes) {
      s.layout = Math.max(1, s.layout);
      seek(u, 0);
    }
  },
  input(s, k, v, u) {
    if (k === 'spread') {
      s.layout = 2;
      if (s.view !== 0) seek(u, 0);
    }
  },
  animate(s, m, u, dt) {
    if (!s.paused) {
      s.lowAngle += (dt * m.lp * tau) / 10800;
      s.highAngle += (dt * m.hp * tau) / 10800;
      s.flow += dt * (0.44 + m.k);
    }
  },
  update(s, m, u) {
    const i = s.probe;
    u.set({
      thrust: m.thrust.toFixed(1),
      probe: m.temps[i].toFixed(0),
      zone: banks[i],
      n1: m.n1.toFixed(1),
      n2: m.n2.toFixed(1),
      n1rpm: Math.round(m.lp),
      n2rpm: Math.round(m.hp),
    });
    bit(u, 'split', s.layout === 2);
    for (const key of ['n1', 'n2']) {
      scope(u, 'dial' + key, (g, w, h) => {
        const a = tau * 0.379,
          b = tau * 1.121,
          r = w * 0.462,
          f = a + ((b - a) * m[key]) / 100;
        const c = key === 'n1' ? '#7be6ff' : '#ffa464';
        g.translate(w * 0.5, h * 0.548);
        ticksRadial(g, r, 45, a, b, '#b5ccdc99', w * 0.008);
        ring(g, 0.847 * r, a, b, w * 0.035, '#475668');
        ring(g, 0.847 * r, a, f, w * 0.036, c);
        ring(g, r * 0.993, f - 0.024, f + 0.024, w * 0.076, c);
      });
    }
    graph(u, 'profile', ({ bar, stroke, dot, fade }) => {
      for (let j = 0; j < 4; j++) bar(0.04, 0.1 + j * 0.276, 0.92, 0.014, '#c3d7e72d');
      const pts = m.temps.map((v, k) => [0.055 + k * 0.178, 0.924 - v / 1770]);
      const gradient = fade(['#ff7d3f', '#ffba71', '#73defb']);
      stroke([[0.055, 0.94], ...pts, [0.945, 0.94]], null, 0, fade(['#ff854877', '#ff8b4c0c']));
      stroke(pts, gradient, 2.22);
      bar(pts[i][0], 0, 0.004, 0.98, '#d2ecff9c');
      pts.forEach(([x, y], k) =>
        dot(x, y, i === k ? 4.4 : 2.52, k < 2 ? '#92ecff' : '#ff9a54', k === i ? 'white' : null),
      );
    });
  },
});

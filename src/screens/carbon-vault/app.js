/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mark,
  rule,
  num,
  icon,
  command,
  rail,
  field,
  ticks,
  scopeBox,
  graph,
  pointer,
  seq,
  seek,
} from '../../shared/frontier/station.js';
import { layers, wells, sample, reading } from './strata.js';
import { create } from './scene.js';
const left = `<section class="earth-index">
 <p>STORAGE &nbsp; SIMULATION</p><h2>CO<sub>2</sub> <span>/ C</span></h2>
 <label>羽流投影面积</label>${num('area', 'km²')}
 </section>
 <section class="probe"><h3>储层监测井</h3><small>局部饱和度 · 模拟值</small>
 <div class="probes">${wells.map(([id], i) => `<button data-act="well:${i}"><i></i>${id}${num('p' + i, '%')}</button>`).join('')}</div>
 ${scopeBox('saturation', '三口监测井的局部饱和度随年份的变化')}${ticks(['0', '10', '20', '30', '40 年'])}
 </section>`;
const right = `<section class="strata">
 ${rule('地层档案', 'STRATA')}
 ${layers.map(([name, n, c], i) => `<button data-act="rock:${i}" style="--c:#${c.toString(16)}"><b>${n}</b><i></i>${name}</button>`).join('')}
 <div class="spacing">${field('lift', '层间分离', '%', 0, 100)}</div>
 </section>
 <section class="keyset">${command('plume', '羽流', 'drop')}${command('tags', '井标', 'focus')}</section>`;
const actions = `<div class="playback">${command('evolve', '推演', 'play')}
<div class="age"><label>模拟年</label>${num('elapsed', 'yr')}</div>
<div class="progress">${rail('year', 0, 40, 0.1, '封存模拟年份')}${ticks(['0', '10', '20', '30', '40'])}</div></div>`;
atlas({
  title: '地质封存',
  name: 'CARBON VAULT',
  icon: 'layers',
  logo: mark(
    `<path d="M3 11 24 2l21 9-21 10ZM3 19l21 10 21-10M3 27l21 10 21-10M3 35l21 10 21-10"/>`,
  ),
  heading: '<b>二氧化碳地下运移</b><span>RESERVOIR &nbsp; MODEL</span>',
  views: [
    ['地层总览', 'layers'],
    ['井场', 'tower'],
    ['纵剖', 'grid'],
    ['储层平面', 'radar'],
    ['羽流', 'drop'],
  ],
  left,
  right,
  actions,
  leftName: '监测井',
  rightName: '地层档案',
  initial: { rock: 0, well: 1, lift: 72, year: 26, evolve: false, plume: true, tags: true },
  start: 1.53,
  inputs: ['year', 'lift'],
  groups: ['well', 'rock'],
  sample,
  create,
  center: () => [0.0, 0.013],
  init(u) {
    pointer(u, 'saturation', (x, y, s) => {
      s.evolve = false;
      s.year = Math.round(400 * x) / 10;
    });
  },
  input(s, k) {
    if (k === 'year') s.evolve = false;
  },
  animate(s, m, u, dt) {
    if (!s.paused && s.evolve) {
      s.year = Math.min(40, s.year + dt * 1.72);
      if (s.year >= 40) s.evolve = false;
    }
  },
  act(s, k, v, u) {
    if (k === 'tags' || k === 'plume') s[k] = !s[k];
    if (k === 'evolve') {
      s.evolve = !s.evolve;
      if (s.evolve) {
        s.paused = false;
        if (s.year >= 40) s.year = 0;
      }
    }
    if (k === 'rock') {
      seek(u, [1, 2, 2, 3, 2][s.rock]);
      s.rock = +v;
    }
  },
  visit(s, f, to) {
    s.rock = [0, 0, 2, 3, 3][to];
    if (to >= 3) s.plume = true;
  },
  update(s, m, u) {
    u.set({ area: m.area.toFixed(2), elapsed: s.year.toFixed(1) });
    for (let j = 0; j < 3; j++) u.text('p' + j, m.readings[j].toFixed(1));
    for (const k of ['evolve', 'tags', 'plume']) u.pressed(k, s[k]);
    u.button(
      'evolve',
      s.evolve ? '暂停推演' : '推演',
      s.evolve ? 'pause' : 'play',
      s.evolve ? '停止' : '推演',
    );
    graph(u, 'saturation', ({ stroke, bar, dot }) => {
      for (let i = 0; i < 4; i++) bar(0, i / 3, 1, 0.008, '#c1f1e329');
      stroke(
        [
          [m.p, 0],
          [m.p, 1],
        ],
        '#e2fffac2',
      );
      for (let i = 0; i < 3; i++) {
        const c = ['#d79d66', '#7bffd9', '#aaa6fc'][i],
          f = (x) => 0.94 - 0.91 * reading(wells[i][1], wells[i][2], x);
        stroke(
          seq(110, (j) => [j / 109, f(j / 109)]),
          c,
          s.well === i ? 2.5 : 1,
        );
        dot(m.p, f(m.p), s.well === i ? 3.4 : 1.84, c);
      }
    });
  },
});

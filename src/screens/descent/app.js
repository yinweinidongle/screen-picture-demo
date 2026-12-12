/* SPDX-License-Identifier: MIT */
import {
  bench,
  scope,
  scopeBox,
  num,
  segments,
  svg,
  rail,
  command,
  icon,
  out,
  graticule,
  strip,
} from '../../shared/prism/ui.js';
import { times, run, rider, pace, format, diff, sample, duration } from './race.js';
import { create } from './scene.js';
const logo = svg(
  '0 0 48 48',
  '<path fill="#ecff22" d="M2 37 25 5H38L15 37ZM20 37 35 16 46 37H34L32 31 28 37Z"/>',
);
const left = `<section class="player">
 <h2><b>07</b><span>凌峰 &nbsp; / &nbsp; A 线</span><i>GS</i></h2>
 <div class="velocity"><div>${num('velocity', 'km/h')}</div>
 <div class="lean"><small>压弯角</small>${num('angle', '°')}</div>
 <div class="gate"><small>旗门</small>${num('gate', '/ 17')}</div></div>
 ${scopeBox('pace', '滑行速度曲线和标杆速度')}
 <div class="score">${command('ghost', '对照线 B', 'route')}${segments('speed', ['¼×', '½×', '1×'])}</div>
 </section>`;
const right = `<section class="ranking"><h2><span>分段计时</span><i>Δ &nbsp; B</i></h2>
 <div class="splits">${times.map((v, i) => `<button data-act="lap:${i}"><span>${i === 4 ? 'FIN' : 'S0' + (i + 1)}</span><b>${format(rider[v * 4].t)}</b><em>${diff(rider[v * 4].t - pace[v * 4].t)}</em></button>`).join('')}</div>
 <div class="duel"><small>A − B</small><b>${out('delta')}</b></div>
 </section>`;
const overlay = `<div class="compact-only ski-clock"><em>07</em> ${num('velocity', 'km/h')}<span>旗门 ${out('gate')}/17</span> ${command('duel', '对照 B', 'route')}</div><div class="race-clock"><b>${out('counter')}</b><span>${out('lap')}</span></div>
 <div class="comment wide-only"><i></i> 赛事回放 <span>雪岭 · 大回转</span></div>`;
bench({
  title: '凌峰 · 高山滑雪',
  name: 'ALPINE  /  GS',
  icon: 'mountain',
  logo,
  views: [
    ['跟拍', 'camera'],
    ['正面', 'focus'],
    ['头盔', 'mountain'],
    ['侧翼', 'layers'],
    ['航拍', 'radar'],
  ],
  leftName: '选手数据',
  rightName: '分段计时',
  left,
  right,
  overlay,
  create,
  sample,
  start: 8.11,
  initial: { shift: 0, ghost: false },
  ground: `<div class="replay">${command('again', '重赛', 'reset')}<div class="track">${rail('timepoint', 0, +duration.toFixed(2), 0.01, '拖动定位滑行时间')}${times.map((d) => `<i style="left:${(rider[d * 4].t / duration) * 100}%"></i>`).join('')}</div><small>${out('meters')} m</small></div>`,
  input(s, k, v) {
    if (k === 'timepoint') {
      s.shift = (v >= +duration.toFixed(2) ? duration : v) - s.t;
      s.paused = true;
      s.tour = false;
    }
  },
  act(s, k, v) {
    if (k === 'again') {
      s.shift = -s.t;
      s.paused = false;
      s.tour = false;
    }
    if (k === 'ghost' || k === 'duel') s.ghost = !s.ghost;
    if (k === 'speed') s.rate = [0.25, 0.5, 1][v];
    if (k === 'lap') {
      s.shift = rider[times[+v] * 4].t - s.t;
      s.paused = true;
      s.tour = false;
    }
  },
  update(s, m, u) {
    const p = m.lead;
    u.set({
      velocity: (p.v * 3.6).toFixed(1),
      angle: Math.round(Math.abs(p.lean) * 57.296),
      gate: m.gate,
      delta: diff(m.delta),
      meters: Math.min(run, p.d).toFixed(0),
      lap: m.split < 0 ? 'FINISH' : 'S0' + (m.split + 1),
    });
    u.choices('lap', m.split < 0 ? 4 : m.split);
    u.choices('speed', [0.25, 0.5, 1].indexOf(s.rate));
    u.pressed('ghost', s.ghost);
    u.pressed('duel', s.ghost);
    u.root.dataset.ghost = s.ghost;
    u.range('timepoint', m.time);
    scope(u, 'pace', (g, w, h) => {
      graticule(g, w, h, 10, 3, '#bbddff1c');
      const at = (x) => Math.round(x * run * 4);
      strip(g, w, h, (x) => (rider[at(x)].v - 8) / 19, '#717e94');
      if (s.ghost) strip(g, w, h, (x) => (pace[at(x)].v - 8) / 19, '#38deff');
      const x = (p.d / run) * w;
      g.beginPath();
      g.rect(0, 0, x, h);
      g.clip();
      strip(g, w, h, (x) => (rider[at(x)].v - 8) / 19, '#eeff2d', 0.28);
      g.fillStyle = '#fff';
      g.fillRect(x - 1.5, 0, 1.5, h);
    });
  },
  animate(s, m, u) {
    u.text('counter', format(m.time));
  },
});

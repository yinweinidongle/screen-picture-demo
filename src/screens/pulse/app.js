/* SPDX-License-Identifier: MIT */
import {
  bench,
  command,
  scopeBox,
  scope,
  svg,
  litPath,
  num,
  field,
  out,
  stats,
  icon,
  listenPlot,
  graticule,
  strip,
} from '../../shared/prism/ui.js';
import { mod, tau } from '../../shared/voyage/math.js';
import { sample, timing, phases, bounds, cycle, traceAt } from './cycle.js';
import { create } from './scene.js';
const logo = svg(
  '0 0 48 48',
  '<path fill="currentColor" d="M24 42C18 37 2 26 2 15C2 3 18 0 24 11C31 0 46 3 46 15C46 26 30 37 24 42Z"/><path d="M2 23h13l4-8 6 16 5-12 3 4h13" fill="none" stroke="#28101b" stroke-width="2.7"/>',
);
const pulse = 'M1 12h6l3-8 5 16 3-8h5';
const line = 'M5 52H68L79 41L85 55L97 6L108 76L117 52H194L203 45L209 55L221 6L230 77L240 52H340';
const left = `<section class="monitor">
  <h2>${icon(pulse)} 心电监护 <small>ECG &nbsp; II</small></h2>
  <div class="hr">${num('rate', 'BPM')}<i>${icon('M12 21C-10 6 7-2 12 7C17-2 34 6 12 21Z')}</i><span>模拟心率</span></div>
  ${scopeBox('ecg', '模拟心电信号')}
  <div class="ticks"><small>−3 s</small><small>−2</small><small>−1</small><small>0 s</small></div>
  ${field('bpm', '心率', '次 / 分', 45, 144)}
  ${field('stroke', '每搏量', 'mL', 45, 95)}
</section>
<section class="pv">
  <h2>左心室容积 <small>LV &nbsp; / &nbsp; mL</small></h2>
  <div class="reading-line">${num('volume', 'mL')}<small>${out('phase')}</small></div>
  ${scopeBox('volume-wave', '左心室容积随周期的变化')}
  ${stats([
    ['心输出量', 'output', 'L/min'],
    ['周期时长', 'duration', 'ms'],
  ])}
</section>`;
const phaseWheel = svg(
  '0 0 200 200',
  `<g fill="none" stroke="#dccddd" opacity=".28"><circle cx="100" cy="100" r="96" stroke-dasharray=".84 4.19" stroke-width="4"/><circle cx="100" cy="100" r="68" stroke-width=".5"/></g>
<g fill="none" stroke-width="9" transform="rotate(-90 100 100)">${phases.map((name, i) => `<circle id="sector${i}" cx="100" cy="100" r="80" stroke="${['#ffd1aa', '#ff838f', '#ef3e5e', '#b792e1', '#6db3ff'][i]}" pathLength="100" stroke-dasharray="${(bounds[i + 1] - bounds[i]) * 100 - 1} 100" stroke-dashoffset="${-bounds[i] * 100}" />`).join('')}</g><g id="needle"><path d="M100 5v27" stroke="white" stroke-width="1"/><circle cx="100" cy="20" r="4" fill="white" /></g>`,
);
const route = svg(
  '0 0 240 68',
  `<g stroke-width="1.55" color="#66b8ff">${litPath('M21 29 C52 35 47 10 68 10 S97 60 119 52 Q133 48 139 34', 17, -0.45)}</g><g stroke-width="1.55" color="#ff6472">${litPath('M142 32 C160 5 182 4 199 21 Q216 39 219 34', 20, -1.5)}</g>
<g stroke="#fff8" fill="#182333"><circle cx="21" cy="29" r="6"/><circle cx="140" cy="33" r="6"/><circle cx="219" cy="34" r="6"/></g>`,
);
const right = `<section class="rhythm"><h2>心动周期<small>01 — 05</small></h2>
 <div class="cycle" id="phase-clock" title="拖动定位到一个心动时刻">${phaseWheel}<button data-act="slow" title="切换慢放" aria-label="切换慢放"><div>${num('pct', '%')}<b>${out('phase')}</b></div></button></div>
 <div class="parts">${phases.map((p, i) => `<button data-act="phase:${i}"><span>0${i + 1}</span>${p}<small>${out('ms' + i)} ms</small></button>`).join('')}</div></section>
 <button class="circuit" data-act="view:2"><span>循环路径 ${icon('next', 14)}</span>${route}<div><small>右心</small><small>肺循环</small><small>左心</small></div></button>`;
const update = (s, m, u) => {
  u.set({
    focus: ['整体形态', '四腔结构', '血流方向', '冠脉细节', '随红细胞穿行'][s.view],
    rate: s.bpm,
    bpm: s.bpm,
    stroke: s.stroke,
    output: m.output.toFixed(2),
    volume: m.volume.toFixed(1),
    duration: Math.round(m.duration),
    pct: Math.round(m.k * 100),
    phase: phases[m.phase],
    speed: s.rate === 1 ? '1.0×' : '0.25×',
  });
  for (const k of ['bpm', 'stroke']) u.range(k, s[k]);
  u.choices('phase', m.phase);
  phases.forEach((p, i) => {
    u.text('ms' + i, Math.round(m.duration * (bounds[i + 1] - bounds[i])));
    u.$('#sector' + i).style.opacity = i === m.phase ? '1' : '.33';
  });
  u.pressed('slow', s.rate < 1);
};
function animate(s, m, u) {
  u.$('#needle').setAttribute('transform', 'rotate(' + m.k * 360 + ' 100 100)');
  u.$('.hr i').style.transform = 'scale(' + (1 + m.beat * 0.3) + ')';
  for (const id of ['ecg', 'tracing'])
    scope(u, id, (g, w, h) => {
      graticule(g, w, h, 30, 11, '#f589912c');
      const fn = (x) => 0.32 + 0.58 * traceAt(mod(m.elapsed - ((1 - x) * 3 * s.bpm) / 60));
      g.shadowColor = '#fb4057';
      g.shadowBlur = 5;
      strip(g, w - 4, h, fn, '#ff6378', 0, 540);
      g.fillStyle = '#fff4ed';
      g.beginPath();
      g.arc(w - 4, h * (1 - fn(1)), 2.6, 0, tau);
      g.fill();
    });
  scope(u, 'volume-wave', (g, w, h) => {
    graticule(g, w, h, 8, 3);
    const fn = (x) => 0.1 + (cycle(x).chamber * 0.79 * s.stroke) / 95;
    strip(g, w, h, fn, '#81c2ff', 0.38);
    g.beginPath();
    g.strokeStyle = '#ffffff6e';
    g.moveTo(w * m.k, 0);
    g.lineTo(w * m.k, h);
    g.stroke();
    g.fillStyle = '#aadfff';
    g.beginPath();
    g.arc(w * m.k, h * (1 - fn(m.k)), 3.25, 0, tau);
    g.fill();
  });
}
bench({
  title: '心源 · 数字心脏',
  name: 'CARDIAC  /  DYNAMICS',
  logo,
  heading: `<div class="center-head">${svg('0 0 340 82', litPath(line, 21, -1))}<span>心脏动力学演示</span></div>`,
  icon: pulse,
  leftName: '心电监护',
  rightName: '心动周期',
  left,
  right,
  overlay: `<button data-act="monitor" class="cardio-strip compact-only" aria-label="心率与实时心电曲线，调节心率"><strong>${num('rate', 'BPM')}</strong>${scopeBox('tracing', '实时模拟心电波形')}<span>${out('phase')}${num('volume', 'mL')}</span></button><div class="reticle wide-only"><i></i><i></i><i></i><i></i></div>`,
  tools: command('slow', '慢放', 'gauge'),
  actions: `<span class="speed-pill">${out('speed')}</span>${out('focus')}<small>仅供教学模拟</small>`,
  init(u) {
    listenPlot(u, 'phase-clock', (x, y) => {
      if (Math.hypot(x - 0.5, y - 0.5) < 0.303) return;
      const s = u.s;
      s.paused = true;
      s.tour = false;
      s.offset = mod(Math.atan2(x - 0.5, 0.5 - y) / tau) - (s.t * s.bpm) / 60;
    });
  },
  initial: { bpm: 72, stroke: 70, offset: 0.32 },
  create,
  sample,
  update,
  animate,
  views: [
    ['整体', pulse],
    ['剖面', 'layers'],
    ['循环', 'route'],
    ['冠脉', 'focus'],
    ['微观', 'drop'],
  ],
  act(s, k, v) {
    if (k === 'monitor') s.drawer = 'L';
    if (k === 'slow') s.rate = s.rate === 1 ? 0.25 : 1;
    if (k === 'phase') {
      s.paused = true;
      s.tour = false;
      s.offset = (bounds[+v] + bounds[+v + 1]) * 0.5 - (s.t * s.bpm) / 60;
    }
  },
  input(s, k, v) {
    if (k === 'bpm') s.offset = timing(s) - (s.t * v) / 60;
    s[k] = v;
  },
});

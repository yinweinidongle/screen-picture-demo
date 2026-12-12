/* SPDX-License-Identifier: MIT */
import {
  atlas,
  mono,
  mark,
  readout,
  svg,
  litPath,
  command,
  tabs,
  out,
  labels,
  lines,
  scopeBox,
  graph,
  ticks,
  rail,
  pad,
  bit,
  css,
  seq,
} from '../../shared/frontier/station.js';
import { sample as model, field, direct } from './dispatch.js';
import { create } from './scene.js';
const solar = mark(
  `<circle cx="24" cy="24" r="12" fill="currentColor"/>${lines(20, (i) => `<path d="M24 2v6" transform="rotate(${i * 18} 24 24)"/>`)}`,
);
const left = `<section class="production">
<div class="sun-mode"><i></i>${out('mode')}</div>
<label>发电功率</label>${readout('output', 'MW')}
${labels([
  ['法向辐照', 'dni', 'W/m²'],
  ['定日镜', 'units', '面'],
])}</section>
<section class="day">
 <div class="time-label">${mono('local')} <small>镜场时间</small> ${command('evolve', '推演', 'play')}</div>
 <div class="irradiance">${scopeBox('suntrack', '太阳辐照的日变化')}${rail('hour', 360, 1380, 1, '日内时间，分钟')}</div>
 ${ticks(['06:00', '12:00', '18:00', '23:00'])}
 ${tabs('timepoint', ['清晨', '正午', '黄昏', '入夜'])}</section>`;
const right = `<section class="thermal"><div class="hot-title"><b>双罐储热</b>${mono('rate', '%')}</div>
<div class="diagram">${svg(
  '0 0 262 118',
  `<g stroke="#d8dfde78" fill="#18232885">${[0, 1].map((i) => `<g transform="translate(${i ? 153 : 6} 26)"><path d="M0 11v55q47 19 94 0V11" fill="#070b11ad"/><path id="salt${i}" fill="${i ? '#ff8032ad' : '#56bced94'}"/><ellipse id="top${i}" cx="47" cy="11" rx="47" ry="10" fill="${i ? '#ffad48' : '#98e0fb'}"/><ellipse cx="47" cy="11" rx="47" ry="10" fill="#ffffff15"/></g>`).join('')}</g>
 <g class="to-hot" color="#ffc563">${litPath('M53 24V8H200V24', 25)}</g><g class="to-cold" color="#87d4ff">${litPath('M200 106v7H53v-7', 25)}</g>`,
)}
<button data-act="salt:0">冷盐</button><button data-act="salt:1">热盐</button></div>
${labels([
  ['剩余热量', 'thermal', 'MWhₜₕ'],
  ['充放热', 'flow', 'MWₜₕ'],
])}
<div class="salt-detail">${out('status')}</div>
</section><section class="rays">
 ${command('beams', '聚光束', 'sun')}${command('paths', '盐循环', 'route')}
</section>`;
const moments = [445, 720, 1055, 1194];
function sample(s) {
  if (s.evolving) s.hour = 360 + ((s.t * 18 + s.shift) % 1020);
  return model(s);
}
atlas({
  title: '逐日',
  name: 'SOLAR / THERMAL',
  icon: 'sun',
  logo: solar,
  heading: '<span>塔式光热与熔盐储能</span><small>THERMAL ENERGY STORAGE</small>',
  left,
  right,
  leftName: '日照调度',
  rightName: '储热系统',
  views: [
    ['镜场总览', 'sun'],
    ['定日镜', 'grid'],
    ['吸热塔', 'tower'],
    ['储热罐', 'drop'],
    ['鸟瞰', 'globe'],
  ],
  initial: { hour: 1055, evolving: false, shift: 0, beams: true, paths: true, salt: 1 },
  time: (s) => s.hour * 60,
  center: () => [0, 0.044],
  portrait: (s, a) => [0, 0.012],
  overlay: `<div class="solar-mobile compact-only">${mono('local')}${rail('sun-hour', 360, 1380, 1, '日照时段')}${command('night', '夜景', 'moon')}</div>`,
  create,
  sample,
  init(u) {
    // CSS resolves relative URLs against the extracted stylesheet in the web build.
    const atlas = new URL(u.root.dataset.stills, document.baseURI);
    css(u, 'stills', 'url("' + atlas.href + '")');
  },
  input(s, k, v) {
    s.hour = v;
    s.evolving = false;
  },
  act(s, k, v, u) {
    if (k === 'evolve') {
      s.evolving = !s.evolving;
      if (s.evolving) {
        s.shift = (s.hour - 360 - ((s.t * 18) % 1020) + 1020) % 1020;
        s.paused = false;
      }
    }
    if (k === 'timepoint' || k === 'night') {
      s.evolving = false;
      s.hour = k === 'night' ? (s.hour < 1080 ? 1194 : 955) : moments[+v];
    }
    if (k === 'salt') {
      s.salt = +v;
      if (s.view !== 3) u.go(3);
    }
    if (['beams', 'paths'].includes(k)) s[k] = !s[k];
  },
  update(s, m, u) {
    const t = Math.floor(s.hour);
    const ton =
      m.charge > 0 ? '聚光储热' : m.charge < 0 ? '储热供能' : m.flux > 0 ? '镜场供能' : '等待日照';
    u.set({
      units: field.length.toLocaleString('en-US'),
      output: m.out.toFixed(1),
      dni: m.flux,
      thermal: Math.round(m.hot).toLocaleString('en-US'),
      flow: (m.charge > 0 ? '+' : '') + m.charge.toFixed(1),
      mode: ton,
      rate: (m.ratio * 100).toFixed(1),
      local: pad(Math.floor(t / 60)) + ':' + pad(t % 60),
      status: s.salt ? '热盐经换热器向发电侧供热' : '冷盐返回吸热塔吸收热量',
    });
    u.range('hour', s.hour);
    u.range('sun-hour', s.hour);
    u.choices('timepoint', moments.indexOf(t));
    u.choices('salt', s.salt);
    u.pressed('beams', s.beams);
    u.pressed('paths', s.paths);
    u.pressed('evolve', s.evolving);
    u.button(
      'evolve',
      s.evolving ? '停止推演' : '推演',
      s.evolving ? 'pause' : 'play',
      s.evolving ? '停止' : '推演',
    );
    u.button(
      'night',
      m.tracking ? '夜景' : '白天',
      m.tracking ? 'moon' : 'sun',
      m.tracking ? '夜景' : '白天',
    );
    bit(u, 'sun', m.tracking);
    bit(u, 'generating', m.active);
    bit(u, 'flow', s.paths);
    for (let i = 0; i < 2; i++) {
      const y = 66 - (i ? m.ratio : 1 - m.ratio) * 53;
      u.$('#salt' + i).setAttribute('d', `M0 ${y}V66q47 19 94 0V${y}Z`);
      u.$('#top' + i).setAttribute('cy', y);
    }
    graph(u, 'suntrack', ({ w, h, dot, bar, stroke, fade }) => {
      const x = (m.h - 6) / 17,
        y = 0.84 - m.flux / 1201;
      const path = seq(105, (i) => [i / 104, 0.84 - direct(6 + (17 * i) / 104) / 1201]);
      bar(12 / 17, 0, 5 / 17, 0.9, '#90baff21');
      stroke([[0, 0.86], ...path, [1, 0.86]], null, 0, fade(['#fbb44c8c', '#ffc65605']));
      stroke(path, '#f9c376', 1.48);
      stroke(
        [
          [x, 0],
          [x, 0.96],
        ],
        '#fdedcdac',
      );
      dot(x, y, 7, '#ffd9794a');
      dot(x, y, 3.6, '#ffbb55', '#fff4dc');
    });
  },
});

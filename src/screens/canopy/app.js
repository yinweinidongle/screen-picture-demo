/* SPDX-License-Identifier: MIT */
import {
  bench,
  svg,
  seq,
  field,
  stats,
  segments,
  litPath,
  num,
  out,
  icon,
  listenPlot,
  scope,
  scopeBox,
  strip,
  graticule,
} from '../../shared/prism/ui.js';
import { route, seasons, light, sample } from './climate.js';
import { tau } from '../../shared/voyage/math.js';
import { create } from './scene.js';
const leaf = 'M20 3C18 8 7 3 4 12s7 13 13 6 3-15 3-15ZM2 22l11-10';
const compass = svg(
  '0 0 200 200',
  `<circle cx="100" cy="100" r="95" fill="none" stroke="#fff6" stroke-dasharray=".91 4.06" stroke-width="4"/>
 ${seasons.map((k, i) => `<circle cx="100" cy="100" r="80" stroke="${['#cce186', '#70cea3', '#fbab58', '#c2e6ff'][i]}" stroke-width="3" pathLength="100" fill="none" stroke-dasharray="23 77" transform="rotate(${90 * i - 131} 100 100)"/>`).join('')}
 <g id="needle"><circle cx="100" cy="20" r="5" fill="#fffdf6"/><path d="M100 4l4 7h-8z" fill="#fff"/></g>`,
);
const path =
  'M89 13Q171 40 139 82C107 124 30 116 48 168S170 201 146 249C117 298 24 245 60 334Q83 382 163 386';
const map = svg(
  '0 0 226 411',
  `<g fill="none" stroke="#b3cfad52" stroke-width=".64">
 ${seq(27, (i) => `<path d="M${i * 9 - 20} 0 C${i * 5 - 90} 99 ${i * 15 + 48} 93 ${i * 7 + 22} 195 S${i * 13 - 38} 338 ${i * 12 + 56} 411"/>`).join('')}</g><g color="#e1fb97" stroke-dasharray="4 5">${litPath(path, 11)}</g>`,
);
const left = `<section class="calendar">
 <div class="seasons" id="clock-pad">${compass}
  ${seasons.map((txt, i) => `<button data-act="season:${i}">${txt}</button>`).join('')}
  <div>${icon(leaf, 26)}<b>${out('hourly')}</b><small>林下时刻</small></div>
 </div>
 ${field('hour', '时刻', '', 0, 239, 1)}
 ${field('wind', '风速', 'm/s', 0, 100)}
 ${segments('weather', ['晴朗', '降水'])}
</section>`;
const right = `<section class="record"><div class="heading-note">${icon('chart', 17)} 林间气象 <small>模拟</small></div>
 ${stats([
   ['气温', 'temp', '℃'],
   ['湿度', 'humidity', '%'],
   ['光照', 'lux', 'klx'],
 ])}
 ${scopeBox('solar', '模拟全天光照曲线')}
 <div class="marks"><small>0 h</small><small>6</small><small>12</small><small>18</small><small>24 h</small></div>
</section>`;
bench({
  title: '森息',
  name: 'FOREST FIELD NOTES',
  icon: leaf,
  views: route.map((name, i) => [name, [leaf, 'layers', 'focus', 'wave', 'moon'][i]]),
  left,
  right,
  leftName: '季节天气',
  rightName: '林间气象',
  actions: `<div class="topo wide-only">${map}</div>`,
  overlay: `<div class="compact-only fieldnotes"><div><strong>${out('route')}</strong><span>${out('hourly')}　·　${out('temp')} ℃　·　${out('humidity')} %</span></div>${segments('season', seasons)}</div><div class="chapter wide-only"><small>OBSERVATION &nbsp; / &nbsp; 0${out('num')}</small><span>${out('route')}</span></div>`,
  create,
  sample,
  initial: { hour: 78, season: 0, wind: 24, weather: 0 },
  visit(s, a, b) {
    if (b === 4) {
      s.hour = 205;
      s.weather = 0;
      s.season = 1;
    } else if (a === 4 && s.hour === 205) s.hour = 78;
  },
  init(u) {
    listenPlot(u, 'solar', (x) => (u.s.hour = Math.round(x * 239)));
    listenPlot(u, 'clock-pad', (x, y) => {
      u.s.season = (Math.round((Math.atan2(x - 0.5, 0.5 - y) * 4) / tau) + 4) % 4;
    });
  },
  act(s, k, v) {
    if (k === 'season' || k === 'weather') s[k] = +v;
  },
  input(s, k, v) {
    s[k] = v;
  },
  update(s, m, u) {
    const t = [Math.floor(m.h), Math.floor((m.h % 1) * 60 + 0.001)]
      .map((a) => String(a).padStart(2, '0'))
      .join(':');
    u.set({
      num: s.view + 1,
      route: route[s.view],
      hourly: t,
      hour: t,
      wind: (s.wind / 10).toFixed(1),
      temp: m.air.toFixed(1),
      humidity: Math.round(m.rh),
      lux: m.lux.toFixed(1),
    });
    u.choices('season', s.season);
    u.choices('weather', s.weather);
    u.$('#needle').setAttribute('transform', 'rotate(' + s.season * 90 + ' 100 100)');
    u.range('hour', s.hour);
    u.range('wind', s.wind);
    scope(u, 'solar', (g, w, h) => {
      graticule(g, w, h, 8, 3, '#e9eed52e');
      const fn = (x) => 0.09 + 0.72 * light(24 * x) * (1 - 0.34 * m.wet);
      strip(g, w, h, fn, '#e4ff99', 0.38, 86);
      const x = (w * m.h) / 24;
      g.strokeStyle = '#fff9';
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
      g.fillStyle = '#ffffef';
      g.beginPath();
      g.arc(x, h - h * fn(m.h / 24), 3.5, 0, tau);
      g.fill();
    });
  },
});

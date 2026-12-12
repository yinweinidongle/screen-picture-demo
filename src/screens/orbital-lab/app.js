/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { button, metrics, icon, rail, num, out, plot, trend } from '../../shared/voyage/widgets.js';
import { pad, tau } from '../../shared/voyage/math.js';
import { sample, checkpoints } from './orbit.js';
import { create } from './scene.js';
import { experiments } from './lab.js';
const title = (name, key) => `<h2><i></i>${name}<small>${key}</small></h2>`;
const logo = `<svg viewBox="-20 -20 40 40" stroke="currentColor" fill="none" stroke-width="1.62"><circle r="13"/><path d="M-13-3Q-28 13-12 10T16-5Q21-11 12-10M0-7v14m-7-7h14"/><circle r="2" fill="currentColor" cx="13" cy="-10"/></svg>`;
const orbit = `<svg viewBox="-105 -63 210 126" class="flight-ring" aria-hidden="true">
<defs><radialGradient id="atmo" cx=".28" cy=".41" r=".68"><stop stop-color="#4a95d7"/><stop offset=".55" stop-color="#1a4c7e"/><stop offset="1" stop-color="#050d23"/></radialGradient></defs>
<g fill="none" stroke="#8ab3d156"><ellipse rx="97" ry="42" transform="rotate(-21)" stroke-dasharray=".8 2.76" stroke-width="1.45"/><ellipse rx="87" ry="31" transform="rotate(-21)"/></g>
<circle r="38" fill="url(#atmo)" stroke="#71b6df80"/><g fill="none" stroke="#84cbff66" stroke-width=".68" transform="rotate(27)"><ellipse rx="20" ry="38"/><ellipse rx="30" ry="38"/><ellipse rx="38" ry="6"/><path d="M0-38v76M-33-17q33 11 66 0M-32 19q32 9 64 0"/></g>
<path d="M-87 0a87 31 0 0 0 174 0" transform="rotate(-21)" stroke="#b7dfff" fill="none" stroke-width="1.16"/>
<g id="lab-pin"><circle r="8" fill="#78eaff33"/><circle r="4" fill="#fff9df"/></g>
</svg>`;
const left = `<section class="trajectory">${title('轨道状态', 'ORBIT')}
${orbit}
${metrics([
  ['轨道高度', 'height', 'km'],
  ['周期', 'period', 'min'],
])}
<div class="local-time"><label>星下点</label>${out('location')}</div>
${rail('orbit', 0, 99.9, 0.1, '轨道位置')}</section>
<section class="solar">${title('能源系统', 'POWER')}
<div class="row">${num('power', 'kW')}<span>${out('zone')}</span></div>
<div class="battery"><label>电池容量</label><i><b></b></i>${num('charge', '%')}</div>
<div class="tilt"><label>太阳翼转角</label>${num('angle', '°')}${button('track', 'sun', '恢复自动对日', '自动')}</div>
${rail('tilt', -68, 68, 0.5, '太阳翼转角')}</section>`;
const heading = `<span class="time-in-flight">ORBIT &nbsp; / &nbsp; 1168 <i></i> ${out('lit')}</span>`;
const right = `<section class="approach">${title('交会对接', 'RENDEZVOUS')}
<div class="row">${num('distance', 'm')}<span>${out('stage')}</span></div>
${trend('approach', '相对距离')}
<div class="choose">${checkpoints.map(([t, name], i) => `<button data-act="phase:${i}"><b>+</b>${name}</button>`).join('')}</div>
${rail('seek', 0, 93.9, 0.1, '交会时刻')}
</section><section class="experiments">${title('科学载荷', 'LAB 07')}
<div class="exp-list">${experiments.map(([name, key], i) => `<button data-act="exp:${i}"><i>${pad(i + 1)}</i><b>${name}<small>${key}</small></b>${icon('next')}</button>`).join('')}</div>${button('exp:-1', 'layers', '实验舱全景', '实验舱全景')}</section>`;
const ground = `<div class="ghost">${out('caption')}</div>`;
function update(s, m, ui) {
  const ns = m.lat >= 0 ? 'N' : 'S',
    ew = m.lon >= 0 ? 'E' : 'W';
  const light = m.sunlight > 0.5 ? '光照区' : '地影区';
  ui.set({
    height: m.alt.toFixed(1),
    period: '92.5',
    power: m.kW.toFixed(2),
    charge: m.charge.toFixed(1),
    angle: ((m.tilt * 360) / tau).toFixed(1),
    distance: m.distance.toFixed(2),
    stage: m.stage,
    zone: light,
    lit: s.override ? ['', '模拟日照', '模拟地影'][s.override] : '轨道日照',
    location:
      Math.abs(m.lat).toFixed(2) + '° ' + ns + '　' + Math.abs(m.lon).toFixed(2) + '° ' + ew,
    caption:
      s.view === 4
        ? s.experiment < 0
          ? '实验舱　·　LAB 07'
          : experiments[s.experiment][0] + '　/　' + experiments[s.experiment][1]
        : s.view === 3
          ? '来访飞船　·　' + m.stage
          : '',
  });
  ui.$('.battery b').style.width = m.charge + '%';
  const u = 87 * Math.cos(m.f * tau),
    v = 31 * Math.sin(m.f * tau),
    a = -0.367;
  ui.$('#lab-pin').setAttribute(
    'transform',
    'translate(' +
      (u * Math.cos(a) - v * Math.sin(a)) +
      ' ' +
      (u * Math.sin(a) + v * Math.cos(a)) +
      ')',
  );
  ui.range('tilt', (m.tilt * 360) / tau);
  ui.range('orbit', m.f * 100);
  ui.range('seek', m.q);
  ui.pressed('track', s.manual == null);
  ui.choices('exp', s.view === 4 ? s.experiment : null);
  ui.choices('phase', m.q < 4 ? 0 : m.q < 18 ? 1 : m.q < 38 ? 2 : m.q < 63 ? 3 : m.q < 87 ? 4 : 0);
  ui.button(
    'sunlight',
    '切换轨道日照模式',
    ['sun', 'moon', 'orbit'][s.override],
    ['日照', '地影', '自动'][s.override],
  );
  ui.button('rate', '切换播放速度', null, s.rate + '×');
  const second = Math.floor(m.q);
  if (String(second) !== ui.$('#approach').dataset.elapsed) {
    ui.$('#approach').dataset.elapsed = second;
    const t = Array.from({ length: 36 }, (_, i) => Math.max(0, second - 35 + i));
    plot(
      ui.root,
      'approach',
      t.map((k) => Number(sample({ ...s, t: 0, seek: k }).distance.toFixed(2))),
      {
        labels: t.map((k) => 'T+' + k + ' s'),
        unit: 'm',
        max: 30,
        axis: true,
        ticks: [t[0] + ' s', '相对距离', second + ' s'],
      },
    );
  }
}
function keep(s, ui, view) {
  const drawer = s.drawer;
  ui.go(view);
  s.drawer = drawer;
}
boot({
  title: '星穹 · 轨道空间站',
  name: 'ORBITAL LABORATORY   07',
  logo,
  icon: 'orbit',
  heading,
  left,
  right,
  ground,
  leftName: '轨道能源',
  rightName: '舱段管理',
  epoch: 56910,
  initial: { manual: null, orbit: 0.27, override: 0, experiment: -1, seek: 23 },
  tools:
    button('sunlight', 'sun', '切换轨道日照模式', '日照') +
    button('rate', null, '切换播放速度', '1×'),
  views: [
    ['空间站', 'orbit'],
    ['轨道全景', 'globe'],
    ['太阳翼', 'sun'],
    ['交会对接', 'focus'],
    ['舱内视角', 'box'],
  ],
  create,
  sample,
  update,
  visit(s, from, to) {
    if (to === 4 && from !== 4) s.experiment = -1;
    if (to === 3 && from !== 3 && s.tour) s.seek = 32.83 - s.t;
  },
  act(s, k, v, ui) {
    if (k === 'track') s.manual = null;
    if (k === 'sunlight') s.override = (s.override + 1) % 3;
    if (k === 'phase') {
      s.seek = checkpoints[+v][0] - s.t;
      ui.go(3);
    }
    if (k === 'exp') {
      ui.go(4);
      s.experiment = +v;
    }
    if (k === 'rate') s.rate = s.rate >= 2 ? 0.5 : s.rate * 2;
  },
  input(s, k, v, ui) {
    if (k === 'tilt') {
      s.manual = v;
      if (s.view !== 2) keep(s, ui, 2);
    }
    if (k === 'orbit') {
      s.orbit = v / 100 - (12 * s.t) / (92.5 * 60);
      s.override = 0;
      if (s.view > 1) keep(s, ui, 1);
    }
    if (k === 'seek') {
      s.seek = v - s.t;
      if (s.view !== 3) keep(s, ui, 3);
    }
  },
});

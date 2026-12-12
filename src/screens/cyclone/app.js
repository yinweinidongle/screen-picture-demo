/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { rail, out, button, num, metrics, trend, plot, icon } from '../../shared/voyage/widgets.js';
import { pad } from '../../shared/voyage/math.js';
import { sample, fix, windAt } from './forecast.js';
import { create } from './scene.js';
const logo = `<svg viewBox="-21 -21 42 42" fill="none"><path d="M16 -6C4-26-25-3-9 11C2 21 19 8 10-3C2-13-9 1-2 4C4 7 6 -2 2-2" stroke="currentColor" stroke-linecap="round" stroke-width="2.6"/><path d="M18 -1Q22 20 -7 19M-18 3Q-20-16 4-19" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"/></svg>`;
const heading = `<div class="fix">${icon('focus')}${out('lat')}° N　 ${out('lon')}° E</div>`;
const header = (name, en) => `<h2>${name}<b>${en}</b></h2>`;
const left = `<section class="storm">
<label class="system-id">TC &nbsp; 07 &nbsp; / &nbsp; 模拟气旋</label>
<div class="nature"><b>岚汐</b> <em>${out('phase')}</em></div>
<div class="speed">${num('speed', 'm/s')} <label>中心最大风速</label></div>
${metrics([
  ['中心气压', 'min', 'hPa'],
  ['眼区半径', 'radius', 'km'],
])}
<div class="power-scale"><i></i></div><div class="caption"><span>0</span><span>风速 / m·s⁻¹</span><span>65</span></div>
</section>
<section class="life">${header('气旋演变', '72 H')}
<div class="legend"><i></i>中心气压 · hPa</div>${trend('pressure', '气压变化')}
<div class="history">${[6, 24, 48, 66].map((h, i) => `<button data-act="hour:${h}"><i></i><span>+${pad(h)} h</span><b>${['形成', '增强', '成熟', '减弱'][i]}</b>${Math.round(fix(h).pressure)} hPa</button>`).join('')}</div>
</section>`;
const right = `<section class="profile">${header('径向风速', 'PROFILE')}
<div class="flow-value">${num('wind', 'm/s')} <label>采样风速</label></div>
<div class="wind-chart">${trend('wind', '径向风速')}<i></i></div>
<div class="row"><label>距风眼中心</label>${num('km', 'km')}</div>
${rail('distance', 0, 500, 1, '采样点距风眼距离')}
<div class="row"><label>采样高度</label>${num('alt', 'km')}</div>
${rail('altitude', 0, 15, 0.1, '采样高度')}
</section>
<section class="layers">${header('观测图层', 'LAYERS')}
<div class="switches">${[
  ['lines', '流线叠加', 'wind'],
  ['route', '路径轨迹', 'route'],
  ['grid', '经纬网格', 'globe'],
]
  .map(([a, b, c]) => `<button data-act="${a}">${icon(c)}${b}<i></i></button>`)
  .join('')}</div>
<div class="precip">${icon('drop')}<label>峰值雨强</label>${num('rain', 'mm/h')}</div>
</section>`;
const actions = `<div class="timeline">${button('previous', 'back', '回退 6 小时')}<div><b>+${out('hours')}<small> h</small></b>${rail('hours', 0, 71.99, 0.01, '回放时刻')}</div>${button('next', 'next', '前进 6 小时')}${button('rate', null, '切换回放速度', '1×')}</div>`;
const ground = `<div class="alt-modes">${button('layer', 'layers', '切换多高度流线', '立体流线')}</div><div class="rain-note">雨带纵剖　·　高度示意</div>`;
function update(s, m, ui) {
  ui.set({
    lat: m.lat.toFixed(2),
    lon: m.lon.toFixed(2),
    speed: m.speed.toFixed(1),
    min: m.pressure.toFixed(0),
    radius: m.radius.toFixed(1),
    phase: m.phase,
    wind: m.wind.toFixed(1),
    km: s.distance,
    alt: s.altitude.toFixed(1),
    rain: m.rain.toFixed(1),
    hours: pad(Math.floor(m.hour)),
  });
  ui.range('altitude', s.altitude);
  ui.range('distance', s.distance);
  ui.range('hours', m.hour);
  for (const name of ['grid', 'route', 'lines']) ui.pressed(name, s[name]);
  ui.choices('hour', [6, 24, 48, 66][m.hour < 15 ? 0 : m.hour < 36 ? 1 : m.hour < 57 ? 2 : 3]);
  ui.pressed('layer', s.vertical);
  ui.button(
    'night',
    s.night ? '切换白昼' : '切换夜幕',
    s.night ? 'sun' : 'moon',
    s.night ? '白昼' : '夜幕',
  );
  ui.button('rate', '切换回放速度', null, s.rate + '×');
  ui.$('.power-scale i').style.left = (m.speed / 65) * 100 + '%';
  const id = m.speed.toFixed(1) + s.altitude;
  if (ui.$('#wind').dataset.source !== id) {
    ui.$('#wind').dataset.source = id;
    const values = Array.from({ length: 101 }, (_, i) =>
      Number(windAt(i * 5, m.radius, m.speed, s.altitude).toFixed(1)),
    );
    plot(ui.root, 'wind', values, {
      ticks: ['0 km', '125', '250', '375', '500 km'],
      unit: 'm/s',
      labels: values.map((_, i) => i * 5 + ' km'),
      max: 65,
      color: 'var(--gold)',
    });
  }
  ui.$('.wind-chart>i').style.left = 1 + (s.distance / 500) * 97 + '%';
}
boot({
  title: '风眼 · 全球气象观测',
  name: 'STORM ATLAS  /  WEST PACIFIC',
  icon: 'globe',
  logo,
  heading,
  left,
  right,
  actions,
  ground,
  tools: button('night', 'moon', '切换夜幕', '夜幕'),
  epoch: 43200,
  leftName: '气旋演变',
  rightName: '观测图层',
  initial: {
    shift: 44,
    altitude: 1.3,
    distance: 148,
    lines: true,
    route: false,
    grid: true,
    night: false,
    vertical: true,
  },
  views: [
    ['气旋云图', 'orbit'],
    ['全球观测', 'globe'],
    ['风眼近景', 'focus'],
    ['三维风场', 'wind'],
    ['雨带剖面', 'drop'],
  ],
  sample,
  create,
  update,
  init(ui) {
    const p = Array.from({ length: 73 }, (_, i) => Math.round(fix(i).pressure));
    plot(ui.root, 'pressure', p, {
      unit: 'hPa',
      min: 920,
      max: 1010,
      axis: true,
      labels: p.map((_, i) => '+' + pad(i) + ' h'),
      ticks: ['0 h', '24', '48', '72 h'],
    });
  },
  act(s, k, v, ui) {
    if (k === 'hour') s.shift = +v - s.t * 0.49;
    if (k === 'km') {
      s.distance = +v;
      ui.go(3);
    }
    if (k === 'previous') s.shift -= 6;
    if (k === 'next') s.shift += 6;
    if (k === 'layer') s.vertical = !s.vertical;
    if (k === 'rate') s.rate = s.rate >= 2 ? 0.5 : s.rate * 2;
    if (['night', 'route', 'grid', 'lines'].includes(k)) {
      s[k] = !s[k];
      if ((k === 'route' || k === 'lines') && s.view !== 0) {
        const drawer = s.drawer;
        ui.go(0);
        s.drawer = drawer;
      }
    }
  },
  input(s, k, v, ui) {
    if (k === 'hours') s.shift = v - s.t * 0.49;
    else {
      s[k] = v;
      if (s.view !== 3) {
        const drawer = s.drawer;
        ui.go(3);
        s.drawer = drawer;
      }
      s.vertical = false;
    }
  },
});

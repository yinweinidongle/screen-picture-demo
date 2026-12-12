/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { num, button, rail, out, metrics, rows } from '../../shared/voyage/widgets.js';
import { sample, depths, waterColumn } from './survey.js';
import { create } from './scene.js';
import { seed, pad } from '../../shared/voyage/math.js';
const logo = `<svg viewBox="0 0 52 52" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="26" cy="26" r="23" stroke-width="1.2" stroke-dasharray="1 3"/><path d="M10 26a16 16 0 0 1 32 0M10 28q7-6 16 0t16 0M12 34q6-5 14 0t14 0M17 39q5-3 10 0t7 1" stroke-width="2.5"/><path d="M25 7v11M20 13l5 6 6-6" stroke-width="2"/></svg>`;
const scale = Array.from({ length: 41 }, (_, i) => `<i class="${i % 5 ? '' : 'major'}"></i>`).join(
  '',
);
const points = depths
  .map(
    (v, i) =>
      `<button style="--idx:${i}" data-act="d:${i}"><i></i>${['海面', '暮光层', '深水层', '海底热液区'][i]} <b>${v} m</b></button>`,
  )
  .join('');
const compass = `<div class="compass"><div class="ticks">${Array.from({ length: 19 }, (_, j) => `<span>${String(30 + j * 10).padStart(3, '0')}</span>`).join('')}</div><b>${out('bearing')}°</b></div>`;
const heading = (t, en) => `<h2>${t}<small>${en}</small></h2>`;
const profiles = Array.from({ length: 79 }, (_, i) => {
  const a = i / 78;
  const p = waterColumn(a * 3276);
  return [a * 242 + 4, 83 - ((p.temp - 2) / 22) * 72, 10 + 67 * (p.pressure / 33)];
});
const profileLine = `<svg viewBox="0 0 250 95" class="depth-plot" aria-label="温度与压力随深度变化">
<path d="M4 12h242M4 35h242M4 58h242M4 81h242" stroke="#c6ebff2f" stroke-dasharray="2,3"/>
<polyline points="${profiles.map((p) => p[0] + ',' + p[2]).join(' ')}" stroke="#f4b473" fill="none" stroke-width="1.6"/>
<polyline points="${profiles.map((p) => p[0] + ',' + p[1]).join(' ')}" stroke="currentColor" fill="none" stroke-width="1.8"/>
<path id="profile-index" d="M0 3v87" stroke="white" stroke-dasharray="2 2"/></svg>`;
const left = `<div class="bath">
${heading('下潜深度', 'DEPTH')}<div class="bath-n">${num('depth', 'm')}<i>${out('zone')}</i></div>
<div class="track"><div>${scale}</div><span></span></div>${rail('depth', 0, 3276, 1, '下潜深度')}
<div class="strata">${points}</div>${button('dive', 'down', '自动下潜', '自动下潜', 'auto-dive')}</div>
<div class="col-data">${heading('水文剖面', 'CTD  /  07')}
<div class="read-pairs">${num('temp', '°C')}${num('mpa', 'MPa')}</div>${profileLine}
<div class="plot-label"><span>0 m</span><span>深度</span><span>3276 m</span></div>
${rows([
  ['盐度', 'salt', 'PSU'],
  ['溶解氧', 'oxygen', 'mg/L'],
])}</div>`;
const random = seed(726);
const sonar = `<div class="sonar"><svg viewBox="-106 -106 212 212" aria-hidden="true">
<g stroke="#56e4ed59" fill="none">${Array.from({ length: 4 }, (_, i) => `<circle r="${(i + 1) * 24}"/>`).join('')}<path d="M-96 0H96M0-96V96M-68-68 68 68M-68 68 68-68" stroke-dasharray="1 4"/></g>
<circle r="101" stroke="#52c9eead" stroke-width="3" stroke-dasharray="1 3.4" fill="none"/>
<g stroke="#78ddd150" fill="none">${Array.from(
  { length: 9 },
  (_, i) =>
    `<path d="M ${Array.from({ length: 38 }, (_, j) => {
      const x = j * 1.4 - 42,
        r = 78 - i * 3 + Math.sin(i * 0.65 + j * 0.23) * 6;
      return [x, r * Math.sqrt(1 - (x * x) / 1800) - 8 - 2 * i].join(',');
    }).join(' L')}"/>`,
).join('')}</g>
<g fill="#76f8df">${Array.from({ length: 65 }, (_, i) => {
  const a = random() * 6.28,
    r = random() * 82 + 7;
  return `<circle cx="${Math.sin(a) * r}" cy="${Math.cos(a) * r}" r="${random() * 1.26}" opacity="${0.16 + random() * 0.62}"/>`;
}).join('')}</g>
<path d="M0-9 6 7 0 4-6 7Z" fill="#efffff"/></svg>
<i class="sweep"></i><button class="blip b1" data-act="view:2" aria-label="定位热液喷口" title="热液喷口"></button><button class="blip b2" data-act="view:3" aria-label="定位水母群落" title="水母群落"></button></div>`;
const right = `<div class="echo">${heading('前视声呐', 'SONAR')}${sonar}<div class="ping"><span>${out('echo')}</span><b>30 m</b></div></div>
 <div class="cabin">${heading('潜器遥测', 'ABYSS 07')}${metrics([
   ['海底净高', 'distance', 'm'],
   ['剩余电量', 'cell', '%'],
 ])}
 <label>探照灯强度 ${num('beam', '%')}</label>${rail('beam', 0, 100, 1, '探照灯强度')}
 <div class="sample-log">${out('log')}</div>
 ${button('collect', 'focus', '记录当前读数', '记录采样', 'log-button')}<div id="sample-list"></div></div>`;
const ground = `<div class="reticle"><i></i><b></b><span>CAM 01 &nbsp; / &nbsp; FORWARD</span></div><div class="survey-tag">${out('survey')}</div>`;
function take(s) {
  const m = sample(s);
  const record =
    'S' +
    pad(s.count + 1) +
    '　' +
    Math.round(m.depth) +
    ' m　' +
    (s.view === 2 ? m.smoke.toFixed(0) + ' °C 喷口' : m.temp.toFixed(1) + ' °C');
  s.count++;
  s.records = [record, ...s.records].slice(0, 2);
}
function update(s, m, ui) {
  const d = m.depth,
    v = s.view;
  if (s.dive != null && s.t - s.dive >= 46) {
    s.dive = null;
    s.depth = 3276;
  }
  ui.set({
    depth: d.toFixed(0),
    bearing: pad(Math.round(m.heading), 3),
    temp: m.temp.toFixed(2),
    mpa: m.pressure.toFixed(2),
    salt: m.salinity.toFixed(2),
    oxygen: m.oxygen.toFixed(2),
    zone:
      d < 20
        ? '海面附近'
        : d < 210
          ? '透光层'
          : d < 1010
            ? '暮光层'
            : d < 3200
              ? '深水层'
              : '热液区',
    distance: m.distance.toFixed(1),
    cell: (84.7 - 1.1 * Math.min(1, s.t / 480) - d * 0.0013).toFixed(1),
    beam: s.beam,
    echo: d > 3254 ? '02 处海底回波' : '水柱观测',
    log: '航次采样　' + pad(s.count) + ' 份',
    survey:
      v === 2
        ? '喷口温度　' + m.smoke.toFixed(1) + ' °C'
        : v === 3
          ? '发光水母群　/　27 个体'
          : v === 4
            ? '多波束测绘　·　扫测半径 ' + (m.ping * 29).toFixed(1) + ' m'
            : s.dive != null
              ? '自动下潜　/　' + (46 - (s.t - s.dive)).toFixed(0) + ' s'
              : '',
  });
  ui.range('depth', d);
  ui.range('beam', s.beam);
  ui.$('.track span').style.left = (d / 3276) * 100 + '%';
  ui.$('#profile-index').setAttribute('transform', 'translate(' + (4 + (d / 3276) * 242) + ' 0)');
  ui.$('.sweep').style.transform = 'rotate(' + m.ping * 360 + 'deg)';
  ui.$('.ticks').style.transform = 'translateX(' + (-50 + ((120 - m.heading) / 190) * 100) + '%)';
  ui.$('.echo').dataset.bottom = d > 3254;
  ui.choices('d', depths.indexOf(Math.round(d)));
  ui.button(
    'dive',
    '自动下潜',
    s.dive == null ? 'down' : 'pause',
    s.dive == null ? '自动下潜' : '停止下潜',
  );
  const log = ui.$('#sample-list');
  if (log.dataset.total !== String(s.count)) {
    log.dataset.total = s.count;
    log.innerHTML = s.records.map((r) => '<div>' + r + '</div>').join('');
  }
}
boot({
  title: '深澜 · 深海科考',
  name: 'ABYSS   /   EXPEDITION 07',
  logo,
  icon: 'wave',
  heading: compass,
  left,
  right,
  ground,
  epoch: 33620,
  tools: button('lamp', 'sun', '切换探照灯', '探照灯'),
  leftName: '深度调节',
  rightName: '声呐采样',
  initial: { depth: 3276, beam: 84, dive: null, records: [], count: 0 },
  sample,
  create,
  update,
  views: [
    ['潜器跟拍', 'wave'],
    ['舷窗视角', 'focus'],
    ['热液烟囱', 'mountain'],
    ['生物群落', 'orbit'],
    ['海底测绘', 'radar'],
  ],
  visit(s) {
    if (s.view >= 2) {
      s.depth = 3276;
      s.dive = null;
    }
    if (s.view === 1 && sample(s).depth < 3) {
      s.depth = 12;
      s.dive = null;
    }
  },
  act(s, k, v, ui) {
    if (k === 'd') {
      ui.go(0);
      s.depth = depths[+v];
      s.dive = null;
    }
    if (k === 'lamp') s.beam = s.beam ? 0 : 92;
    if (k === 'dive') {
      const d = sample(s).depth;
      ui.go(0);
      s.depth = d;
      s.dive = s.dive == null ? s.t : null;
      s.paused = false;
    }
    if (k === 'sample' || k === 'collect') take(s);
  },
  input(s, key, v, ui) {
    if (key === 'beam') s.beam = v;
    if (key === 'depth') {
      s.depth = v;
      s.dive = null;
      if (s.view !== 0) {
        const prev = s.drawer;
        ui.go(0);
        s.drawer = prev;
      }
    }
  },
});

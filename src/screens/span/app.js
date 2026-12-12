/* SPDX-License-Identifier: MIT */
import {
  bench,
  num,
  out,
  icon,
  field,
  segments,
  scope,
  scopeBox,
  svg,
  litPath,
  seq,
  rule,
  stats,
  graticule,
  strip,
  seek,
  command,
} from '../../shared/prism/ui.js';
import { wave, sample } from './loads.js';
import { create } from './scene.js';
const spanIcon =
  'M1 15H23M6 19V5M18 19V5M1 12Q5 11 6 5C8 14 16 14 18 5Q19 11 23 12M10 12V15M14 12V15';
const arc = 'M6 71Q104 57 185 11Q374 98 562 11Q651 56 742 71';
const elevation = svg(
  '0 0 748 90',
  `<g fill="none" color="#49e5ff" stroke-width="1.5">
 ${litPath(arc, 18, -1.6)}
 ${litPath('M7 74H742', 12, -0.01)}
 </g><g stroke="#61c9e571" stroke-width="1">
 ${seq(33, (i) => {
   const x = 22 * i + 22;
   const y =
     x < 185
       ? 11 + (185 - x) * 0.386
       : x > 562
         ? 11 + (x - 562) * 0.386
         : 11 + 43.5 * (1 - ((x - 374) / 188) ** 2);
   return `<path d="M${x} ${y}V74"/>`;
 }).join(
   '',
 )}</g><path fill="none" stroke="#8edcff" stroke-width="3" d="M181 87V5H189V87 M558 87V5H566V87 M6 79H742"/>`,
);
const left = `<section class="module counts">
 ${rule('通行负荷', 'TRAFFIC')}
 <div class="flow">${num('active', '辆')}<label>主跨车辆</label></div>
 ${field('traffic', '全桥车流', '辆', 18, 120, 1)}
 <div class="comp"><small>小客车 ${out('light')}</small><small>货车 ${out('truck')}</small></div><div class="composition"></div>
 </section>
 <section class="module wind">
 ${rule('横风场', 'WIND')}
 ${scopeBox('field', '横风流线')}
 ${field('wind', '横风速度', 'm/s', 0, 36)}
 </section>`;
const right = `<section class="module station">
 ${rule('主缆测点', 'S–' + out('no'))}
 <div class="level"><small>相对荷载</small>${num('stress', '%')}</div>
 <div class="gradient"><i></i></div>
 ${field('sensor', '水平位置', 'm', -540, 540, 90)}
 </section>
 <section class="module shake">
 ${rule('桥跨振型', '× 1280 示意')}
 ${segments('mode', ['一阶', '二阶', '三阶'])}
 ${scopeBox('waveform', '夸张显示桥跨振动形态')}
 ${stats([
   ['测点位移', 'shift', 'mm'],
   ['频率', 'freq', 'Hz'],
 ])}
 </section>`;
bench({
  title: '弦桥 · 跨海大桥',
  name: 'SEA CROSSING',
  icon: spanIcon,
  heading: '<b>跨海大桥运行监测</b><span>BRIDGE MONITORING</span>',
  views: [
    ['跨海全景', spanIcon],
    ['桥塔', 'tower'],
    ['车行', 'truck'],
    ['索力', 'layers'],
    ['振型', 'wave'],
  ],
  leftName: '通行与风场',
  rightName: '测点振型',
  left,
  right,
  tools: command('night', '夜景', 'moon'),
  overlay: `<div class="compact-only mainspan">${stats([
    ['主跨车辆', 'active', '辆'],
    ['来流风速', 'wind', 'm/s'],
    ['索力指数', 'stress', '%'],
  ])}</div><div class="compact-only silhouette">${elevation}</div>`,
  actions: `<div class="scheme wide-only">${elevation}</div>`,
  start: 12,
  initial: { traffic: 84, wind: 16, mode: 0, night: 0, measure: 0 },
  sample,
  create,
  center: (s) => [0, s.immersive ? 0 : 0.042],
  act(s, k, v, u) {
    if (k === 'night') s.night = 1 - s.night;
    if (k === 'mode') {
      s.mode = +v;
      seek(u, 4);
    }
    if (k === 'sample') s.measure = s.measure >= 54 ? -54 : s.measure + 9;
  },
  input(s, k, v, u) {
    if (k === 'sensor') {
      s.measure = v / 10;
      if (s.view !== 4) seek(u, 3);
    } else s[k] = v;
  },
  update(s, m, u) {
    u.set({
      sensor: m.x * 10,
      no: String(1 + (m.x + 54) / 9).padStart(2, '0'),
      traffic: s.traffic,
      active: m.count,
      truck: m.heavy,
      light: m.count - m.heavy,
      shift: m.shift.toFixed(1),
      freq: m.rate.toFixed(3),
      stress: Math.round(m.stress * 100),
      wind: s.wind,
    });
    u.$('.composition').style.setProperty(
      '--a',
      (m.count ? 100 * (1 - m.heavy / m.count) : 0) + '%',
    );
    u.$('.gradient i').style.left = m.stress * 100 + '%';
    for (const k of ['wind', 'traffic']) u.range(k, s[k]);
    u.range('sensor', 10 * m.x);
    u.choices('mode', s.mode);
    u.button(
      'night',
      s.night ? '切换日落' : '切换夜景',
      s.night ? 'sun' : 'moon',
      s.night ? '日落' : '夜景',
    );
    u.pressed('night', s.night);
  },
  animate(s, m, u) {
    scope(u, 'waveform', (g, w, h) => {
      graticule(g, w, h, 12, 4);
      strip(g, w, h, (x) => 0.5 + 0.58 * wave((x - 0.5) * 116, s.t, s), '#ffcc64', 0.2, 72);
      const x = (m.x / 116 + 0.5) * w;
      g.fillStyle = '#d7eaff';
      g.fillRect(x, 0, 1, h);
      g.beginPath();
      g.arc(x, (0.5 - (0.58 * m.shift) / 32) * h, 3, 0, 6.284);
      g.fill();
    });
    scope(u, 'field', (g, w, h) => {
      for (let i = 1; i < 13; i++) {
        g.strokeStyle = i % 4 === 0 ? '#4dfff9' : '#1cc7ee77';
        g.lineWidth = i % 4 === 0 ? 1.26 : 0.85;
        g.setLineDash([12 + (i % 4) * 7, 6]);
        g.lineDashOffset = -(s.t * s.wind * (0.6 + 0.19 * (i % 4)));
        g.beginPath();
        for (let j = 0; j <= 68; j++) {
          const x = j / 68;
          g.lineTo(
            x * w,
            h *
              (i / 13 +
                Math.sin(x * 6.7 + i * 0.23 + 0.62 * Math.cos(s.t * 0.63)) * 0.087 +
                Math.sin(x * 18 + i * 0.351) * 0.038),
          );
        }
        g.stroke();
      }
    });
  },
});

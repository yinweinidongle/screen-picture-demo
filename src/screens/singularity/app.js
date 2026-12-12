/* SPDX-License-Identifier: MIT */
import {
  bench,
  svg,
  litPath,
  num,
  field,
  segments,
  out,
  scope,
  scopeBox,
  icon,
  command,
  seek,
} from '../../shared/prism/ui.js';
import { sample } from './geodesic.js';
import { create, stillReading } from './scene.js';
const path = 'M8 12 Q350 154 692 12';
const arc = svg(
  '0 0 700 100',
  `<path d="M8 4Q350 146 692 4" stroke="#c6cee658" fill="none" pathLength="180" stroke-width="3" stroke-dasharray=".23 .77"/>
 <g color="#91aad8">${litPath(path, 8, -2.1)}</g><path d="M8 22Q350 164 692 22" fill="none" stroke="#fff2" stroke-width=".56"/>`,
);
const logo = svg(
  '0 0 44 44',
  `<circle cx="22" cy="22" r="14.6" fill="none" stroke="currentColor" stroke-width="1.9"/><ellipse rx="22" ry="5.3" cx="22" cy="22" fill="none" stroke="currentColor" stroke-width="1.7" transform="rotate(-23,22,22)"/>`,
);
const right = `<div class="exposure">
 <h2>吸积盘 · 辐射</h2>
 ${scopeBox('spectrum', '吸积盘近侧与远侧的相对亮度示意')}
 <div class="keyline"><small>趋近</small><small>远离</small></div>
 ${field('flux', '相对亮度', '%', 20, 185)}
 ${segments('band', ['琥珀', '冰蓝'])}</div>
 <div class="modes">${command('lens', '引力透镜', 'orbit')}${command('boost', '多普勒增亮', 'signal')}</div>`;
const left = `<section class="params">
 <h2>观测轨道 <small>CAMERA</small></h2>
 <div class="readings"><div><label>观察距离</label>${num('radius', 'Rₛ')}</div><div><label>仰角</label>${num('elev', '°')}</div></div>
 </section>
 <section class="experiment">
 <button class="diagram" data-act="view:4" title="展开光路实验"><h2>光子轨迹 ${icon('next', 14)}</h2>
 ${scopeBox('lightpath', '当前入射光线的偏转轨迹')}
 <div><span>${out('state')}</span>${num('rmin', 'Rₛ')}</div></button>
 ${field('impact', '碰撞参数 b', 'Rₛ', 1.7, 5, 0.01)}</section>`;
bench({
  title: '奇点',
  name: 'SINGULARITY',
  icon: 'orbit',
  logo,
  heading: `<span>黑 洞 引 力 实 验 室</span><small>GRAVITATIONAL LENSING</small>`,
  views: [
    ['暗影', 'orbit'],
    ['俯瞰', 'radar'],
    ['掠盘', 'layers'],
    ['光子环', 'focus'],
    ['光路', 'route'],
  ],
  actions: `<div class="arcline wide-only">${arc}</div>`,
  leftName: '轨道参数',
  rightName: '吸积盘',
  left,
  right,
  overlay: `<div class="compact-only orbit-data"><div>观测距离 ${num('radius', 'Rₛ')}</div><div>仰角 ${num('elev', '°')}</div></div><div class="compact-only orbit-path">${arc}</div><div class="azimuth wide-only"><span>ORBIT &nbsp; / &nbsp; ${out('mode')}</span></div><div class="caption wide-only">Rₛ &nbsp; 史瓦西半径 &nbsp; · &nbsp; 光路示意</div>`,
  initial: { boost: true, lens: true, band: 0, flux: 91, impact: 2.83 },
  start: 6,
  center: (s) => [0, s.immersive ? 0 : 0.034],
  create,
  sample,
  input(s, k, v, u) {
    s[k] = v;
    if (k === 'impact') seek(u, 4);
    else if (s.view === 4) seek(u, 0);
  },
  act(s, k, v, u) {
    if (k === 'band') s.band = Number(v);
    if (k === 'lens' || k === 'boost') s[k] = !s[k];
    if ((k === 'band' || k === 'boost') && s.view === 4) seek(u, 0);
  },
  update(s, m, u) {
    const { points, min, captured } = m.path;
    u.set({
      mode: ['SHADOW', 'POLAR', 'EDGE', 'RING', 'PATH'][s.view],
      flux: s.flux,
      impact: s.impact.toFixed(2),
      state: captured ? '被捕获' : m.mu === 0 ? '直线通过' : '偏折后逃逸',
      rmin: Math.max(min, 1).toFixed(2),
    });
    if (u.root.dataset.renderer === 'static')
      u.set(stillReading(s.view, u.root.clientWidth / u.root.clientHeight < 1.03));
    u.pressed('lens', s.lens);
    u.pressed('boost', s.boost);
    u.choices('band', s.band);
    for (const k of ['impact', 'flux']) u.range(k, s[k]);
    u.root.dataset.band = s.band;
    scope(u, 'lightpath', (g, w, h) => {
      g.translate(w * 0.5, h * 0.5);
      const r = h * 0.074;
      g.strokeStyle = '#d6dfee4d';
      g.setLineDash([1, 3]);
      g.beginPath();
      g.moveTo(-w * 0.5, 0);
      g.lineTo(w * 0.5, 0);
      g.moveTo(0, -h * 0.5);
      g.lineTo(0, h * 0.5);
      g.stroke();
      for (let i = 1; i <= 4; i++) {
        g.beginPath();
        g.arc(0, 0, r * i, 0, Math.PI * 2);
        g.stroke();
      }
      g.setLineDash([]);
      g.strokeStyle = '#ccd8f7';
      g.fillStyle = '#080810';
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.lineWidth = 1.48;
      g.strokeStyle = s.band ? '#7fedff' : '#ffca89';
      points.forEach(([x, y]) => g.lineTo(-x * r, -y * r));
      g.stroke();
      const pt = points[Math.floor(((m.phase * 0.52) % 1) * points.length)];
      g.beginPath();
      g.arc(-pt[0] * r, -pt[1] * r, 2.4, 0, Math.PI * 2);
      g.fillStyle = '#fff';
      g.fill();
    });
    scope(u, 'spectrum', (g, w, h) => {
      const total = 52;
      g.fillStyle = '#9bacc97d';
      g.fillRect(0, h * 0.5, w, 1);
      for (let i = 0; i < total; i++) {
        const x = i / total - 0.5;
        const y =
          (s.boost ? 1 - x * 1.48 : 1) *
          Math.pow(0.4 + 0.6 * Math.abs(Math.sin(x * 6.28)), 1.71) *
          (1 + 0.13 * Math.sin(32 * x + m.phase)) *
          Math.pow(m.heat, 0.54);
        const extent = h * 0.173 * y;
        g.fillStyle = s.band ? '#91deff' : x < 0 ? '#ffd9a8' : '#ee8e56';
        g.fillRect((i * w) / total, h * 0.5 - extent, (w / total) * 0.45, extent * 2);
      }
    });
  },
});

/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import { rail, out, button, num, metrics, icon } from '../../shared/voyage/widgets.js';
import { sample, levels } from './geology.js';
import { create } from './scene.js';
const title = (i, name) => `<h2><i>${i}</i>${name}<b></b></h2>`;
const layerStyles = ['#e2b07a', '#7f7b72', '#ba7045', '#526072', '#dc7e30', '#454748'];
const left = `<section class="cross">${title('01', '地质剖面')}
<div class="cut-number">${num('slice', 'm')}<button data-act="section">矿道切面 ${icon('reset')}</button></div>
${rail('slice', -34, 42, 0.1, '纵向剖切位置')}
<div class="ruler"><span>北</span><span>纵向位置</span><span>南</span></div>
<div class="column"><div class="layers">${layerStyles.map((c, i) => `<i style="--rock:${c};--w:${[0.7, 1.4, 0.7, 1.9, 0.63, 1.16][i]}"></i>`).join('')}</div><div class="lithology">${['表土与风化层', '粉砂岩', '砂质泥岩', '灰岩', '含矿带', '底板岩层'].map((v, i) => `<span><em style="background:${layerStyles[i]}"></em>${v}</span>`).join('')}</div></div></section>
<section class="train">${title('02', '井下运输')}
<div class="line-list">${levels.map((v, i) => `<button data-act="level:${i}"><i></i> L${i + 1}<b>${v} m</b><span>${out('rail' + i)}</span>${icon('next')}</button>`).join('')}</div>
<div class="freight"><label>07 号矿车</label><b>${out('trip')}</b></div>
${metrics([
  ['载矿量', 'ore', 't'],
  ['提升笼标高', 'lift', 'm'],
])}
<div class="route">${Array.from({ length: 20 }, () => '<i></i>').join('')}<b></b></div><div class="ruler"><span>装载点</span><span>卸料点</span></div>
</section>`;
const right = `<section class="fan">${title('03', '通风系统')}
<div class="fan-wheel"><div class="fan-art"><svg viewBox="-61 -61 122 122" aria-hidden="true"><g>${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0-10Q-21-20-16-48Q-6-54 12-49Q-1-36 6-10Z" fill="currentColor"/>`).join('')}</g><circle r="7.5" fill="#effefe"/></svg></div>
<div><label>总送风量</label>${num('volume', 'm³/s')}<small>风机　${out('power')} kW</small></div></div>
<div class="freight"><label>风机转速比</label>${num('fan', '%')}</div>${rail('fan', 0, 100, 1, '风机转速比')}
${button('vent', 'wind', '切换气流示踪', '气流示踪', 'wide')}</section>
<section class="stress">${title('04', '围岩应力')}
<div class="freight"><label>模拟载荷</label>${num('load', '%')}</div>${rail('load', 30, 110, 1, '模拟载荷')}
<div class="points">${levels.map((v, i) => `<button data-act="probe:${i}"><b>P0${i + 1}</b><span><i></i></span>${num('p' + i, '%')}</button>`).join('')}</div>
<div class="spectrum"></div><div class="ruler"><span>低</span><span>相对强度 · 模拟</span><span>高</span></div>${button('heat', 'layers', '切换应力分布', '应力分布', 'wide')}
</section>`;
const heading = `<div class="stamp-id"><i></i> 岩芯标本　/　SECTOR <b>07</b></div>`;
const ground = `<div class="section-title">${out('mode')}</div>`;
const logo = `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 20 13 6l6 8L25 4l12 16M3 23l17 7 17-7M3 29l17 7 17-7"/><path d="m12 18 8 4 9-4"/></svg>`;
function update(s, m, ui) {
  ui.set({
    slice: s.slice.toFixed(1),
    ore: m.tonnage.toFixed(1),
    trip: m.offset,
    lift: m.hoist.toFixed(1),
    fan: s.fan,
    volume: m.flow.toFixed(1),
    power: m.watts.toFixed(1),
    load: s.load,
    mode:
      s.view === 3
        ? '进风　/　回风　·　' + m.flow.toFixed(1) + ' m³/s'
        : s.view === 4
          ? 'P0' + (s.point + 1) + '　模拟强度　' + Math.round(m.readings[s.point] * 100) + '%'
          : s.view === 2
            ? 'L' + (s.level + 1) + '　矿车 07　·　' + m.offset
            : '',
  });
  ui.$('.route b').style.left = ((m.x + 30) / 57) * 100 + '%';
  ui.$('.fan-art svg').style.transform = 'rotate(' + s.spin + 'deg)';
  ui.range('slice', s.slice);
  ui.range('fan', s.fan);
  ui.range('load', s.load);
  ui.choices('level', s.level);
  ui.choices('probe', s.view === 4 ? s.point : -1);
  m.readings.forEach((v, i) => {
    ui.text('p' + i, Math.round(v * 100));
    ui.text('rail' + i, i === s.level ? '运行中' : '查看');
    ui.$('.points [data-act="probe:' + i + '"] i').style.width = v * 100 + '%';
  });
  ui.pressed('vent', s.view === 3 || s.vent);
  ui.pressed('heat', s.view === 4 || s.heat);
}
function keep(s, ui, i) {
  const prev = s.drawer;
  ui.go(i);
  s.drawer = prev;
}
boot({
  title: '岩脉 · 智慧矿山',
  name: 'STRATA  /  MINE SECTION',
  icon: 'mountain',
  logo,
  left,
  right,
  heading,
  ground,
  leftName: '岩层运输',
  rightName: '风机应力',
  epoch: 38244,
  start: 15,
  initial: {
    slice: 10.1,
    level: 1,
    fan: 73,
    load: 74,
    heat: false,
    vent: false,
    point: 1,
    spin: 0,
    gasTime: 0,
    lastSpin: 15,
  },
  create,
  update,
  sample(s) {
    s.spin += (s.t - s.lastSpin) * s.fan * 1.6;
    s.lastSpin = s.t;
    return sample(s);
  },
  tools: button('section', 'layers', '复位剖面', '复位剖面'),
  views: [
    ['山体剖面', 'layers'],
    ['井口全景', 'mountain'],
    ['矿车跟拍', 'truck'],
    ['通风网络', 'wind'],
    ['应力分析', 'chart'],
  ],
  act(s, k, v, ui) {
    if (k === 'section') {
      s.slice = 10.1;
      s.heat = false;
      s.vent = false;
      ui.go(0);
    }
    if (k === 'level') {
      s.level = +v;
      ui.go(2);
    }
    if (k === 'vent') {
      if (s.view === 3) {
        s.vent = false;
        ui.go(0);
      } else ui.go(3);
    }
    if (k === 'heat') {
      if (s.view === 4) {
        s.heat = false;
        ui.go(0);
      } else ui.go(4);
    }
    if (k === 'probe') {
      s.point = +v;
      ui.go(4);
    }
  },
  input(s, k, v, ui) {
    s[k] = v;
    if (k === 'slice' && s.view !== 4 && s.view !== 0) keep(s, ui, 0);
    if (k === 'fan' && s.view !== 3) keep(s, ui, 3);
    if (k === 'load' && s.view !== 4) keep(s, ui, 4);
  },
});

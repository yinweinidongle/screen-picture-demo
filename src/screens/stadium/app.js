/* SPDX-License-Identifier: MIT */
import { boot } from '../../shared/voyage/stage.js';
import {
  button,
  icon,
  metrics,
  out,
  num,
  segments,
  rail,
  trend,
  plot,
} from '../../shared/voyage/widgets.js';
import { pad } from '../../shared/voyage/math.js';
import { zones, sample, presets, capacity, attendance } from './attendance.js';
import { create } from './scene.js';
const stadium =
  'M3 10c0 4 18 4 18 0S3 6 3 10Zm0 0 2 7c1 3 13 3 14 0l2-7M8 13l1 6m7-6-1 6M6 7V3l4 1-4 1m10 2V2l4 1-4 1';
const people =
  'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 20c0-9 12-9 12 0m.5-16c5 .5 5 7 0 8m2 2q5 1 5 6';
const glow = 'M11 3 9 9l-6 2 6 2 2 7 2-7 7-2-7-2Zm8 0v4m-2-2h4m-2 11v4m-2-2h4';
const roof = 'M3 15v4h18v-4M2 11l6-5h8l6 5M9 8v7l-3-3m3 3 3-3m4 0v3';
const title = (name, en) => `<h2>${name}<small>${en}</small></h2>`;
const heading = `<div class="score"><b>曜环联队</b><i>R</i><div>2 <em>:</em> 1</div><i>C</i><b>海城竞技</b></div>`;
const tools = button('day', 'sun', '切换日间与夜间', '日景');
const left = `<section class="audience">${title('场内观众', 'ATTENDANCE')}
 <div class="filled">${num('inside', '人')}<b>${out('ratio')}%</b></div>
 <div class="bar"><i></i></div>
 <div class="cap"><span>可用座席 ${capacity.toLocaleString('en-US')}</span><span>空位 ${out('free')}</span></div>
 </section><section class="districts">${title('分区看台', 'SECTORS')}
 <div class="zones">${zones.map(({ name, id }, i) => `<button data-act="zone:${i}"><i>${id}</i><span>${name}看台</span><div><b></b></div><strong>${out('z' + i)}%</strong></button>`).join('')}</div>
 <footer><div>${out('district')} · ${out('head')} / ${out('total')}</div>${button('heat', 'layers', '切换座席热图', '热图')}</footer></section>`;
const right = `<section class="control">${title('场馆控制', 'VENUE')}
  <div class="roof-widget"><div class="roof-plan"><i></i><b></b></div>
    <div><label>屋盖开启度</label>${num('aperture', '%')}</div>
    ${button('roof', null, '开合屋盖', '闭合')}</div>
  <div class="lights">${segments('light', presets)}</div>
  <div class="line"><label>灯光强度</label>${rail('intensity', 10, 100, 1, '灯光强度')}${num('strength', '%')}</div>
  ${metrics([
    ['场地照度', 'lux', 'lx'],
    ['模拟功率', 'power', 'kW'],
  ])}
 </section><section class="movement">${title('散场人流', 'OUTFLOW')}
 <div class="flow">${num('rate', '人 / 分')}<span>已离场 ${out('left')}</span></div>
 ${trend('volume', '散场每分钟离场人数')}
 <div class="movement-time"><b>${out('position')}</b>${button('leave', 'route', '查看或重新播放散场过程', '模拟散场')}</div>
 </section>`;
const actions = `<div class="spectacle">${button('match', stadium, '恢复比赛模式', '比赛')}${button('show', glow, '切换灯光秀', '灯光秀')}${button('cover', roof, '开合屋盖', '闭合屋盖')}</div>
 <div class="scrub">${button('match', 'back', '回到比赛模式', '比赛')}<span>散场 ${out('position')}</span>${rail('minutes', 0, 22, 0.01, '散场回放进度')}<span>22:00</span>${button('replay', 'reset', '重新散场')}</div>`;
const format = (x) => x.toLocaleString('en-US');
function update(s, m, ui) {
  ui.set({
    inside: format(m.inside),
    ratio: m.percent.toFixed(1),
    free: format(capacity - m.inside),
    district: m.zone.id + ' · ' + m.zone.name + '看台',
    head: format(m.block.inside),
    total: format(m.zone.seats),
    strength: s.level,
    aperture: Math.round(m.roof),
    power: m.power,
    lux: format(Math.round(m.brightness * 1810)),
    rate: format(m.rate),
    left: format(m.exit),
    position:
      s.mode === 0
        ? '比赛进行中'
        : pad(Math.floor(m.minutes)) + ':' + pad(Math.floor(m.minutes * 60) % 60),
  });
  ui.root.dataset.exit = s.mode;
  ui.root.style.setProperty('--capacity', m.percent + '%');
  ui.root.style.setProperty('--open', m.roof * 0.5 + '%');
  const buttons = ui.$('.zones').children;
  for (const [i, area] of m.districts.entries()) {
    ui.text('z' + i, (area.ratio * 100).toFixed(1));
    buttons[i].querySelector('b').style.width = area.ratio * 100 + '%';
  }
  ui.choices('zone', s.zone);
  ui.choices('light', s.light);
  ui.pressed('heat', s.heat);
  ui.pressed('show', s.light === 1);
  ui.pressed('match', s.light === 0 && !s.mode);
  ui.button(
    'day',
    s.day ? '切换至夜景' : '切换至日景',
    s.day ? 'moon' : 'sun',
    s.day ? '夜景' : '日景',
  );
  ui.button('leave', '从头播放散场过程', 'route', s.mode === 1 ? '重新散场' : '模拟散场');
  const label = s.roof ? '闭合' : '开启';
  ui.button('roof', label + '屋盖', null, label);
  ui.button('cover', label + '屋盖', null, label + '屋盖');
  ui.range('intensity', s.level);
  ui.range('minutes', m.minutes);
  ui.$('#volume').style.setProperty('--cursor', (m.minutes / 22) * 87.4 + 11.3 + '%');
}
function leave(s, t) {
  s.mode = 1;
  s.base = t;
  s.since = s.t;
  s.heat = false;
  s.light = 0;
}
function match(s) {
  s.light = 0;
  s.mode = 0;
  s.heat = false;
}
boot({
  title: '曜环 · 智慧体育场',
  name: 'RING ARENA   /   MATCHDAY',
  icon: stadium,
  heading,
  tools,
  left,
  right,
  actions,
  epoch: 75118,
  leftName: '看台分区',
  rightName: '场馆控制',
  views: [
    ['场馆全景', stadium],
    ['观众视角', 'camera'],
    ['座席热区', people],
    ['灯光秀', glow],
    ['散场人流', 'route'],
  ],
  initial: {
    day: false,
    mode: 0,
    zone: 0,
    from: 100,
    roof: 100,
    heat: false,
    light: 0,
    level: 92,
    base: 0,
    since: 0,
    last: 0,
  },
  init(ui) {
    const values = Array.from({ length: 12 }, (_, i) => attendance(i * 2).rate);
    plot(ui.root, 'volume', values, {
      labels: values.map((_, i) => '第 ' + 2 * i + ' 分钟'),
      ticks: ['0', '11', '22 分'],
      unit: '人/分',
      axis: true,
      max: 2100,
    });
  },
  create,
  sample,
  update,
  visit(s, from, to) {
    if (to === 3) {
      s.light = 1;
      s.mode = 0;
      s.day = false;
      s.heat = false;
    } else if (to === 4) {
      if (s.mode === 0) leave(s, 7.2);
    } else if (to === 2) {
      s.heat = true;
      if (s.light === 1) s.light = 0;
    } else if (to === 1) {
      if (from === 2) s.heat = false;
    } else if (to === 0) {
      s.heat = false;
      if (s.tour) match(s);
    }
  },
  act(s, key, value, ui) {
    if (key === 'zone') {
      s.zone = +value;
      ui.go(s.view === 4 ? 4 : 1);
    }
    if (key === 'gate') {
      s.zone = +value;
      ui.go(4);
    }
    if (key === 'day') s.day = !s.day;
    if (key === 'match') {
      match(s);
      ui.go(0);
    }
    if (key === 'show' || key === 'light') {
      s.light = key === 'show' ? 1 : +value;
      if (s.light === 1) ui.go(3);
      else if (s.view === 3) ui.go(0);
    }
    if (key === 'heat') {
      s.heat = !s.heat;
      ui.go(s.heat ? 2 : 0);
    }
    if (key === 'roof' || key === 'cover') {
      s.from = sample(s).roof;
      s.roof = s.roof ? 0 : 100;
      s.last = s.t;
      if (s.view !== 0) ui.go(0);
      if (s.paused) s.from = s.roof;
    }
    if (key === 'leave' || key === 'replay') {
      leave(s, 0);
      ui.go(4);
      s.paused = false;
    }
  },
  input(s, k, v, ui) {
    if (k === 'intensity') s.level = v;
    else if (k === 'minutes') {
      s.base = v;
      s.since = s.t;
    }
  },
});

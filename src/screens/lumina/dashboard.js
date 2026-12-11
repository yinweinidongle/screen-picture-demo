import { icon, logo, skyline } from './icons.js';
import { towers, gardens, roads, modes, cameras, carParks, floorPlan } from './plan.js';

export const button = (action, label, body, selected = false, classes = '') =>
  `<button type="button" data-action="${action}" title="${label}" aria-label="${label}" class="${classes}${selected ? ' on' : ''}">${body}</button>`;
const utility = (a, t, i) => button(a, t, icon(i), false, 'utility');
const pad = (n) => String(n).padStart(2, '0');
const num = (n) => n.toLocaleString('en-US');
const tabRow = (options, name, selected) =>
  `<div class="tabs">${options.map((s, i) => button(name + i, s, s, i === selected)).join('')}</div>`;
function card(title, content, more = '', cls = '') {
  return `<section class="card ${cls}"><div class="heading"><i></i><h2>${title}</h2>${more}</div><div class="inner">${content}</div></section>`;
}
function metric(i, title, total, unit = '') {
  return `<div class="metric">${icon(i)}<span>${title}</span><div><b>${total}</b> <small>${unit}</small></div></div>`;
}
const metrics = (...list) =>
  '<div class="metrics">' + list.map((l) => metric(...l)).join('') + '</div>';
const row = (title, value) =>
  `<div class="row"><span>${title}</span><strong>${value}</strong></div>`;
const led = (title, ok = true) => `<span class="led${ok ? '' : ' off'}">${title}</span>`;
const legend = (color, title) => `<span style="--ink:${color}" class="legend">${title}</span>`;
const big = (value, unit) => `<div class="big"><b>${value}</b> <small>${unit}</small></div>`;
const delta = (value, caption = '环比') =>
  `<span class="delta">${caption} <em>↓ ${value}%</em></span>`;
const toggle = (action, on) => button(action, on ? '关闭' : '开启', `<i></i>`, on, 'switch');
function choices(list, action, current, iconName, subtitles) {
  return (
    '<div class="choices">' +
    list
      .map(({ name }, i) =>
        button(
          action + i,
          name,
          `${icon(iconName)}<span>${name}</span><small>${subtitles[i]}</small>${icon('next')}`,
          current === i,
        ),
      )
      .join('') +
    '</div>'
  );
}
const curves = [
  [
    [178, 139, 173, 298, 376, 624, 675, 547, 536, 677, 756, 655, 820, 632, 625, 408, 381],
    [205, 229, 222, 255, 452, 522, 570, 482, 399, 477, 595, 491, 582, 480, 521, 427, 334],
    ['00:00', '06:00', '12:00', '18:00', '24:00'],
  ],
  [
    [9, 11, 13, 12, 15, 8, 7],
    [8, 9, 11, 14, 13, 10, 9],
    ['一', '二', '三', '四', '五', '六', '日'],
  ],
  [
    [75, 66, 93, 123, 103, 117, 99, 122, 131, 110, 92, 88],
    [50, 70, 84, 78, 89, 102, 131, 91, 94, 79, 86, 76],
    ['01', '03', '05', '07', '09', '12'],
  ],
  [
    [40, 37, 56, 95, 162, 134, 100, 88, 95, 154, 198, 178, 132],
    [31, 30, 43, 80, 115, 100, 97, 78, 79, 114, 151, 141, 106],
    ['06:00', '09:00', '12:00', '15:00', '18:00'],
  ],
  [
    [28, 32, 40, 36, 45, 39, 52, 51, 49, 54, 52, 53, 49],
    [29, 26, 24, 31, 25, 26, 31, 26, 25, 31, 32, 34, 35],
    ['00:00', '06:00', '12:00', '18:00', '24:00'],
  ],
  [
    [23, 15, 46, 33, 21, 43, 51, 38, 62, 52, 43, 61],
    [8, 11, 25, 20, 14, 24, 26, 35, 40, 51, 39, 41],
    ['08:00', '10:00', '12:00', '14:00', '16:00', '19:00'],
  ],
];
const colors = ['#49f4e5', '#5e9fff'];
export function chartInfo(key, i) {
  const [a, b] = curves[key],
    label =
      key === 1
        ? '周' + '一二三四五六日'[i]
        : key === 2
          ? i + 1 + ' 月'
          : pad(Math.trunc(i * [1.5, 0, 0, 1, 2, 1][key]) + [0, 0, 0, 6, 0, 8][key]) +
            ':' +
            (key === 0 && i % 2 ? '30' : '00');
  return [label, a[i], b[i]];
}
function chart(key, first, second) {
  const [a, b, labels] = curves[key],
    max = [1000, 20, 160, 220, 80, 80][key];
  const list = a.map((_, i) => (i * 248) / (a.length - 1));
  const y = (v) => 112 - (105 * v) / max;
  const path = (data) =>
    data.reduce((s, v, i) => {
      if (!i) return 'M0 ' + y(v);
      const mid = (list[i] + list[i - 1]) / 2;
      return (
        s + ' C' + mid + ' ' + y(data[i - 1]) + ' ' + mid + ' ' + y(v) + ' ' + list[i] + ' ' + y(v)
      );
    }, '');
  return `<div class="key">${legend(colors[0], first)}${legend(colors[1], second)}</div>
 <div class="graph" data-chart="${key}" data-length="${a.length}">
 <div class="yaxis">${Array.from({ length: 5 }, (_, i) => '<small>' + (max * (4 - i)) / 4 + '</small>').join('')}</div>
 <div class="plot">
 <svg viewBox="0 0 248 112" preserveAspectRatio="none" aria-label="${first}与${second}对比" role="img">
 <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#34f6e4" stop-opacity=".39"/><stop offset="1" stop-color="#38f1e3" stop-opacity=".01"/></linearGradient></defs>
 ${Array.from({ length: 5 }, (_, i) => '<path d="M0 ' + (7 + (105 * i) / 4) + ' h248" stroke="#a1d6f63e" stroke-dasharray="3 3" stroke-width=".85"/>').join('')}
 <path d="${path(a)}L248 112H0Z" fill="url(#area)"/>
 <path d="${path(b)}" stroke="${colors[1]}" stroke-width="1.8" fill="none"/>
 <path d="${path(a)}" stroke="${colors[0]}" stroke-width="2.15" fill="none"/>
 <circle cx="${list[a.indexOf(Math.max(...a))]}" cy="${y(Math.max(...a))}" r="3.3" stroke="#e4ffff" stroke-width="1.6" fill="#19cbbd"/>
 </svg>
 <div class="xaxis">${labels.map((v, i) => '<small style="left:' + (i * 100) / (labels.length - 1) + '%">' + v + '</small>').join('')}</div><div class="cursor"><output></output></div>
 </div></div>`;
}
function energy(s) {
  const key = s.period;
  return card(
    '能耗分析',
    `
 <div class="mainvalue">${big(['12,684', '75,000', '121.9'][key], key === 2 ? '万 kWh' : 'kWh')}${delta([8.6, 3.1, 4.9][key])}</div>
 ${chart(key, ['今日用电', '本周 · 千度', '本年 · 千度'][key], ['昨日用电', '上周', '去年'][key])}`,
    tabRow(['日', '周', '年'], 'period', key),
    'trend',
  );
}
function parking() {
  const capacity = carParks.reduce((s, p) => s + p.max, 0),
    used = carParks.reduce((s, p) => s + p.used, 0);
  return card(
    '车位使用',
    `<div class="donut-row">
   <div class="donut" style="--ratio:${(used / capacity) * 100}%"><svg viewBox="0 0 112 112"><circle cx="56" cy="56" r="53" stroke-dasharray="1 3" stroke-width="3.7" stroke="#83b5d786" fill="none"/></svg>
   <div><b>${((used / capacity) * 100).toFixed(1)}<small>%</small></b><span>使用率</span></div></div>
   <div class="total">${row(legend('#a5c7e4', '总车位'), capacity)}${row(legend(colors[0], '已占用'), used)}${row(legend('#568cf9', '空闲中'), capacity - used)}</div>
 </div>
 <div class="meters">${carParks.map((p, i) => `<div><div class="row"><span>${p.name}</span><strong>${p.used} <small>/ ${p.max}</small></strong></div><div class="bar"><i style="width:${(100 * p.used) / p.max}%;--tone:${[colors[0], colors[1], '#8c9eff'][i]}"></i></div></div>`).join('')}</div>`,
    button('mode4', '进入交通管理', icon('next'), false, 'link'),
    'parking',
  );
}
function monitor(s) {
  return card(
    '安防监控',
    `<div class="cam-pic"><button data-action="mode2" aria-label="放大监控画面" id="feed">
 <span class="live">CAM ${pad(s.feed + 1)}</span>${icon('expand')}</button></div>
 <div class="cam-title">${button('prev', '上个机位', icon('prev'))}<div>${cameras[s.feed].name}</div>${button('next', '下个机位', icon('next'))}</div>
 <div class="cam-stats"><div>在线设备 <b>128</b></div><div>今日告警 <b>03</b></div></div>`,
    led('在线'),
    'monitor',
  );
}
function overview(s) {
  const total = towers.reduce((acc, t) => acc + t.w * t.d * t.n, 0);
  return [
    card(
      '园区概况',
      `
 <div class="hero"><div><span>地上建筑面积</span>${big((total / 10000).toFixed(2), '万 m²')}</div>${skyline()}</div>
 ${metrics(['park', '入驻企业', '86', '家'], ['people', '园区人数', '3,726', '人'], ['chip', '物联设备', '1,284', '台'], ['chart', '入驻率', '96.8', '%'])}`,
      led('运行正常'),
      'overview',
    ) + energy(s),
    monitor(s) + parking(),
  ];
}
function floors(s) {
  const building = towers[s.tower],
    fp = floorPlan(building, s.level),
    room = fp.rooms[s.room];
  return [
    card(
      '楼层导航',
      `
   ${tabRow(['A 座', 'B 座', 'C 座'], 'tower', s.tower)}
   <div class="floor-title"><span>${building.name}</span><b>${s.level}F</b></div>
   <div class="floor-grid">${Array.from({ length: building.n }, (_, i) => button('level' + (i + 1), i + 1 + ' 层', pad(i + 1), s.level === i + 1)).join('')}</div>
   <div class="pager">${button('lower', '下一层', icon('down') + '下一层')}${button('higher', '上一层', icon('up') + '上一层')}</div>`,
      '',
      'levels',
    ) +
      card(
        '本层概况',
        metrics(
          ['layers', '使用面积', num(fp.total), 'm²'],
          ['people', '在场人数', fp.rooms.reduce((n, r) => n + r.people, 0), '人'],
          [
            'temp',
            '平均室温',
            (fp.rooms.reduce((n, r) => n + Number(r.temp), 0) / 4).toFixed(1),
            '°C',
          ],
          ['rain', '相对湿度', 42 + (s.level % 9), '%'],
        ) + `<div class="status-line">${led('消防正常')}${led('空气优良')}</div>`,
        '',
        'details',
      ),
    card(
      '空间分布',
      choices(
        fp.rooms,
        'room',
        s.room,
        'grid',
        fp.rooms.map((r) => r.people + ' 人'),
      ),
      '',
      'areas',
    ) +
      card(
        '房间详情',
        `
    <div class="room-title"><b>${room.name}</b>${led(room.id)}</div>
    ${row('室内面积', room.area + ' m²')}${row('在场人数', room.people + ' 人')}${row('室内温度', room.temp + ' °C')}
    <div class="toggle">${icon('lamp')}灯带照明${toggle('light', s.lighting[s.room])}</div>
    `,
        '',
        'details',
      ),
  ];
}
function security(s) {
  return [
    card(
      '监控机位',
      choices(
        cameras,
        'feed',
        s.feed,
        'camera',
        cameras.map((_, i) => 'CAM ' + pad(i + 1)),
      ),
      led('4 路演示'),
      'areas',
    ) +
      card(
        '安防设备',
        metrics(
          ['camera', '在线监控', '128', '路'],
          ['shield', '门禁设备', '36', '台'],
          ['wifi', '在线率', '100', '%'],
          ['people', '巡逻人员', '12', '人'],
        ) + row('巡检状态', led('正常')),
        '',
        'details',
      ),
    card(
      '通行趋势',
      `<div class="mainvalue">${big('1,862', '人次')}${delta('4.7')}</div>${chart(3, '今日进入', '今日离开')}`,
      '',
      'trend',
    ) +
      card(
        '今日告警',
        `<div class="events">${[
          ['16:27', '东区停车场', '车辆超时', 2],
          ['14:16', '南门入口', '访客滞留', 0],
          ['09:50', '空中连廊', '通道占用', 3],
        ]
          .map(([time, name, item, i]) =>
            button(
              'feed' + i,
              '查看' + name,
              `<span>${name} · ${item}</span><small>${time}</small><em>已处理</em>${icon('next')}`,
            ),
          )
          .join('')}</div>`,
        led('已处理 3'),
        'events-wrap',
      ),
  ];
}
function ecology(s) {
  const index = s.location < 0 ? 0 : s.location;
  const g = gardens[index];
  return [
    card(
      '园区绿化',
      `<div class="hero"><div>绿化覆盖率${big('38.6', '%')}</div>${icon('leaf')}</div>
 ${metrics(['layers', '绿地面积', '6,240', 'm²'], ['leaf', '乔木总数', '286', '株'], ['rain', '用水量', '12.6', 'm³'], ['wind', '空气指数', '28', '优'])}`,
      led('适宜'),
      'overview',
    ) + card('环境趋势', chart(4, '土壤湿度 %', '温度 °C'), '', 'trend'),
    card(
      '绿地分区',
      choices(
        gardens,
        'location',
        s.location,
        'leaf',
        gardens.map((_, i) => (s.water[i] ? '喷灌中' : '待机')),
      ),
      button('all', '全部绿地', '全景', false, 'link'),
      'areas',
    ) +
      card(
        g.name,
        `${row('环境温度', g.temp + ' °C')}${row('土壤湿度', g.water + ' %')}${row('PM2.5', g.air + ' μg/m³')}
 <div class="toggle">${icon('rain')}模拟喷灌${toggle('watering', s.water[index])}</div>`,
        '',
        'details',
      ),
  ];
}
function traffic(s) {
  return [
    card(
      '交通态势',
      `<div class="hero"><div>今日驶入${big('486', '车次')}</div>${icon('car')}</div>${metrics(['car', '当前在场', '288', '辆'], ['layers', '剩余车位', '132', '个'], ['bolt', '充电桩', '32', '台'], ['chart', '环路车流', '28', '辆'])}`,
      led('畅通'),
      'overview',
    ) + card('车流趋势', chart(5, '进场车辆', '离场车辆'), '', 'trend'),
    card(
      '路网定位',
      choices(roads, 'location', s.location, 'car', ['正常', '34 辆', '畅通']),
      button('all', '全部路网', '全景', false, 'link'),
      'areas',
    ) + parking(),
  ];
}
export function panels(s) {
  const [left, right] = [overview, floors, security, ecology, traffic][s.mode](s);
  return `<aside class="side left">${left}</aside><aside class="side right">${right}</aside>`;
}
export function pins(s) {
  if (s.mode === 2 || (s.mode >= 3 && s.location >= 0)) return '';
  const places =
    s.mode === 0
      ? towers
      : s.mode === 1
        ? floorPlan(towers[s.tower], s.level).rooms
        : s.mode === 3
          ? gardens
          : roads;
  return places
    .map(({ name, id }, i) => {
      const tag = s.mode === 0 ? id : icon(s.mode === 3 ? 'leaf' : 'car');
      return button(
        (s.mode === 0 ? 'building' : s.mode === 1 ? 'room' : 'location') + i,
        name,
        (s.mode === 1 ? '' : '<i>' + tag + '</i>') + name,
        s.mode === 1 && s.room === i,
        'pin p' + i,
      );
    })
    .join('');
}
export function shell() {
  return `<header><div class="brand">${logo}<div>云序中心<small>LUMINA PARK</small></div></div>
 <div class="headline"><span></span><h1>智慧楼宇运营平台</h1><span></span></div>
 <div class="clock">${icon('weather')}<span>23°C</span><time></time>${utility('full', '全屏切换', 'expand')}</div></header>
 <div id="pins"></div><div id="sides"></div><div id="caption"></div>
 <div class="compact-stats"></div><div class="tools"></div><div class="bottom">
 <span class="source">${icon('wifi')} 模拟数据</span>
 <nav aria-label="场景切换">${modes.map((name, i) => button('mode' + i, name, icon(['park', 'layers', 'shield', 'leaf', 'car'][i]) + '<span>' + name + '</span>')).join('')}</nav>
 <div class="actions"></div></div>
 <div class="mobile">${utility('left', '左侧数据', 'chart')}${utility('right', '右侧数据', 'grid')}</div>
 <button id="reveal" data-action="hide" title="显示界面" aria-label="显示界面">${icon('eye')}</button>
 <div class="fallback-info">静态预览 · 当前设备无法显示 WebGL 2</div>`;
}
export function controls(s, live) {
  const room = floorPlan(towers[s.tower], s.level).rooms[s.room];
  const garden = gardens[Math.max(0, s.location)] || gardens[0];
  const entries = [
    [
      ['园区人数', '3,726', '人'],
      ['今日用电', '12,684', 'kWh'],
      ['空闲车位', '132', '个'],
    ],
    [
      ['当前楼层', towers[s.tower].id + ' · ' + s.level, 'F'],
      [room.name, room.people, '人'],
      ['室内温度', room.temp, '°C'],
    ],
    [
      ['安防在线', '128', '路'],
      ['今日告警', '03', '起'],
      ['已处理', '03', '起'],
    ],
    [
      ['绿化覆盖率', '38.6', '%'],
      ['环境温度', garden.temp, '°C'],
      ['土壤湿度', garden.water, '%'],
    ],
    [
      ['今日驶入', '486', '车次'],
      ['当前在场', '288', '辆'],
      ['空闲车位', '132', '个'],
    ],
  ][s.mode];
  document.querySelector('.compact-stats').innerHTML = entries
    .map(([title, n, unit], i) =>
      button(
        i === 2 ? 'right' : 'left',
        title,
        '<span>' + title + '</span><b>' + n + ' <small>' + unit + '</small></b>',
      ),
    )
    .join('');
  document.querySelector('.tools').innerHTML = live
    ? utility('in', '放大', 'plus') +
      utility('out', '缩小', 'minus') +
      utility('reset', '恢复默认视角', 'reset')
    : '';
  document.querySelector('.actions').innerHTML =
    (live
      ? (s.mode !== 1
          ? utility('day', s.day ? '切换至蓝调夜景' : '切换至日景', s.day ? 'moon' : 'sun')
          : '') +
        button('orbit', s.tour ? '停止环绕' : '自动环绕', icon('orbit'), s.tour, 'utility')
      : '') + utility('hide', '沉浸模式', 'hide');
  document.querySelectorAll('nav button').forEach((el, i) => {
    el.classList.toggle('on', i === s.mode);
    el.setAttribute('aria-pressed', String(i === s.mode));
  });
  document.querySelector('#caption').innerHTML =
    s.mode === 2
      ? `<div class="view-name">${button('prev', '上个机位', icon('prev'))}${led('CAM ' + pad(s.feed + 1))}${cameras[s.feed].name}${button('next', '下个机位', icon('next'))}</div>`
      : s.mode === 1
        ? '<div class="view-name">' +
          towers[s.tower].id +
          ' 座　' +
          towers[s.tower].name +
          '　' +
          s.level +
          'F</div>'
        : s.mode > 2 && s.location >= 0
          ? button(
              'all',
              '返回全景',
              icon('prev') + (s.mode === 3 ? gardens : roads)[s.location].name + ' · 返回全景',
              false,
              'view-name',
            )
          : '';
}
export function clock() {
  const d = new Date();
  document.querySelector('time').innerHTML =
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes()) +
    ':' +
    pad(d.getSeconds()) +
    '<small>' +
    d.getFullYear() +
    '.' +
    pad(d.getMonth() + 1) +
    '.' +
    pad(d.getDate()) +
    '</small>';
}

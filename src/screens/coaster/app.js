/* SPDX-License-Identifier: MIT */
import {
  room,
  plotKeys,
  panel,
  crest,
  out,
  num,
  command,
  metric,
  title,
  choice,
  scopeBox,
  graph,
  listenPlot,
  ticks,
  seq,
  clamp,
  bit,
  seek,
} from '../../shared/atelier/control.js';
import { create } from './scene.js';
import { track, ride } from './track.js';
const course = seq(371, (i) => track.frames[Math.floor((i / 370) * (track.frames.length - 1))]);
const plan = course.map(({ p }) => [(p.x + 205) / 318, (p.z + 89) / 105]);
const elevation = course.map(({ p }, i) => [i / 370, 0.909 - 0.0161 * p.y]);
function jump(s, x) {
  s.seconds = track.timeAt(clamp(x, 0, 0.999999));
  s.tour = false;
}

room({
  title: '凌越 · 过山车动力学',
  name: 'SUNSET　/　COASTER',
  icon: 'route',
  logo: crest(
    `<path d="M3 37C23 36 39 31 39 17a13 13 0 0 0-26 0c0 14 15 20 32 21M4 44C22 43 45 34 45 17a19 19 0 1 0-38 0c0 18 23 26 37 27" stroke-width="3.4"/>`,
  ),
  heading: `<strong>PIER　72</strong><i></i>落日海岸 · 环形轨道`,
  leftName: '速度载荷',
  rightName: '行程',
  views: [
    ['回环', 'orbit', 'LOOP'],
    ['追车', 'camera', 'CHASE'],
    ['前排', 'focus', 'POV'],
    ['全线', 'route', 'MAP'],
    ['海岸', 'sun', 'PIER'],
  ],
  initial: { pace: 1, seconds: track.timeAt(track.enter + 0.045), night: true },
  selectors: ['pace'],
  switches: ['night'],
  left: panel(
    `<div class="status"><strong>${out('viewNo')}</strong>${out('location')}</div>
 <div class="km">${out('speed')}<small>KM/H</small></div>
 <div class="force">${metric('轨道高度', 'alt', 'm')}${metric('法向载荷', 'force', 'g')}</div>
 ${scopeBox('plan', '俯视轨迹，点选位置移动列车')}<div class="mapline">${num('dist', 'm')} / ${track.length.toFixed(0)} m</div>`,
    'data',
  ),
  right: panel(
    `<div class="replay">${title('回放速度')}${choice('pace', ['0.5×', '1×', '1.5×'])}${command('again', '重看回环', 'reset', 'again')}</div>
 <div class="plot"><div class="scale">${out('location')}<span>轨道纵剖面　/　m</span><b>${out('dist')} M</b></div>
 ${scopeBox('elevation', '拖动纵剖图，按里程定位列车')}${ticks(['0', '200', '400', '600', '814'])}</div>`,
    'scrub',
  ),
  actions: `${command('night', '夜场', 'moon', 'mode')}<div class="velocity">${num('speed', 'km/h')} &nbsp; ${num('force', 'g')}</div>`,
  sample: ride,
  create,
  center: (s) => (s.view === 1 || s.view === 2 ? [0, 0] : [0.041, 0.029]),
  init(u) {
    const position = {
      max: Math.round(track.length),
      current: (s, m) => Math.round(m.distance),
      change(s, v) {
        jump(s, v === position.max ? 1 : v / track.length);
        s.paused = true;
      },
      describe: (v) => '轨道里程 ' + v + ' 米',
    };
    for (const id of ['plan', 'elevation']) plotKeys(u, id, position);
    listenPlot(u, 'elevation', (x) => {
      jump(u.s, x);
      u.s.paused = true;
    });
    listenPlot(u, 'plan', (x, y) => {
      let at = 0,
        min = Infinity;
      for (let i = 0; i < plan.length; i++) {
        const a = plan[i],
          d = Math.hypot((a[0] - x) * 3, a[1] - y);
        if (d < min) {
          min = d;
          at = i;
        }
      }
      jump(u.s, at / 370);
      u.s.paused = true;
    });
  },
  act(s, k, v, u) {
    if (k === 'again') {
      jump(s, track.enter - 0.032);
      s.paused = false;
      if (![1, 2].includes(s.view)) seek(u, 0);
    }
    if (k === 'jump') {
      jump(s, v);
      s.paused = true;
    }
  },
  animate(s, m, u, dt) {
    if (!s.paused) s.seconds += dt * [0.5, 1, 1.5][s.pace];
  },
  update(s, m, u) {
    const x = m.progress;
    bit(u, 'night', s.night);
    u.set({
      speed: m.velocity.toFixed(1),
      force: m.gForce.toFixed(2),
      alt: m.altitude.toFixed(1),
      dist: Math.floor(m.distance),
      location: m.location,
    });
    graph(u, 'plan', ({ stroke, dot }) => {
      stroke(plan, '#f9dac2a1', 1.69);
      stroke(plan.slice(0, Math.ceil(370 * x)), '#ff762c', 2.24);
      dot((m.pose.p.x + 205) / 318, (m.pose.p.z + 89) / 105, 4.47, '#ff5423', '#fff8da');
    });
    graph(u, 'elevation', ({ g, w, bar, stroke, dot, fade }) => {
      for (let j = 0; j < 5; j++) bar((j * 200) / track.length, 0, 1 / w, 1, '#f6d8ba30');
      for (let j = 0; j < 3; j++) bar(0, 0.22 + 0.336 * j, 1, 0.018, '#f9dfc230');
      stroke([[0, 1], ...elevation, [1, 1]], null, 0, fade(['#ff7b3c92', '#fb813c16']));
      stroke(elevation, '#edc798', 1.7);
      stroke(elevation.slice(0, Math.ceil(x * 370)), '#ff631f', 2.35);
      bar(x, 0, 0.002, 1, '#fcedd9d1');
      dot(x, 0.909 - m.altitude * 0.0161, 4.33, '#ff5c25', '#fff6d8');
    });
  },
});

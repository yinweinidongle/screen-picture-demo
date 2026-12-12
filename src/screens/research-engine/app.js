/* SPDX-License-Identifier: MIT */
import {
  atlas,
  command,
  mark,
  scopeBox,
  bit,
  svg,
  ticks,
  num,
  rail,
  lines,
  out,
  pointer,
  graph,
  icon,
  seek,
  stats,
  rule,
} from '../../shared/frontier/station.js';
import { create } from './scene.js';
import { designs, rank, sample } from './design.js';
const crest = mark(
  lines(
    10,
    (i) =>
      `<ellipse transform="rotate(${i * 18} 24 24)" cx="24" cy="24" rx="7" ry="22" stroke-width="1.74"/>`,
  ),
);
function profile(n) {
  return svg(
    '0 0 90 56',
    `<path d="M8 41 35 25 82 34 57 51Z" fill="currentColor" opacity=".23"/>
 <g stroke="currentColor" stroke-linejoin="round" stroke-width="1.3" fill="#fcfbff">${lines(
   n,
   (i) => {
     const x = 8 + (48 * i) / (n - 1);
     return `<path d="M${x} ${14 + (9 * i) / (n - 1)} l25 -12 v24 l-25 14Z"/>`;
   },
 )}<path d="M8 40 56 49 81 35 V40 L56 54 8 45Z" fill="currentColor"/></g>`,
  );
}
const rack = `<div class="samples">${designs.map(({ id, fins, name }) => `<button class="specimen" data-act="choice:${id}" title="${name} · ${fins} 片" aria-label="查看 ${name}，${fins} 片翅片">${profile(fins)}<span>${name}</span><i></i></button>`).join('')}</div>`;
const steps = ['结构提案', '热学评测', '目标排序', '方案推荐'];
const left = `<section class="question"><span>任务 01</span><h2>芯片散热器</h2>
 <p>在相同底座上，调整翅片数量，平衡温升和重量。</p></section>
 <section class="priority">
 <div><label for="weight">散热权重</label>${num('weight', '%')}</div>
 ${rail('weight', 0, 100, 1, '散热权重')}
 ${ticks(['更轻', '更冷'])}
 </section>
 <section class="agents">
 ${rule('协同推演', '模拟智能体')}
 <ol>${steps.map((s, i) => `<li><i>${icon(['layers', 'sun', 'chart', 'focus'][i])}</i><div><b>${s}</b>${out('result' + i)}</div></li>`).join('')}</ol>
 ${command('run', '重新推演', 'reset')}
 </section>`;
const right = `<section class="score">
 <div class="topline"><span>${out('model')}</span>${out('place')}</div>
 <div class="overall">${num('score', '分')}<div>综合得分<br/>${out('fins')} 片翅片</div></div>
 ${stats([
   ['质量', 'mass', 'g'],
   ['模拟峰温', 'temp', '°C'],
 ])}
 </section>
 <section class="objective">
 ${rule('质量与峰温', '7 个候选')}
 ${scopeBox('frontier', '点击散点查看该质量和温度对应的设计')}
 <div class="score-key"><i></i> 当前 <i></i> 推荐 <span>质量 g →</span></div>
 <div class="suggestion"><div><b>${out('compareTitle')}</b>${out('hint')}</div>${command('prefer', '查看', 'next')}</div>
 </section>
 <section class="mode-options">${command('heat', '热图', 'sun')}${command('wind', '流线', 'wind')}</section>`;
const overlay = `<section class="specimen-set"><div>${rule('候选方案', 'A01 — A07')}</div>${rack}</section>
 <div class="thermalbar"><span>低</span><i></i>高</div>`;
const point = (d) => [0.148 + 0.796 * (1 - d.light), 0.114 + 0.788 * ((80 - d.temp) / 40)];
function change(s, id) {
  s.choice = id;
  s.run = -1;
}
const startWeight = 63;
atlas({
  title: '智研',
  name: 'SYNTH / LAB',
  logo: crest,
  icon: 'chip',
  left,
  right,
  overlay,
  leftName: '设计任务',
  rightName: '评测结果',
  heading: '<span>自主研究系统</span><i></i><b>工程设计</b><em>/</em>散热器优化',
  views: [
    ['总成', 'box'],
    ['热场', 'sun'],
    ['风道', 'wind'],
    ['分解', 'layers'],
    ['对照', 'grid'],
  ],
  initial: {
    weight: startWeight,
    choice: rank(startWeight).best.id,
    run: -1,
    heat: false,
    wind: true,
  },
  inputs: ['weight'],
  center: (s) => [-0.005, 0.042],
  portrait: (s, a) => [0, a < 1 ? 0.012 : 0],
  sample,
  create,
  init(u) {
    pointer(u, 'frontier', (x, y, s) => {
      const options = rank(s.weight).candidates;
      const distance = (d) => Math.hypot(point(d)[0] - x, 0.48 * (point(d)[1] - y));
      change(s, options.sort((a, b) => distance(a) - distance(b))[0].id);
    });
  },
  animate(s, m, u, dt) {
    if (s.run >= 0 && !s.paused) {
      s.run += dt;
      if (s.run >= 6.74) {
        change(s, m.best.id);
        u.refresh();
      }
    }
  },
  input(s, k, v) {
    if (k === 'weight') change(s, rank(v).best.id);
  },
  act(s, k, v, u) {
    if (k === 'choice') change(s, +v);
    if (k === 'run') {
      if (s.run >= 0) change(s, sample(s).selected.id);
      else {
        s.run = 0;
        s.paused = false;
        s.tour = false;
        seek(u, 0);
      }
    }
    if (k === 'prefer') change(s, sample(s).comparison.id);
    if (k === 'wind') {
      if (s.view === 3 || s.view === 4) {
        seek(u, 2);
        s.wind = true;
      } else {
        if (s.view === 2) {
          seek(u, 0);
          s.wind = false;
        } else s.wind = !s.wind;
      }
    }
    if (k === 'heat') {
      if (s.view === 1) {
        seek(u, 0);
        s.heat = false;
      } else s.heat = !s.heat;
    }
  },
  update(s, m, u) {
    const { selected: d, best: b, candidates, comparison: c, stage } = m,
      active = s.run >= 0;
    u.choices('choice', d.id);
    bit(u, 'thermal', s.heat || s.view === 1);
    u.pressed('heat', s.heat || s.view === 1);
    u.pressed('wind', s.view === 2 || (s.wind && s.view !== 4 && s.view !== 3));
    u.button(
      'run',
      active ? '停止推演' : '重新推演',
      active ? 'pause' : 'reset',
      active ? '停止推演' : '重新推演',
    );
    u.set({
      model: d.name,
      score: d.score.toFixed(1),
      place: '排名 0' + d.rank + ' / 07',
      fins: d.fins,
      mass: +d.mass.toFixed(1),
      temp: d.temp.toFixed(1),
      result0: stage === 0 ? '生成 ' + d.name : '7 组结构 · 4 至 16 片',
      result1:
        stage < 1
          ? '等候提案'
          : stage === 1
            ? '评估中 ' + (m.scanned + 1) + ' / 7'
            : '峰温与质量已估算',
      result2: stage < 2 ? '等待评测' : '散热 ' + s.weight + '% · 轻量 ' + (100 - s.weight) + '%',
      result3: stage === 3 ? b.name + ' · ' + b.fins + ' 片翅片' : '等待排序',
      compareTitle: (b.id === d.id ? '对照 ' : '推荐 ') + c.name,
      hint: c.mass.toFixed(1) + ' g　' + c.temp.toFixed(1) + ' °C',
    });
    u.root
      .querySelectorAll('.agents li')
      .forEach((el, i) => (el.dataset.step = i === stage ? 'now' : stage < i ? 'next' : 'done'));
    u.root
      .querySelectorAll('.specimen')
      .forEach((el, i) => el.classList.toggle('best', i === b.id && stage === 3));
    graph(u, 'frontier', ({ bar, dot, stroke, label }) => {
      for (let j = 0; j < 5; j++) {
        const y = 0.114 + j * 0.197;
        label([80, 70, 60, 50, 40][j], 0.094, y, '#706f82', 'right', 11);
        bar(0.13, y, 0.86, 0.006, '#211a481b');
      }
      for (let j = 0; j < 4; j++) {
        const x = 0.148 + j * 0.265;
        bar(x, 0.086, 0.003, 0.82, '#211a481b');
        label(74 + 27 * j, x, 0.956, '#6e677e', 'center', 10);
      }
      stroke(candidates.map(point), '#9077db', 1.45);
      candidates.forEach((e) =>
        dot(...point(e), e.id === d.id ? 5 : 3, e.id === d.id ? '#5f36d4' : '#c2b4fc', '#fff'),
      );
      if (!active) dot(...point(b), 8, null, '#ef763e');
      label('°C', 0.012, 0.03, '#68637c', 'left', 11);
    });
  },
});

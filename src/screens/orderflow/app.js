/* SPDX-License-Identifier: MIT */
import {
  bench,
  svg,
  litPath,
  out,
  rail,
  segments,
  scope,
  scopeBox,
  graticule,
  seq,
  listenPlot,
  command,
  stats,
} from '../../shared/prism/ui.js';
import { clock, mod, clamp } from '../../shared/voyage/math.js';
import { landscape } from './terrain.js';
import { replay, history, hz, duration, price } from './book.js';
const tape = replay(),
  end = duration * hz - 1;
const chart = seq(duration, (i) => {
  const frame = tape.frames[history + (i + 1) * hz - 1];
  return {
    price: frame.last,
    volume: frame.volume - (i ? tape.frames[history + i * hz - 1].volume : 0),
  };
});
const red = '#ff6578',
  green = '#3bf0c5';
const dt = (t) => clock(t + 34200);
const badge = svg(
  '0 0 44 44',
  `<g fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="currentColor" stroke-width="2.6">${seq(5, (i) => `<path d="M4 ${22 - i * 3.5}l8 -4 10 8 10 -7 8 3" opacity="${1 - i * 0.142}" transform="translate(0,${i * 7 - 8})"/>`).join('')}</g>`,
);
const labels = [
  '左右对照  /  24 档深度 · 近 16 s',
  '俯视深度  /  亮度表示挂单量',
  '沿价差穿行  /  光粒表示成交',
  '柱体逐层堆叠  /  由下至上排队',
  '最近 84 笔  /  高度表示成交量',
];
const quoteList = (dir) =>
  seq(6, (i) => {
    const rank = dir > 0 ? i + 1 : i - 6;
    return `<button class="ladder ${dir > 0 ? 'pos' : 'neg'}" data-act="rank:${rank}"><span>${dir > 0 ? '买' : '卖'} ${Math.abs(rank)}</span>${out('p' + rank)}${out('n' + rank)}${out('q' + rank)}</button>`;
  }).join('');
const stamp = (step) => dt(step / hz) + '.' + String(mod(step, hz) * 125).padStart(3, '0');
const fillList = seq(
  6,
  (i) =>
    `<button class="prints" data-act="print:${i}">${out('when' + i)}${out('side' + i)}${out('fill' + i)}${out('lot' + i)}</button>`,
).join('');
const headline = stats([
  ['开盘', 'open'],
  ['最高', 'high'],
  ['最低', 'low'],
  ['成交量 · 手', 'vol'],
  ['委买占比', 'ratio'],
]);
const track = `<div class="track"><div class="times"><label for="position">成交回放</label> ${out('point')} <small> / 03:00</small></div>
${command('skip:-1', '上一笔', 'M5 5v14M18 5v14L7 12Z')}${command('skip:1', '下一笔', 'M19 5v14M6 5v14l11-7Z')}
${segments('rate', ['¼×', '1×', '2×'])}</div>`;
function graph(u, m) {
  for (const id of ['series', 'quotes'])
    scope(u, id, (g, w, h) => {
      const x = (i) => (i * w) / duration,
        lo = tape.frames.at(-1).low,
        hi = tape.frames.at(-1).high;
      const y = (p) => h * (0.765 - (0.71 * (p - lo)) / (hi - lo));
      graticule(g, w, h, 12, 4, '#b0ccd21f');
      const width = w / duration;
      chart.forEach((e, i) => {
        g.fillStyle = e.price >= chart[i - 1]?.price ? green : red;
        g.globalAlpha = i <= m.t ? 0.73 : 0.28;
        const qty = (h * 0.25 * e.volume) / 455;
        g.fillRect(x(i), h - qty, width * 0.74, qty);
      });
      g.globalAlpha = 1;
      g.beginPath();
      g.moveTo(0, y(tape.opening));
      chart.forEach((e, i) => g.lineTo(x(i + 1), y(e.price)));
      g.strokeStyle = '#577483';
      g.lineWidth = 1.4;
      g.stroke();
      g.save();
      g.beginPath();
      g.rect(0, 0, x(m.t), h);
      g.clip();
      g.beginPath();
      g.moveTo(0, y(tape.opening));
      chart.forEach((e, i) => g.lineTo(x(i + 1), y(e.price)));
      g.strokeStyle = '#9aecff';
      g.stroke();
      g.lineTo(w, h);
      g.lineTo(0, h);
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, '#63ceeb45');
      f.addColorStop(1, '#028aff01');
      g.fillStyle = f;
      g.fill();
      g.restore();
      g.strokeStyle = '#d0ffff';
      g.beginPath();
      g.moveTo(x(m.t), 0);
      g.lineTo(x(m.t), h);
      g.stroke();
      g.fillStyle = '#fff';
      g.shadowBlur = 9;
      g.shadowColor = green;
      g.beginPath();
      g.arc(x(m.t), y(m.frame.last), 3.2, 0, Math.PI * 2);
      g.fill();
    });
}
function offset(s) {
  return clamp(mod(s.t, duration) * hz, 0, end);
}
function scrub(s, n) {
  s.t = clamp(n, 0, end) / hz;
  s.ticket = null;
  s.paused = true;
  s.tour = false;
}
function choose(s, i) {
  const ticket = clamp(i, 0, tape.trades.length - 1);
  scrub(s, tape.trades[ticket].step);
  s.ticket = ticket;
  s.selected = 0;
}
function sample(s) {
  const progress = offset(s),
    index = Math.floor(progress),
    frame = tape.frames[history + index];
  const ticket =
    s.paused && s.ticket != null && tape.trades[s.ticket].step === index
      ? s.ticket
      : frame.done - 1;
  return {
    progress,
    t: index / hz,
    frame,
    recent: tape.trades.slice(Math.max(0, frame.done - 84), frame.done),
    ticket,
  };
}
function update(s, m, u) {
  const { frame: f, t, ticket } = m,
    latest = tape.trades[ticket],
    p = f.last - tape.opening;
  const volume = (set) => set.reduce((a, z) => a + z.qty, 0);
  const buy = volume(f.bids),
    sell = volume(f.asks),
    ratio = (100 * buy) / (buy + sell);
  const dir = s.selected < 0 ? -1 : 1,
    slot = Math.abs(s.selected);
  const active = (dir > 0 ? f.bids : f.asks)[slot - 1];
  const bar = u.$('.balance i');
  bar.style.width = ratio + '%';
  u.root.dataset.tick = p >= 0 ? 'plus' : 'minus';
  u.set({
    last: price(f.last),
    delta: (p >= 0 ? '↗ +' : '↘ ') + ((100 * p) / tape.opening).toFixed(3) + '%',
    open: price(tape.opening),
    high: price(f.high),
    low: price(f.low),
    vol: f.volume.toLocaleString('en-US'),
    ratio: ratio.toFixed(1) + '%',
    gap: price(f.asks[0].price - f.bids[0].price),
    buy: buy.toLocaleString('en-US'),
    sell: sell.toLocaleString('en-US'),
    point: clock(t).slice(3),
    viewHelp: labels[s.view],
    label: active
      ? `${dir > 0 ? '买' : '卖'} ${slot}  ·  ${price(active.price)}`
      : !latest
        ? '逐笔撮合  /  等待开盘成交'
        : '逐笔撮合  /  ' + (latest.side > 0 ? '主动买' : '主动卖'),
    message: active
      ? `${active.orders.length} 笔 · ${active.qty} 手`
      : !latest
        ? '暂无成交'
        : `${latest.qty} 手 × ${price(latest.price)}`,
    sequence: active
      ? '队首  ' +
        active.orders
          .slice(0, 5)
          .map((o) => o.qty)
          .join('  ›  ') +
        (active.orders.length > 5 ? '  …' : '') +
        '  手'
      : !latest
        ? stamp(f.step)
        : `#${latest.taker}  →  #${latest.maker} · ${stamp(latest.step)}`,
  });
  u.choices('rate', [0.25, 1, 2].indexOf(s.rate));
  u.choices('rank', s.selected);
  u.range('position', m.frame.step);
  u.$('[data-act="skip:-1"]').disabled = ticket <= 0;
  u.$('[data-act="skip:1"]').disabled = ticket >= tape.trades.length - 1;
  for (const side of [1, -1]) {
    const book = side > 0 ? f.bids : f.asks;
    book.slice(0, 6).forEach(({ price: p, qty, orders }, k) => {
      const key = (k + 1) * side;
      u.set({ ['p' + key]: price(p), ['n' + key]: orders.length, ['q' + key]: qty });
      u.$(`[data-act="rank:${key}"]`).style.setProperty('--vol', Math.min(98, qty / 2.9) + '%');
    });
  }
  for (let i = 0; i < 6; i++) {
    const a = tape.trades[f.done - 1 - i];
    const el = u.$(`[data-act="print:${i}"]`);
    el.disabled = !a;
    if (!a) {
      u.set({ ['when' + i]: '—', ['side' + i]: '—', ['fill' + i]: '—', ['lot' + i]: '—' });
      el.className = 'prints';
      delete el.dataset.fill;
      u.pressed('print:' + i, false);
      continue;
    }
    u.set({
      ['when' + i]: stamp(a.step),
      ['side' + i]: a.side > 0 ? 'B' : 'S',
      ['fill' + i]: price(a.price),
      ['lot' + i]: a.qty,
    });
    el.className = 'prints ' + (a.side > 0 ? 'pos' : 'neg');
    el.dataset.fill = a.index;
    u.pressed('print:' + i, !active && ticket === a.index);
  }
  graph(u, m);
}
bench({
  title: '潮涌',
  name: 'ORDER FLOW',
  logo: badge,
  icon: 'chart',
  start: 68.25,
  initial: { selected: 0, ticket: null },
  leftName: '成交回放',
  rightName: '盘口深度',
  heading: `<div class="instrument">PRM / 01 <small>模拟订单簿</small></div><div class="quote">${out('last')}${out('delta')}</div>${headline}`,
  left: `<div class="narrow-only compact-quote"><div class="quote">${out('last')}${out('delta')}</div>模拟订单簿</div>
 <div class="playback"><div class="summary"><b>分时走势</b><span>价格</span><span>成交量</span></div>${track}</div>
 <div class="chartline">${scopeBox('series', '三分钟模拟价格与每秒成交量，拖动定位')}${rail('position', 0, end, 1, '回放位置')}</div>
 <div class="axis">${seq(7, (i) => `<span>${dt(i * 30)}</span>`).join('')}</div>
 <div class="narrow-only">${headline}</div>`,
  right: `<div class="table-caption">委托深度 <small>DEPTH · 06</small>${command('view:3', '队列', 'layers')}</div>
 <div class="ladder th"><span>档位</span><span>价格</span><span>笔数</span><span>量 / 手</span></div>
 ${quoteList(-1)}
 <div class="spread"><span>价差</span> ${out('gap')}<i></i>${out('last')}</div>
 ${quoteList(1)}
 <div class="balance"><div>买 ${out('buy')}<span>卖 ${out('sell')}</span></div><b><i></i></b></div>
 <div class="table-caption">逐笔成交 <small>TIME &amp; SALES</small>${command('view:4', '展开', 'chart')}</div>
 <div class="prints th"><span>时间</span><span>方向</span><span>价格</span><span>手</span></div>${fillList}`,
  overlay: `<div class="compact-only mobile-depth"><div class="quote">${out('last')}${out('delta')}<small>模拟 · ${out('point')}</small></div>${scopeBox('quotes', '拖动分时走势回看成交')}</div><div class="readout wide-only"><div><b>${out('label')}</b>${out('message')}</div>${out('sequence')}
 ${svg('0 0 224 12', litPath('M0 10H141L150 3H223', 15), 'flowline')}</div>
 <div class="chart-key wide-only"><i></i>委买<i></i>委卖<b></b>${out('viewHelp')}</div>`,
  views: [
    ['深度潮汐', 'wave'],
    ['热力俯瞰', 'grid'],
    ['价差穿行', 'orbit'],
    ['委托队列', 'layers'],
    ['成交轨迹', 'chart'],
  ],
  actions: `<div class="narrow-only hint">${out('label')}  ·  ${out('message')}<small>${out('sequence')}</small></div>`,
  center: (s) => (s.immersive ? [0, 0] : [-0.108, 0.026]),
  sample,
  update,
  time: (s, m) => 34200 + m.t,
  init(u) {
    for (const id of ['series', 'quotes'])
      listenPlot(u, id, (v) => scrub(u.s, Math.round(v * end)));
  },
  input(s, k, v) {
    if (k === 'position') scrub(s, v);
  },
  act(s, k, v, u) {
    if (k === 'rank') {
      s.selected = s.selected === +v ? 0 : +v;
      if (s.selected) {
        s.paused = true;
        s.tour = false;
        if (s.view === 4) u.go(3);
      }
      if (s.compact) s.drawer = '';
    }
    if (k === 'rate') s.rate = [0.25, 1, 2][+v];
    if (k === 'print' || k === 'fill') {
      choose(s, k === 'fill' ? +v : +u.$(`[data-act="print:${v}"]`).dataset.fill);
      if (s.compact) s.drawer = '';
    }
    if (k === 'skip') {
      choose(s, sample(s).ticket + Number(v));
      if (s.compact) s.drawer = '';
    }
  },
  visit(s, from, to) {
    if (to === 4) s.selected = 0;
  },
  create: (ctx) => landscape(ctx, tape),
});

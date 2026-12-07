/* SPDX-License-Identifier: MIT */
import { ROWS, ROW_GAP, panels, flightAt, detectedAt, duration, timestamp } from './mission.js';
import { createThermogram } from './thermal.js';
import { mountScene } from './scene.js';

const $ = (id) => document.getElementById(id);
const screen = $('patrol'),
  viewport = $('viewport'),
  world = $('world'),
  seek = $('seek'),
  toggle = $('toggle');
const life = new AbortController(),
  options = { signal: life.signal };
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let time = 6.55,
  running = !motion.matches,
  rate = 1,
  view = 'follow',
  lastStamp = 0,
  frame = 0;
let lastUi = -1,
  previousCount = -1,
  previousAlerts = -1,
  scene = null;
const legMarks = document.querySelectorAll('.leg-strip i');
let lastLeg = -1;
const drawThermogram = createThermogram($('thermal'));
seek.max = String(Math.ceil(duration * 20) / 20);
$('total').textContent = timestamp(duration);
try {
  scene = mountScene(world, screen.dataset, queueFrame);
} catch (err) {
  if (!/WebGL|context/i.test(String(err))) throw err;
  world.hidden = true;
  viewport.querySelector('.unavailable').hidden = false;
  for (const b of viewport.querySelectorAll('[data-view]')) b.disabled = true;
}
function drawRoute(pose, seen) {
  const canvas = $('route'),
    ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const x = (v) => w / 2 + v * 12,
    z = (v) => 16 - (v / ROW_GAP) * 14;
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#445053';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  for (let i = 0; i <= 150; i++) {
    const pos = flightAt((duration * i) / 150);
    if (i) ctx.lineTo(x(pos.x), z(pos.z));
    else ctx.moveTo(x(pos.x), z(pos.z));
  }
  ctx.stroke();
  ctx.setLineDash([]);
  for (const p of panels) {
    const hit = p.contact <= time;
    ctx.fillStyle = hit ? (p.hot && time >= p.peakContact ? '#eda06b' : '#9fae79') : '#354145';
    ctx.fillRect(x(p.x) - 6, z(p.z) - 4, 12, 8);
  }
  for (let r = 0; r < ROWS; r++) {
    ctx.font = '12px monospace';
    ctx.fillStyle = '#a4aea5';
    ctx.fillText(String.fromCharCode(65 + r), 14, z(-r * ROW_GAP) + 4);
  }
  ctx.beginPath();
  ctx.strokeStyle = '#d8ef70';
  ctx.lineWidth = 2;
  ctx.arc(x(pose.x), z(pose.z), 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = '#e4f693';
  ctx.arc(x(pose.x), z(pose.z), 3, 0, Math.PI * 2);
  ctx.fill();
  canvas.setAttribute(
    'aria-label',
    '阵列航线，第 ' + (pose.row + 1) + ' 行，已检 ' + seen.length + ' 块组件',
  );
}
function display(timeChanged = true) {
  const pose = flightAt(time);
  scene?.draw(time, pose, view, time < duration);
  if (!timeChanged) return;
  if (lastLeg !== pose.row) {
    lastLeg = pose.row;
    $('leg').textContent = String.fromCharCode(65 + pose.row) + ' 排';
    legMarks.forEach((mark, i) => {
      mark.classList.toggle('flown', i < pose.row);
      mark.classList.toggle('current', i === pose.row);
    });
  }
  const seen = detectedAt(time),
    hot = seen.filter((p) => p.hot && time >= p.peakContact),
    count = seen.length;
  const pct = Math.round((count * 100) / panels.length),
    simPct = (time / duration) * 100;
  $('time').textContent = timestamp(time);
  seek.value = time === duration ? seek.max : String(time);
  seek.style.setProperty('--progress', simPct + '%');
  seek.setAttribute('aria-valuetext', timestamp(time));
  $('altitude').textContent = pose.y.toFixed(1);
  $('velocity').textContent = pose.speed.toFixed(1);
  $('distance').textContent = pose.distance.toFixed(0);
  $('charge').textContent = String(Math.round(100 - (13 * time) / duration));
  toggle.setAttribute(
    'aria-label',
    running ? '暂停巡检' : time >= duration ? '重新播放巡检' : '继续巡检',
  );
  toggle.querySelector('use').setAttribute('href', running ? '#pause' : '#play');
  $('state').textContent = time >= duration ? '巡检已完成' : running ? '航线巡检中' : '巡检已暂停';
  if (previousCount !== count || previousAlerts !== hot.length) {
    previousAlerts = hot.length;
    previousCount = count;
    $('percent').textContent = String(pct);
    $('count').textContent = count + ' / ' + panels.length;
    $('fill').style.width = pct + '%';
    $('alerts').textContent = String(hot.length).padStart(2, '0');
    const log = $('log');
    log.replaceChildren();
    if (!hot.length) {
      const text = document.createElement('p');
      text.className = 'empty';
      text.textContent = '当前航段未检出异常';
      log.append(text);
    }
    for (const p of hot.reverse()) {
      const b = document.createElement('button');
      b.className = 'entry';
      b.dataset.index = String(p.index);
      b.title = '回看 ' + p.id + ' 热斑';
      b.innerHTML =
        '<span class="alert-symbol">△</span><span><b>' +
        p.id +
        '</b><small>局部热斑 · ' +
        p.peak.toFixed(1) +
        ' °C</small></span><time>' +
        timestamp(p.peakContact) +
        ' ↗</time>';
      log.append(b);
    }
  }
  const recent = seen.slice(-4);
  const p = recent.findLast((item) => item.hot && time >= item.peakContact) ?? seen.at(-1);
  const peak = drawThermogram(p, time);
  $('thermal-id').textContent = p ? 'PV / ' + p.id : '等待扫描';
  $('temp').textContent = peak === null ? '— °C' : peak.toFixed(1) + ' °C';
  drawRoute(pose, seen);
}
function queueFrame() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(update);
}
function update(now) {
  frame = 0;
  if (!lastStamp) lastStamp = now;
  const delta = (now - lastStamp) / 1000;
  if (delta >= 1 / 32 || !running) {
    lastStamp = now;
    const wasRunning = running;
    if (running) {
      time = Math.min(duration, time + delta * rate);
      if (time === duration) running = false;
    }
    const refresh = now - lastUi >= 100 || (wasRunning && !running);
    display(refresh && wasRunning);
    if (refresh) lastUi = now;
  }
  if (running) queueFrame();
}
function sync() {
  lastStamp = performance.now();
  display();
  if (running) queueFrame();
}
toggle.addEventListener(
  'click',
  () => {
    if (time >= duration) time = 0;
    running = !running;
    sync();
  },
  options,
);
$('reset').addEventListener(
  'click',
  () => {
    time = 0;
    running = !motion.matches;
    sync();
  },
  options,
);
$('rate').addEventListener(
  'click',
  () => {
    rate = rate === 1 ? 2 : rate === 2 ? 4 : 1;
    $('rate').textContent = rate + '×';
    sync();
  },
  options,
);
seek.addEventListener(
  'input',
  () => {
    time = Math.max(0, Math.min(duration, Number(seek.value)));
    if (time >= duration) running = false;
    sync();
  },
  options,
);
$('log').addEventListener(
  'click',
  (e) => {
    const button = e.target.closest('[data-index]');
    if (!button) return;
    time = panels[Number(button.dataset.index)].peakContact + 0.08;
    running = false;
    sync();
    $('state').textContent = '回看异常 · ' + panels[Number(button.dataset.index)].id;
  },
  options,
);
for (const b of document.querySelectorAll('[data-view]'))
  b.addEventListener(
    'click',
    () => {
      view = b.dataset.view;
      for (const other of document.querySelectorAll('[data-view]'))
        other.setAttribute('aria-pressed', String(other === b));
      sync();
    },
    options,
  );
const expand = $('expand');
if (!document.fullscreenEnabled) expand.hidden = true;
expand.addEventListener(
  'click',
  async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await viewport.requestFullscreen();
  },
  options,
);
document.addEventListener(
  'fullscreenchange',
  () => {
    expand.setAttribute('aria-label', document.fullscreenElement ? '退出全屏' : '全屏显示巡检画面');
  },
  options,
);
motion.addEventListener(
  'change',
  () => {
    if (motion.matches) {
      running = false;
      sync();
    }
  },
  options,
);
document.addEventListener(
  'visibilitychange',
  () => {
    lastStamp = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else queueFrame();
  },
  options,
);
display();
queueFrame();
window.VizLabRuntime.onDispose(() => {
  cancelAnimationFrame(frame);
  life.abort();
  scene?.dispose();
});

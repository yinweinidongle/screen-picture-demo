import { createScene } from './scene.js';
import { duration, flightAt, chapters, missionClock, clamp, smooth } from './mission.js';

const byId = (id) => document.getElementById(id);
const root = byId('flight'),
  sky = byId('sky'),
  slider = byId('scrub');
const media = matchMedia('(prefers-reduced-motion: reduce)');
const params = new URLSearchParams(location.search);
const requestedTime = Number(params.get('t'));
let time =
  params.has('t') && Number.isFinite(requestedTime)
    ? clamp(requestedTime, 0, duration)
    : media.matches
      ? 7.42
      : 0;
let paused = media.matches || params.has('t'),
  rate = 1,
  cameraMode = 'track';
let scene = null,
  frame = 0,
  previous = 0,
  lastReadout = -Infinity,
  disposed = false;
const lifetime = new AbortController(),
  signal = lifetime.signal;
function listen(target, event, fn, opts = {}) {
  target.addEventListener(event, fn, { ...opts, signal });
}
function setText(id, value) {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
}
function icon(id, name, message) {
  const control = byId(id);
  control.querySelector('use').setAttribute('href', '#' + name);
  control.title = message;
  control.setAttribute('aria-label', message);
}
const cameraButtons = [...byId('cameras').querySelectorAll('button')];
const markers = chapters.map(([start, title, , preview = start]) => {
  const button = document.createElement('button');
  button.textContent = title;
  button.style.left = (start / duration) * 100 + '%';
  button.title = title + '  ' + missionClock(flightAt(preview).met);
  listen(button, 'click', () => seek(preview));
  byId('chapters').append(button);
  return button;
});
const motors = Array.from({ length: 9 }, (_, index) => {
  const make = (tag, radius, css) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (radius) el.setAttribute('r', radius);
    if (css) el.setAttribute('class', css);
    return el;
  };
  const holder = make('g');
  if (index) holder.setAttribute('transform', 'rotate(' + (index - 1) * 45 + ') translate(0 -37)');
  holder.append(
    make('circle', 15.5, 'outer'),
    make('circle', 13.6, 'well'),
    make('circle', 10, 'throat'),
    make('circle', 8.5, 'motor'),
  );
  byId('motors').append(holder);
  return holder;
});

// The radial scale is fixed for a whole replay. A dim trace gives the
// remaining profile, while brighter pixels show the measured portion.
const profile = Array.from({ length: 217 }, (_, i) => flightAt((duration * i) / 216));
const gauges = ['height', 'speed', 'range'].map((key) => {
  const canvas = byId(key + '-graph'),
    ctx = canvas.getContext('2d');
  const values = profile.map((s) => s[key]),
    max = Math.max(...values);
  const start = Math.PI * 0.745,
    span = Math.PI * 1.51;
  const path = new Path2D();
  values.forEach((value, i) =>
    path.lineTo(24 + (52 * i) / (values.length - 1), 62 - (26 * value) / max),
  );
  const trace = new Path2D(path);
  trace.lineTo(76, 64);
  trace.lineTo(24, 64);
  trace.closePath();
  function arc(radius, stop, stroke, width) {
    ctx.beginPath();
    ctx.arc(50, 50, radius, start, start + stop * span);
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  canvas.width = canvas.height = 224;
  ctx.scale(2.24, 2.24);
  const fill = ctx.createLinearGradient(0, 33, 0, 68);
  fill.addColorStop(0, '#6ddcff88');
  fill.addColorStop(1, '#6ddcff00');
  return (state) => {
    if (!canvas.offsetWidth) return;
    const ratio = clamp(state[key] / max);
    ctx.clearRect(0, 0, 100, 100);
    const progress = 24 + (52 * state.t) / duration;
    arc(39, 1, '#a2d9fa42', 3.25);
    arc(39, ratio, '#7de6ff', 3.25);
    for (let i = 0; i <= 40; i++) {
      const angle = start + (span * i) / 40,
        dx = Math.cos(angle),
        dy = Math.sin(angle);
      const major = i % 5 === 0;
      ctx.beginPath();
      ctx.moveTo(50 + dx * 44, 50 + dy * 44);
      ctx.lineTo(50 + dx * (major ? 50 : 47), 50 + dy * (major ? 50 : 47));
      ctx.lineWidth = major ? 1.75 : 1.13;
      ctx.strokeStyle = i / 40 <= ratio ? '#caf4ff' : major ? '#e1eeffaf' : '#c4e7ff84';
      ctx.stroke();
    }
    ctx.lineWidth = 1.75;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#bde5ff92';
    ctx.stroke(path);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, progress, 100);
    ctx.clip();
    ctx.fillStyle = fill;
    ctx.fill(trace);
    ctx.strokeStyle = '#81e4ff';
    ctx.lineWidth = 2.4;
    ctx.stroke(path);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(progress, 62 - 26 * ratio, 2.36, 0, Math.PI * 2);
    ctx.fillStyle = '#f6fbff';
    ctx.fill();
    const angle = start + span * ratio;
    ctx.beginPath();
    ctx.arc(50 + 39 * Math.cos(angle), 50 + 39 * Math.sin(angle), 3.44, 0, Math.PI * 2);
    ctx.shadowColor = '#ff974b';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#ffb073';
    ctx.fill();
    ctx.shadowBlur = 0;
  };
});
const propellant = root.querySelector('.propellant'),
  fuelBar = propellant.querySelector('.gauge i');
const speedDisplay = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const positionLabel = [
  '肯尼迪航天中心 · LC-39A',
  '大西洋上空',
  '大西洋上空',
  '大西洋上空',
  '大西洋上空',
  '大西洋 · 无人回收船',
  '大西洋 · 无人回收船',
];
let lastPhase = -1;
function display(state) {
  const { t, met, height, speed, range, phase, fuel, engines, fins, legs } = state;
  setText('clock', missionClock(met));
  setText(
    'height',
    height < 1000 ? height.toFixed(height < 100 ? 1 : 0) : (height / 1000).toFixed(2),
  );
  setText('height-unit', height < 1000 ? 'm' : 'km');
  setText('speed', speedDisplay.format(speed * 3.6));
  setText('range', (range / 1000).toFixed(2));
  setText('active', String(engines));
  setText('fuel', fuel.toFixed(1) + '%');
  fuelBar.style.transform = 'scaleX(' + fuel / 100 + ')';
  for (const [id, fraction] of [
    ['fins', fins],
    ['legs', legs],
  ]) {
    setText(id, fraction === 1 ? '已展开' : fraction > 0 ? '展开中' : '收拢');
    byId(id).classList.toggle('open', fraction > 0);
  }
  motors.forEach((motor, i) =>
    motor.classList.toggle(
      'lit',
      engines === 9 || (engines === 3 && (i === 1 || i === 5)) || (i === 0 && engines > 0),
    ),
  );
  if (lastPhase !== phase) {
    lastPhase = phase;
    root.dataset.phase = phase;
    sky.style.setProperty('--still', (phase / (chapters.length - 1)) * 100 + '%');
    setText('phase-id', String(phase + 1).padStart(2, '0'));
    setText('chapter', chapters[phase][1]);
    setText('english', chapters[phase][2]);
    setText('site', positionLabel[phase]);
    markers.forEach((button, i) => {
      button.classList.toggle('done', i < phase);
      if (i === phase) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }
  slider.setAttribute('aria-valuetext', missionClock(met) + ' ' + chapters[phase][1]);
  for (const draw of gauges) draw(state);
  byId('thrust').setAttribute('stroke-dashoffset', String(100 - 100 * state.throttle));
  propellant.classList.toggle('reserve', state.fuel <= 12);
}
function updateControls() {
  root.dataset.paused = String(paused);
  icon(
    'playback',
    paused ? 'play' : 'pause',
    !paused ? '暂停' : time >= duration ? '重新播放' : '播放',
  );
  setText('run-state', time >= duration ? '回收完成' : paused ? '仿真暂停' : '仿真运行中');
}
let sound;
function createAudio() {
  const audio = new AudioContext();
  const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const values = buffer.getChannelData(0);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum = 0.965 * sum + Math.random() - 0.5;
    values[i] = sum * 0.29;
  }
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.type = 'lowpass';
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
  return {
    audio,
    update(s) {
      const intensity = s.throttle * (1 - 0.7 * smooth(8000, 40000, s.height)) + 0.25 * s.heat;
      filter.frequency.setTargetAtTime(130 + intensity * 570, audio.currentTime, 0.12);
      const volume = paused || document.hidden ? 0 : 0.027 + intensity * 0.36;
      gain.gain.setTargetAtTime(volume, audio.currentTime, 0.08);
    },
  };
}
function invalidate() {
  if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(drawFrame);
}
function drawFrame(now) {
  frame = 0;
  if (disposed || document.hidden) return;
  const snap = previous === 0;
  const delta = snap ? 0 : Math.min(paused ? 0.033 : 0.25, (now - previous) / 1000);
  previous = now;
  if (!paused) {
    time = clamp(time + delta * rate, 0, duration);
    if (time >= duration) {
      paused = true;
      updateControls();
    }
  }
  const state = flightAt(time);
  slider.value = String(time);
  slider.parentNode.style.setProperty('--progress', ((time / duration) * 100).toFixed(4) + '%');
  if (paused || snap || now - lastReadout >= 65 || state.phase !== lastPhase) {
    display(state);
    sound?.update(state);
    lastReadout = now;
  }
  const moving = scene?.render(state, cameraMode, delta, snap, media.matches);
  if (!paused || moving) invalidate();
}
function seek(t) {
  time = clamp(t, 0, duration);
  if (time >= duration) paused = true;
  previous = 0;
  updateControls();
  invalidate();
}
function togglePlayback() {
  if (paused && time >= duration) time = 0;
  paused = !paused;
  previous = 0;
  updateControls();
  invalidate();
}
function chooseMode(mode) {
  if (!scene) return;
  if (mode !== 'orbit' || cameraMode === 'orbit') scene.reset();
  cameraMode = mode;
  root.dataset.camera = mode;
  cameraButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.camera === mode)));
  invalidate();
}
function toggleHud() {
  const clean = root.classList.toggle('immersive');
  for (const item of root.querySelectorAll('header,.bottom')) item.inert = clean;
  byId('recover').tabIndex = clean ? 0 : -1;
  if (clean) byId('recover').focus({ preventScroll: true });
  else byId('clean').focus({ preventScroll: true });
}
function fallback() {
  if (root.dataset.renderer === 'fallback') return;
  root.dataset.renderer = 'fallback';
  scene?.dispose();
  scene = null;
  sky.replaceChildren();
  // In web builds the CSS lives one level below the document.
  const stills = new URL(root.dataset.stills, document.baseURI);
  sky.style.setProperty('--frames', 'url("' + stills.href + '")');
  cameraButtons.forEach((b) => (b.disabled = true));
  byId('fallback').hidden = false;
  invalidate();
}
listen(byId('playback'), 'click', togglePlayback);
listen(byId('restart'), 'click', () => {
  paused = false;
  seek(0);
});
listen(slider, 'input', () => seek(Number(slider.value)));
const peek = byId('peek');
function previewAt(x) {
  const rect = slider.getBoundingClientRect();
  const f = clamp((x - rect.left) / rect.width);
  const spot = flightAt(f * duration);
  const height =
    spot.height < 1000 ? Math.round(spot.height) + ' m' : (spot.height / 1000).toFixed(2) + ' km';
  setText('peek-title', chapters[spot.phase][1]);
  setText('peek-clock', missionClock(spot.met));
  setText('peek-data', height + '  ·  ' + speedDisplay.format(spot.speed * 3.6) + ' km/h');
  peek.hidden = false;
  const pad = peek.offsetWidth / 2;
  peek.style.left = clamp(f * rect.width, pad, rect.width - pad) + 'px';
}
listen(slider, 'pointermove', (e) => previewAt(e.clientX));
listen(slider, 'pointerenter', (e) => previewAt(e.clientX));
for (const event of ['pointerleave', 'pointercancel', 'pointerup', 'blur'])
  listen(slider, event, () => {
    peek.hidden = true;
  });
listen(byId('speed-select'), 'change', (event) => {
  rate = Number(event.target.value);
});
for (const b of cameraButtons) listen(b, 'click', () => chooseMode(b.dataset.camera));
const compact = matchMedia('(max-aspect-ratio: 6/5), (max-height: 520px)');
function placeHudControl() {
  root.querySelector(compact.matches ? '.actions' : '.options').append(byId('clean'));
}
placeHudControl();
listen(compact, 'change', placeHudControl);
listen(byId('clean'), 'click', toggleHud);
listen(byId('recover'), 'click', toggleHud);
byId('recover').tabIndex = -1;
listen(byId('audio'), 'click', async () => {
  if (sound) {
    sound.audio.close();
    sound = null;
  } else {
    sound = createAudio();
    await sound.audio.resume();
    invalidate();
  }
  icon('audio', sound ? 'sound' : 'mute', sound ? '关闭音效' : '开启音效');
  byId('audio').setAttribute('aria-pressed', String(Boolean(sound)));
});
if (!document.fullscreenEnabled) byId('full').hidden = true;
listen(byId('full'), 'click', async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await root.requestFullscreen();
});
listen(document, 'fullscreenchange', () => {
  icon(
    'full',
    document.fullscreenElement ? 'normal' : 'wide',
    document.fullscreenElement ? '退出全屏' : '全屏',
  );
});
listen(window, 'keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyH' || (e.key === 'Escape' && root.classList.contains('immersive'))) {
    toggleHud();
    return;
  }
  if (e.target.matches('select,input')) return;
  if (e.code === 'Space' && !e.target.matches('button')) {
    e.preventDefault();
    togglePlayback();
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    seek(time + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 0.5));
  }
});
const pointers = new Map();
let press = null;
function separation() {
  const [a, b] = pointers.values();
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
}
function beginGesture() {
  if (!pointers.size || !scene) {
    press = null;
    return;
  }
  const [first] = pointers.values();
  press = { ...first, ...scene.drag, distance: pointers.size === 2 ? separation() : 0 };
}
listen(sky, 'pointerdown', (e) => {
  if (!scene || e.button !== 0 || pointers.size >= 2) return;
  sky.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  beginGesture();
});
listen(sky, 'pointermove', (e) => {
  const point = pointers.get(e.pointerId);
  if (!press || !point || !scene) return;
  point.x = e.clientX;
  point.y = e.clientY;
  if (press.distance) {
    if (cameraMode !== 'orbit') chooseMode('orbit');
    scene.drag.zoom = clamp((press.zoom * press.distance) / separation(), 0.24, 2.4);
    invalidate();
    return;
  }
  const dx = e.clientX - press.x,
    dy = e.clientY - press.y;
  if (Math.hypot(dx, dy) < 3) return;
  if (cameraMode !== 'orbit') chooseMode('orbit');
  scene.drag.yaw = press.yaw - dx * 0.0074;
  scene.drag.tilt = clamp(press.tilt + dy * 0.005, -1.1, 1.1);
  invalidate();
});
listen(sky, 'lostpointercapture', (e) => {
  pointers.delete(e.pointerId);
  beginGesture();
});
listen(
  sky,
  'wheel',
  (e) => {
    if (!scene || window.parent !== window) return;
    e.preventDefault();
    if (cameraMode !== 'orbit') chooseMode('orbit');
    scene.drag.zoom = clamp(scene.drag.zoom * Math.exp(0.0011 * e.deltaY), 0.24, 2.4);
    invalidate();
  },
  { passive: false },
);
listen(sky, 'dblclick', () => chooseMode('track'));
listen(
  sky,
  'webglcontextlost',
  (e) => {
    e.preventDefault();
    fallback();
  },
  { capture: true },
);
listen(document, 'visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    sound?.update(flightAt(time));
  } else {
    previous = 0;
    invalidate();
  }
});
listen(window, 'resize', () => {
  previous = 0;
  invalidate();
});
listen(media, 'change', () => {
  if (media.matches) {
    paused = true;
    updateControls();
    invalidate();
  }
});
try {
  scene = createScene(sky, root.dataset, params.get('debug'), invalidate);
  root.dataset.renderer = 'webgl';
} catch (error) {
  console.warn('三维场景不可用', error);
  fallback();
}
if (cameraButtons.some((button) => button.dataset.camera === params.get('camera')))
  chooseMode(params.get('camera'));
updateControls();
invalidate();
window.VizLabRuntime.onDispose(() => {
  disposed = true;
  lifetime.abort();
  cancelAnimationFrame(frame);
  scene?.dispose();
  sound?.audio.close();
});

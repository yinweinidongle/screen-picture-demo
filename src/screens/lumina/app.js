import { createScene } from './scene.js';
import { chartInfo, panels, controls, shell, pins, clock } from './dashboard.js';
import { clamp, towers, cameras } from './plan.js';
import { icon } from './icons.js';

const $ = (q) => document.querySelector(q);
const park = $('#park'),
  stage = $('#stage'),
  hud = $('#hud');
const media = matchMedia('(prefers-reduced-motion: reduce)');
const events = new AbortController();
const listen = (el, type, handler, extra = {}) =>
  el.addEventListener(type, handler, { ...extra, signal: events.signal });
const params = new URLSearchParams(location.search);
const initial = Number(params.get('mode'));
const lights = new Map();
const s = {
  mode: [1, 2, 3, 4].includes(initial) ? initial : 0,
  level: 12,
  tower: 0,
  room: 0,
  location: -1,
  feed: 0,
  period: 0,
  day: false,
  water: [false, false, false],
  tour: false,
  hover: -1,
};
function roomLights() {
  const key = s.tower + '/' + s.level;
  if (!lights.has(key)) lights.set(key, [true, true, true, true]);
  s.lighting = lights.get(key);
}
roomLights();
hud.innerHTML = shell();
let scene = null,
  elapsed = 2.5,
  last = 0,
  request = 0,
  disposed = false,
  scale = 1,
  slow = 0,
  fast = 0;
let markers = [],
  drag = false;
const fingers = new Map();
function loop() {
  if (!request && !disposed && scene && !document.hidden) request = requestAnimationFrame(frame);
}
function frame(now) {
  request = 0;
  const interval = last ? (now - last) / 1000 : 0;
  if (interval > 0 && interval < 1 / 64) {
    loop();
    return;
  }
  last = now;
  const dt = clamp(interval, 0, 0.075);
  if (!media.matches || s.tour) elapsed += dt;
  scene.frame(elapsed, dt, media.matches);
  const W = stage.clientWidth,
    H = stage.clientHeight;
  for (let i = 0; i < markers.length; i++) {
    const node = markers[i],
      pt = scene.project(i);
    if (!pt || pt[0] < 0 || pt[0] > 1 || pt[1] < 0 || pt[1] > 0.96) {
      node.hidden = true;
      node.style.display = 'none';
      continue;
    }
    node.hidden = false;
    node.style.display = '';
    let x = pt[0] * W,
      y = pt[1] * H;
    if (s.mode === 0 && y < H * 0.15) y += 0.108 * H;
    if (s.mode === 0 && y < Math.min(H * 0.11 + 46, 148)) y = Math.min(H * 0.11 + 46, 148);
    if (W >= 1120 && W / H > 1.3 && H > 620 && s.mode > 2) {
      x = clamp(x, W * 0.269, W * 0.731);
    }
    const left = Math.round(clamp(x, 51, W - 51)) + 'px',
      top = Math.round(y) + 'px';
    if (node.style.left !== left) node.style.left = left;
    if (node.style.top !== top) node.style.top = top;
  }
  if (interval > 0.036 && interval < 0.25) {
    slow++;
    fast = 0;
  } else if (interval > 0 && interval < 0.021) {
    fast++;
    slow = 0;
  }
  if ((slow > 37 && scale > 0.71) || (fast > 240 && scale < 1)) {
    scale = clamp(Math.round((scale + (slow > 37 ? -0.15 : 0.15)) * 100) / 100, 0.7, 1);
    slow = fast = 0;
    scene.resize(scale, false);
  }
  if (!media.matches || s.tour) loop();
}
function sheet(key) {
  park.dataset.sheet = key;
  for (const b of document.querySelectorAll('.mobile button')) {
    const open = b.dataset.action === key;
    b.innerHTML = icon(open ? 'close' : b.dataset.action === 'left' ? 'chart' : 'grid');
    b.classList.toggle('on', open);
    b.setAttribute('aria-expanded', String(open));
  }
}
function refresh() {
  park.dataset.mode = s.mode;
  park.dataset.day = String(s.day);
  park.dataset.tower = towers[s.tower].id;
  park.dataset.level = s.level;
  const focus = document.activeElement;
  const current = focus?.dataset.action,
    keyboard = focus?.matches(':focus-visible');
  $('#sides').innerHTML = panels(s);
  $('#pins').innerHTML = scene ? pins(s) : '';
  markers = Array.from($('#pins').children);
  controls(s, !!scene);
  if (s.mode === 1) {
    $('[data-action=lower]').disabled = s.level === 1;
    $('[data-action=higher]').disabled = s.level === towers[s.tower].n;
  }
  if (!scene) {
    const width = Math.max(
      stage.clientWidth,
      Math.min((stage.clientHeight * 16) / 9, stage.clientWidth * 1.46),
    );
    stage.style.backgroundImage = 'url("' + park.dataset.views + '")';
    stage.style.backgroundPosition =
      -(s.mode * width + (width - stage.clientWidth) / 2) + 'px center';
    stage.style.backgroundSize = 5 * width + 'px auto';
    if ($('#feed')) {
      $('#feed').style.background = 'url("' + park.dataset.views + '") 50% 50% / 500% auto';
    }
    for (const el of hud.querySelectorAll(
      'button.switch,[data-action^="feed"],[data-action="prev"],[data-action="next"],[data-action^="location"]',
    )) {
      el.disabled = true;
    }
  }
  if (current && !focus.isConnected && keyboard)
    Array.from(hud.querySelectorAll('[data-action="' + current + '"]'))
      .find((el) => el.offsetWidth)
      ?.focus({ preventScroll: true });
  loop();
}
function fallback() {
  park.dataset.renderer = 'static';
  scene?.dispose();
  scene = null;
  cancelAnimationFrame(request);
  stage.replaceChildren();
  refresh();
}
function capture() {
  if (!scene || media.matches) return;
  const frame = document.createElement('canvas');
  frame.className = 'still';
  frame.width = scene.gl.width;
  frame.height = scene.gl.height;
  scene.frame(elapsed, 0, false);
  frame.getContext('2d').drawImage(scene.gl, 0, 0);
  stage.querySelector('.still')?.remove();
  stage.appendChild(frame);
  frame
    .animate(
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: s.mode === 0 ? 'scale(1.11)' : 'scale(1.02)' },
      ],
      { duration: 600, easing: 'ease-in-out' },
    )
    .finished.then(() => frame.remove());
}
function change(action) {
  const [, key, v] = /^([a-z]+)(\d*)$/.exec(action) || [],
    index = Number(v);
  const prev = s.mode,
    wasLevel = s.level,
    wasTower = s.tower,
    prevLoc = s.location,
    prevFeed = s.feed;
  const move = key === 'mode' || key === 'building';
  const cut =
    (move && (prev === 1 || index === 1 || key === 'building' || prev === 2 || index === 2)) ||
    ['higher', 'lower', 'tower', 'level'].includes(key) ||
    (prev === 2 && ['next', 'prev', 'feed'].includes(key));
  if (cut) capture();
  if (move) {
    s.mode = key === 'building' ? 1 : index;
    s.location = -1;
    s.hover = -1;
    s.tour = false;
    sheet('');
  }
  if (key === 'building' || key === 'tower') {
    s.tower = index;
    s.level = Math.min(s.level, towers[index].n);
  }
  if (key === 'level') s.level = index;
  if (key === 'lower' || key === 'higher')
    s.level = clamp(s.level + (key === 'lower' ? -1 : 1), 1, towers[s.tower].n);
  if (key === 'room') s.room = index;
  if (key === 'light') s.lighting[s.room] = !s.lighting[s.room];
  if (key === 'prev' || key === 'next')
    s.feed = (s.feed + cameras.length + (key === 'prev' ? -1 : 1)) % cameras.length;
  if (key === 'feed') s.feed = index;
  if (key === 'period') s.period = index;
  if (key === 'location') s.location = index;
  if (key === 'all') s.location = -1;
  if (key === 'watering') {
    s.location = Math.max(s.location, 0);
    s.water[s.location] = !s.water[s.location];
  }
  if (key === 'left' || key === 'right') {
    sheet(park.dataset.sheet === key ? '' : key);
    loop();
    return;
  }
  if (key === 'hide') {
    park.classList.toggle('clean');
    sheet('');
    return;
  }
  if (key === 'day') {
    s.day = !s.day;
    park.dataset.day = String(s.day);
  }
  if (key === 'orbit') s.tour = !s.tour;
  if (key === 'full') {
    if (!park.requestFullscreen) {
      change('hide');
      return;
    }
    (document.fullscreenElement ? document.exitFullscreen() : park.requestFullscreen?.())?.catch(
      () => park.classList.toggle('clean'),
    );
    return;
  }
  if (key === 'in' || key === 'out') {
    scene?.gesture(0, 0, key === 'in' ? 0.86 : 1 / 0.86);
    loop();
    return;
  }
  if (key === 'reset') {
    s.tour = false;
    s.hover = -1;
  }
  if (s.mode !== prev || s.tower !== wasTower || s.level !== wasLevel) {
    s.room = 0;
    roomLights();
    scene?.floor();
  }
  if (prevLoc !== s.location || (s.mode === 2 && prevFeed !== s.feed)) s.tour = false;
  if (
    move ||
    key === 'reset' ||
    wasTower !== s.tower ||
    prevLoc !== s.location ||
    (s.mode === 2 && prevFeed !== s.feed)
  ) {
    scene?.setView(media.matches || cut, !media.matches && cut);
  }
  if (['feed', 'location', 'all', 'room', 'watering'].includes(key)) sheet('');
  if (action === 'orbit' || action === 'day' || action === 'reset') {
    controls(s, !!scene);
    loop();
    return;
  }
  refresh();
}
listen(hud, 'click', (event) => {
  const action = event.target.closest('button')?.dataset.action;
  if (action) change(action);
});
listen(document, 'fullscreenchange', () => {
  $('[data-action=full]').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand');
});
listen(hud, 'pointermove', (e) => {
  const plot = e.target.closest('.plot');
  if (!plot) return;
  const rect = plot.getBoundingClientRect(),
    g = plot.parentElement;
  const count = Number(g.dataset.length),
    x = clamp((e.clientX - rect.left) / rect.width);
  const n = Math.round(x * (count - 1)),
    cursor = plot.querySelector('.cursor'),
    out = cursor.firstChild;
  const [label, a, b] = chartInfo(+g.dataset.chart, n);
  cursor.style.cssText = 'display:block;left:' + (100 * n) / (count - 1) + '%';
  out.style.transform = 'translateX(' + (x > 0.5 ? '-105%' : '5%') + ')';
  out.innerHTML = label + '<br><em>' + a + '</em>　<span style="color:#76baff">' + b + '</span>';
});
listen(hud, 'pointerout', (e) => {
  const p = e.target.closest('.plot');
  if (p && !p.contains(e.relatedTarget)) p.querySelector('.cursor').style.display = 'none';
  if (e.target.closest('.pin') && s.hover !== -1) {
    s.hover = -1;
    loop();
  }
});
listen(hud, 'pointerover', (e) => {
  const node = e.target.closest('.pin');
  if (node && s.mode === 0) {
    s.hover = markers.indexOf(node);
    loop();
  }
});
const span = () => {
  const [a, b] = fingers.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
};
const hit = (e) => scene?.pick(e.clientX / stage.clientWidth, e.clientY / stage.clientHeight) ?? -1;
listen(stage, 'pointerdown', (e) => {
  if (park.dataset.sheet) change(park.dataset.sheet);
  if (!scene || e.button !== 0) return;
  stage.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = fingers.size > 1;
});
listen(stage, 'pointermove', (e) => {
  if (!scene) return;
  const item = fingers.get(e.pointerId);
  if (!item) {
    if (e.pointerType === 'touch') return;
    const index = hit(e);
    stage.classList.toggle('target', index >= 0);
    if (index !== s.hover) {
      s.hover = index;
      loop();
    }
    return;
  }
  const dx = e.clientX - item.x,
    dy = e.clientY - item.y;
  if (!drag && Math.abs(dx) + Math.abs(dy) < 4) return;
  const distance = fingers.size === 2 ? span() : 0;
  item.x = e.clientX;
  item.y = e.clientY;
  if (!drag || s.tour) {
    s.tour = false;
    controls(s, true);
  }
  drag = true;
  stage.classList.add('drag');
  s.hover = -1;
  if (distance) scene.gesture(0, 0, distance / Math.max(1, span()));
  else scene.gesture(dx, dy);
  loop();
});
function release(e) {
  if (!fingers.has(e.pointerId)) return;
  fingers.delete(e.pointerId);
  if (!drag && e.type === 'pointerup') {
    const index = hit(e);
    if (index >= 0) change((s.mode === 1 ? 'room' : 'building') + index);
  }
  if (!fingers.size) {
    drag = false;
    stage.classList.remove('drag');
  }
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  listen(stage, event, release);
listen(stage, 'pointerleave', () => {
  s.hover = -1;
  loop();
});
listen(
  stage,
  'wheel',
  (e) => {
    if (!scene) return;
    e.preventDefault();
    scene.gesture(0, 0, Math.exp(clamp(e.deltaY, -150, 150) * 0.0014));
    loop();
  },
  { passive: false },
);
listen(window, 'resize', () => {
  if (scene) scene.resize(scale);
  else refresh();
  loop();
});
listen(document, 'keydown', (e) => {
  if (e.key === 'Escape') {
    if (park.classList.contains('clean')) change('hide');
    else if (park.dataset.sheet) change(park.dataset.sheet);
    else change('mode0');
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['1', '2', '3', '4', '5'].includes(e.key)) change('mode' + (Number(e.key) - 1));
  if (e.key === 'Home') change('reset');
  if (s.mode === 1 && e.key === 'PageUp') change('higher');
  if (s.mode === 1 && e.key === 'PageDown') change('lower');
});
listen(media, 'change', () => {
  s.tour = false;
  controls(s, !!scene);
  loop();
});
listen(document, 'visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(request);
    request = 0;
  } else {
    last = 0;
    clock();
    loop();
  }
});
try {
  scene = createScene(park, stage, s, loop);
  if (scene) {
    park.dataset.renderer = 'webgl';
    listen(scene.gl, 'webglcontextlost', fallback);
    refresh();
  } else fallback();
} catch (e) {
  console.warn('三维场景不可用', e);
  fallback();
}
clock();
const timer = setInterval(() => {
  if (!document.hidden) clock();
}, 1000);
window.VizLabRuntime.onDispose(() => {
  disposed = true;
  events.abort();
  clearInterval(timer);
  cancelAnimationFrame(request);
  scene?.dispose();
});

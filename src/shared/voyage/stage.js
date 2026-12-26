/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { Fabric } from './fabric.js';
import { lens } from './lens.js';
import { button, icon } from './widgets.js';
import { mod, clamp, blendPose, ease, clock } from './math.js';
const $ = (selector) => document.querySelector(selector);
function shell(c) {
  const leftName = c.leftName || '运行数据',
    rightName = c.rightName || '监测详情';
  const close = button('drawer:X', 'cross', '收起图表', '收起', 'dismiss');
  return `<div class="world" tabindex="0" role="region" aria-label="三维视图，拖动旋转，滚轮缩放，双击复位"></div><div class="veil"></div>
 <header>
 <div class="identity"><a class="emblem" href="home.html?filter=voyage" aria-label="返回全景巡航展厅" title="返回展厅">${c.logo || icon(c.icon, 36)}</a><div><h1>${c.title}</h1><span>${c.name}</span></div></div>
 <div class="heading">${c.heading || ''}</div>
 <div class="tools">
 <div class="stamp"><i></i><span>演示</span><time></time></div>
 ${c.tools || ''}${button('play', 'pause', '暂停模拟')}${button('hide', 'hide', '沉浸模式')}${button('full', 'expand', '进入全屏')}
 </div></header>
 <div class="markers"></div>${c.overlay ? '<div class="scenic">' + c.overlay + '</div>' : ''}
 <div class="desk">
   <aside class="left" id="panel-L" aria-label="${leftName}">${c.left || ''}${close}</aside>
   <aside class="right" id="panel-R" aria-label="${rightName}">${c.right || ''}${close}</aside>
 </div>
 <div class="float-tools">${button('drawer:L', c.icon, leftName, leftName)}<span class="fallback-tag" title="此设备未启用 WebGL 2，可切换静态机位">静态预览</span>${button('drawer:R', 'tools', rightName, rightName)}</div>
 <button class="scrim" data-act="drawer:X" aria-hidden="true" tabindex="-1"></button>
 <div class="focus-note">${c.ground || ''}</div>
 <div class="transport">
  <div class="subdock">${c.actions || ''}</div>
  <nav aria-label="观察视角">${c.views.map(([name, art], i) => button('view:' + i, art, name, name, 'view')).join('')}<i></i>${button('tour', 'tour', '自动巡航', '巡航', 'tour')}</nav>
  <div class="subline">${c.footer || ''}</div>
 </div>
 <div class="view-tools">${button('reset', 'reset', '视角复位')}${button('in', 'plus', '放大')}${button('out', 'minus', '缩小')}</div>
 <div class="loading" role="status"><span></span>载入场景</div>
 <div class="exit">${button('hide', 'shrink', '退出沉浸模式', '显示面板')}</div>`;
}
function freeWorld(scene, assets) {
  const disposed = new Set();
  function dispose(o) {
    if (o && !disposed.has(o)) {
      o.dispose?.();
      disposed.add(o);
    }
  }
  scene.traverse((o) => {
    if (o.isInstancedMesh || o.isLight) dispose(o);
    dispose(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || disposed.has(m)) continue;
      for (const v of Object.values(m)) if (v?.isTexture) dispose(v);
      for (const v of Object.values(m.uniforms || {})) if (v.value?.isTexture) dispose(v.value);
      dispose(m);
    }
  });
  [...assets, scene.environment, scene.background].forEach(dispose);
}
function cameraState(eye, pose, clip) {
  const [x, y, z, yaw, pitch, d, fov] = pose,
    span = d * Math.cos(pitch);
  eye.position.set(x + Math.sin(yaw) * span, y + d * Math.sin(pitch), z + Math.cos(yaw) * span);
  eye.fov = fov;
  eye.near = clip?.[0] ?? clamp(d * 0.0016, 0.001, 0.45);
  eye.far = clip?.[1] ?? Math.max(2000, d * 16);
  eye.lookAt(x, y, z);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
}
export function boot(c) {
  const root = $('main'),
    params = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 1020px), (max-height: 600px), (max-aspect-ratio: 13/10)');
  const embedded = window !== window.parent;
  const requestedTime = Number(params.get('t') ?? c.start ?? 0);
  const state = {
    t: Number.isFinite(requestedTime) ? Math.max(0, requestedTime) : 0,
    paused: reduced.matches || params.get('hold') === '1',
    view: clamp(Math.trunc(Number(params.get('view')) || 0), 0, c.views.length - 1),
    rate: 1,
    tour: false,
    immersive: false,
    drawer: '',
    ...c.initial,
  };
  const s = state;
  root.innerHTML = shell(c);
  const world = $('.world'),
    marks = $('.markers');
  const controller = new AbortController(),
    signal = controller.signal;
  const listen = (el, name, fn, options = {}) =>
    el.addEventListener(name, fn, { ...options, signal });
  const outlets = new Map(),
    values = new Map(),
    actions = new Map(),
    optionsByGroup = new Map();
  for (const el of root.querySelectorAll('[data-out]')) {
    const key = el.dataset.out;
    if (!outlets.has(key)) outlets.set(key, []);
    outlets.get(key).push(el);
  }
  for (const el of root.querySelectorAll('[data-act]')) {
    if (!actions.has(el.dataset.act)) actions.set(el.dataset.act, []);
    actions.get(el.dataset.act).push(el);
    const [group, id] = el.dataset.act.split(':');
    if (id !== undefined) {
      if (!optionsByGroup.has(group)) optionsByGroup.set(group, new Set());
      optionsByGroup.get(group).add(el.dataset.act);
    }
  }
  const ui = {
    root,
    $,
    s,
    text(key, v) {
      const value = String(v);
      if (values.get(key) === value) return;
      values.set(key, value);
      outlets.get(key)?.forEach((e) => (e.textContent = value));
    },
    set(items) {
      for (const [k, v] of Object.entries(items)) ui.text(k, v);
    },
    pressed(key, on) {
      actions.get(key)?.forEach((el) => {
        const p = String(!!on);
        if (el.getAttribute('aria-pressed') !== p) el.setAttribute('aria-pressed', p);
      });
    },
    choices(key, n) {
      for (const action of optionsByGroup.get(key) ?? [])
        ui.pressed(action, action === key + ':' + n);
    },
    button(key, name, art, label) {
      for (const el of actions.get(key) ?? []) {
        if (el.title !== name) {
          el.title = name;
          el.setAttribute('aria-label', name);
        }
        if (art && el.dataset.art !== art) {
          el.querySelector('.symbol')?.remove();
          el.insertAdjacentHTML('afterbegin', icon(art));
          el.dataset.art = art;
        }
        const caption = label && el.querySelector('span');
        if (caption && caption.textContent !== label) caption.textContent = label;
      }
    },
    range(id, value) {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = value;
      el.style.setProperty('--amount', (100 * (+el.value - el.min)) / (el.max - el.min) + '%');
    },
    arc(key, v) {
      const arc = root.querySelector('[data-arc="' + key + '"]');
      if (arc) arc.setAttribute('stroke-dasharray', clamp(v) * 82 + ' 100');
    },
    go,
    act,
    refresh,
    listen,
  };
  let frame = 0,
    last = 0,
    dirty = true,
    clockDirty = true,
    travelling = false,
    destroyed = false;
  let tourAge = 0,
    prevPanel = -1,
    real = 0,
    dissolve = false,
    stage,
    display,
    lensFx,
    ctx,
    animStart = 0,
    prior,
    current,
    first = true;
  const assets = [],
    cam = new T.PerspectiveCamera(),
    scene = new T.Scene();
  const canvas = document.createElement('canvas');
  const pixels = { value: 720 };
  const input = new T.Vector3(),
    offset = input.clone(),
    pointers = new Map();
  let hand = null,
    capture = null,
    pinch = 0,
    click = true;
  function invalidate() {
    dirty = true;
    if (!document.hidden && !frame && !destroyed) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    clockDirty = true;
    invalidate();
  }
  function restart() {
    stage?.reset?.(s);
    dissolve = false;
    if (stage && current) {
      prior = current.slice();
      animStart = real;
      travelling = !reduced.matches;
    }
    input.set(0, 0, 0);
    offset.set(0, 0, 0);
    s.tour = false;
    refresh();
  }
  function go(i, { auto = false, fade = false } = {}) {
    const next = clamp(i, 0, c.views.length - 1);
    const from = s.view;
    restart();
    // A moving subject and a fixed camera can share a view number but be on
    // opposite sides of the scene. Let the caller request an optical cut.
    if (travelling && (fade || (from !== next && stage.dissolve?.(from, next, s))))
      dissolve = lensFx.hold();
    s.view = next;
    s.tour = auto;
    tourAge = 0;
    s.drawer = '';
    c.visit?.(s, from, next);
    stage?.visit?.(s, from, next);
  }
  function act(cmd) {
    const [key, value] = cmd.split(':');
    switch (key) {
      case 'view':
        go(+value);
        break;
      case 'play':
        s.paused = !s.paused;
        break;
      case 'tour':
        s.tour = !s.tour;
        tourAge = 0;
        s.drawer = '';
        if (s.tour) {
          s.paused = false;
          input.set(0, 0, 0);
        }
        break;
      case 'reset':
        restart();
        break;
      case 'in':
      case 'out':
        input.z = clamp(input.z + (key === 'in' ? -0.17 : 0.17), -1.2, 0.84);
        s.tour = false;
        break;
      case 'drawer':
        s.drawer = value === 'X' || s.drawer === value ? '' : value;
        break;
      case 'hide':
        s.immersive = !s.immersive;
        s.drawer = '';
        break;
      case 'full':
        (document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
        )?.catch(() => {});
        break;
      default:
        c.act?.(s, key, value, ui);
        break;
    }
    refresh();
  }
  if (!document.fullscreenEnabled || embedded) actions.get('full')[0].hidden = true;
  listen(document, 'fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    ui.button('full', on ? '退出全屏' : '进入全屏', on ? 'shrink' : 'expand');
  });
  listen(root, 'click', (event) => {
    const command = event.target.closest('[data-act]')?.dataset.act;
    if (command) act(command);
  });
  listen(root, 'input', (event) => {
    if (event.target.matches('input,select')) {
      c.input?.(s, event.target.id, +event.target.value, ui);
      refresh();
    }
  });
  listen(window, 'keydown', (e) => {
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      (e.target?.matches?.('input,select,textarea') && e.key !== 'Escape')
    )
      return;
    if (e.key === 'Escape') {
      if (s.drawer) s.drawer = '';
      else if (s.immersive) s.immersive = false;
      else go(0);
    } else if (/^[1-9]$/.test(e.key) && +e.key <= c.views.length) go(+e.key - 1);
    else if (e.code === 'Space' && !e.target.closest?.('a,button')) act('play');
    else if (e.code === 'KeyH') act('hide');
    else if (e.key === 'Home') go(0);
    else if (e.code === 'KeyR') restart();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      go(mod(s.view + (e.key === 'ArrowRight' ? 1 : -1), c.views.length));
    else if (e.key === '+' || e.key === '-') act(e.key === '+' ? 'in' : 'out');
    else return;
    e.preventDefault();
    refresh();
  });
  function span() {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  function rayAt(e) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - box.x)) / box.width - 1,
        y: 1 - (2 * (e.clientY - box.y)) / box.height,
      },
      cam,
    );
    return ray;
  }
  listen(world, 'pointerdown', (e) => {
    if (e.button !== 0 || !stage) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    world.setPointerCapture(e.pointerId);
    hand = { x: e.clientX, y: e.clientY };
    click = pointers.size === 1;
    pinch = span();
    if (capture) {
      capture.end?.();
      capture = null;
    }
    if (click && stage.drag) {
      capture = stage.drag(rayAt(e), s, e);
      if (capture) {
        s.tour = false;
        click = false;
        refresh();
      }
    }
  });
  listen(world, 'pointermove', (e) => {
    if (!hand || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (capture) {
      capture.move(rayAt(e), e);
      refresh();
      return;
    }
    const dx = e.clientX - hand.x,
      dy = e.clientY - hand.y;
    if (click && Math.abs(dx) + Math.abs(dy) < 4) return;
    click = false;
    s.tour = false;
    if (pointers.size > 1) {
      const dist = span();
      if (pinch > 0 && dist > 0) input.z = clamp(input.z + Math.log(pinch / dist), -1.2, 0.84);
      pinch = dist;
    } else {
      input.x -= dx * 0.005;
      input.y = clamp(input.y + dy * 0.004, -1.5, 1.48);
    }
    hand = { x: e.clientX, y: e.clientY };
    refresh();
  });
  const ray = new T.Raycaster();
  function release(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (capture) {
      capture.end?.();
      capture = null;
      refresh();
    }
    if (click && hand && stage?.pick && e.type === 'pointerup') {
      const cmd = stage.pick(rayAt(e), s);
      if (cmd) act(cmd);
    }
    hand = pointers.size ? [...pointers.values()][0] : null;
    click = false;
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(world, name, release);
  listen(
    world,
    'wheel',
    (e) => {
      if (!stage || embedded) return;
      e.preventDefault();
      s.tour = false;
      input.z = clamp(
        input.z + clamp(e.deltaY * (e.deltaMode ? 0.04 : 0.0016), -0.2, 0.2),
        -1.2,
        0.84,
      );
      refresh();
    },
    { passive: false },
  );
  listen(world, 'dblclick', restart);
  listen(document, 'visibilitychange', () => {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else refresh();
  });
  listen(reduced, 'change', () => {
    if (reduced.matches) {
      s.paused = true;
      s.tour = false;
    }
    refresh();
  });
  const markers = new Map(),
    pt = new T.Vector3(),
    placed = [];
  let reserved;
  function labels(items) {
    placed.length = 0;
    // World pins sit above their anchor. Cache the controls' bounds so that
    // rotating the camera does not force DOM measurements on every frame.
    if (s.compact && items.length && c.reservedForControls && !reserved) {
      reserved = Array.from(root.querySelectorAll(c.reservedForControls), (el) =>
        el.getBoundingClientRect(),
      ).filter((r) => r.width && r.height);
    }
    for (const [k, el] of markers) if (!items.some((item) => item.id === k)) el.hidden = true;
    const width = world.clientWidth,
      height = world.clientHeight;
    for (const { id, at, name, cmd, tone = '', sub = '', offset = 0 } of items) {
      let el = markers.get(id);
      if (!el) {
        el = document.createElement('button');
        el.className = 'pin';
        el.innerHTML = '<i></i><span></span><small></small>';
        markers.set(id, el);
        marks.appendChild(el);
      }
      pt.fromArray(at).project(cam);
      const x = (pt.x * 0.5 + 0.5) * width,
        y = (0.5 - pt.y * 0.5) * height + offset;
      const edge = width * (narrow.matches ? 0.12 : 0.235);
      if (
        pt.z < -1 ||
        pt.z > 1 ||
        x < edge ||
        x > width - edge ||
        y < height * 0.128 ||
        y > height * 0.77 ||
        reserved?.some(
          (r) => x + 78 > r.left && x - 78 < r.right && y - 14 > r.top && y - 61 < r.bottom,
        ) ||
        placed.some(([a, b]) => Math.abs(x - a) < 126 && Math.abs(y - b) < 44)
      ) {
        el.hidden = true;
        continue;
      }
      placed.push([x, y]);
      el.hidden = false;
      if (el.dataset.act !== cmd) el.dataset.act = cmd;
      if (el.dataset.tone !== tone) el.dataset.tone = tone;
      if (el.children[1].textContent !== name) el.children[1].textContent = name;
      if (el.children[2].textContent !== sub) el.children[2].textContent = sub;
      el.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`;
    }
  }
  let quality = 1,
    slow = 0,
    fast = 0,
    cheap = false;
  function fitBuffer(w, h) {
    const budget = embedded
      ? 780000
      : cheap
        ? 660000
        : matchMedia('(pointer: coarse)').matches
          ? 1450000
          : 2850000;
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (w * h))) * quality;
    display.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    pixels.value = canvas.height;
    lensFx.resize();
    stage?.resize?.(canvas.width, canvas.height);
  }
  // Setting the drawing-buffer size clears it. Resize before rendering the
  // next frame, or adaptive resolution could present a single black frame.
  function adjustQuality(delta) {
    if (first || s.paused || hand || delta <= 0 || delta >= 0.35) return;
    slow = delta > (embedded ? 0.07 : 0.043) ? slow + 1 : Math.max(0, slow - 1);
    fast = delta < (embedded ? 0.052 : 0.022) ? fast + 1 : 0;
    const next =
      slow > 26
        ? Math.max(0.68, quality - 0.12)
        : fast > 240
          ? Math.min(1, quality + 0.08)
          : quality;
    if (next !== quality) {
      quality = next;
      slow = fast = 0;
      fitBuffer(world.clientWidth, world.clientHeight);
    }
  }
  function size() {
    const w = world.clientWidth || innerWidth,
      h = world.clientHeight || innerHeight;
    cam.aspect = w / h;
    if (!stage && c.views.length) stillSize(w, h);
    if (display) {
      fitBuffer(w, h);
    }
    reserved = null;
    s.compact = narrow.matches;
    if (c.layout) root.dataset.compact = String(s.compact);
    if (!s.compact) s.drawer = '';
    if (stage) stage.resizeUI?.(ui);
    refresh();
  }
  let activeDrawer;
  const background = root.querySelectorAll(
    '.world,header,.markers,.float-tools,.focus-note,.transport,.view-tools,.scenic',
  );
  function updateDrawer() {
    if (s.drawer === activeDrawer) return;
    const before = activeDrawer;
    activeDrawer = s.drawer;
    for (const node of background) node.inert = !!activeDrawer;
    for (const side of ['L', 'R']) {
      const trigger = actions.get('drawer:' + side)[0];
      trigger.setAttribute('aria-controls', 'panel-' + side);
      trigger.setAttribute('aria-expanded', String(side === activeDrawer));
      const panel = $('#panel-' + side);
      if (side === activeDrawer) {
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.scrollTop = 0;
        panel.querySelector('.dismiss').focus({ preventScroll: true });
      } else {
        panel.removeAttribute('role');
        panel.removeAttribute('aria-modal');
      }
    }
    if (before && !activeDrawer && !s.immersive && s.compact)
      actions.get('drawer:' + before)[0].focus({ preventScroll: true });
  }
  function dashboard(m) {
    if (root.dataset.view !== String(s.view) || root.dataset.hide !== String(s.immersive))
      reserved = null;
    const attributes = {
      view: s.view,
      paused: s.paused,
      tour: s.tour,
      hide: s.immersive,
      drawer: s.drawer,
      playing: !s.paused,
    };
    for (const [key, v] of Object.entries(attributes))
      if (root.dataset[key] !== String(v)) root.dataset[key] = v;
    updateDrawer();
    ui.choices('view', s.view);
    ui.pressed('tour', s.tour);
    ui.button('play', s.paused ? '继续模拟' : '暂停模拟', s.paused ? 'play' : 'pause');
    const clockText = clock(c.time?.(s, m) ?? s.t + (c.epoch ?? 33000));
    if ($('time').textContent !== clockText) $('time').textContent = clockText;
    c.update(s, m, ui);
    if (!stage && viewIndex !== s.view) stillSize(world.clientWidth, world.clientHeight);
  }
  function draw(now) {
    frame = 0;
    if (destroyed || document.hidden) return;
    const delta = last ? Math.max(0, (now - last) / 1000) : 0;
    if (!dirty && delta > 0 && delta < (!stage ? 0.1 : embedded ? 1 / 24 : 1 / 75) - 0.001) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(delta, 0.12);
    last = now;
    real += dt;
    if (!s.paused) {
      s.t += dt * s.rate;
      if (s.tour && (tourAge += dt) > (c.tourTime ?? 7.5))
        go((s.view + 1) % c.views.length, { auto: true });
    }
    const m = c.sample(s);
    c.animate?.(s, m, ui, dt);
    if (clockDirty || real - prevPanel > 0.12 || first) {
      clockDirty = false;
      prevPanel = real;
      dashboard(m);
    }
    dirty = false;
    if (stage) {
      adjustQuality(delta);
      offset.lerp(input, reduced.matches ? 1 : 1 - Math.exp(-dt * 14));
      if (offset.distanceToSquared(input) < 0.0000001) offset.copy(input);
      let pose = stage.camera(s, m, cam.aspect).slice();
      pose[3] += offset.x;
      pose[4] = clamp(pose[4] + offset.y, ...(stage.limits?.(s, m) ?? [-1.48, 1.525]));
      pose[5] *= Math.exp(offset.z);
      const fit =
        stage.fit?.(s, m, cam.aspect) ??
        (s.compact
          ? Math.max(1, Math.min(1.76, (cam.aspect < 0.85 ? 0.91 : 1.16) / cam.aspect))
          : Math.max(0.98, 1.635 / cam.aspect));
      pose[5] *= fit;
      if (s.compact && cam.aspect < 1) pose[6] = Math.min(84, pose[6] * 1.21);
      let weight = 0;
      if (travelling && prior) {
        const k = clamp((real - animStart) / (dissolve ? 1.04 : (stage.transition ?? 1.56)));
        if (dissolve) {
          // Ride a short optical zoom on the incoming live view. This avoids
          // sending a physical camera through a roof, terrain or a machine.
          pose[6] *= 1 + 0.082 * (1 - ease(k));
          weight = 1 - ease(clamp(k / 0.63));
        } else {
          pose = stage.blend?.(prior, pose, ease(k), s, m) ?? blendPose(prior, pose, ease(k));
        }
        if (k >= 1) travelling = false;
      }
      stage.constrain?.(pose, s, m);
      current = pose;
      cameraState(cam, pose, stage.clip?.(s, m, pose));
      // Shift the principal point for an off-centre observatory or instrument
      // console. Picking and world-space labels use the same projection.
      if (c.layout) {
        const [x, y] = c.layout(s, cam.aspect, world.clientWidth, world.clientHeight);
        cam.projectionMatrix.elements[8] -= 2 * x;
        cam.projectionMatrix.elements[9] -= 2 * y;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      display.info.reset();
      const moving = stage.frame(s, m, dt, pose);
      lensFx.render(scene, cam, weight);
      if (!s.immersive) labels(weight > 0.35 ? [] : (stage.labels?.(s, m) ?? []));
      if (moving) dirty = true;
      if (first || s.paused || now - (ctx.logAt ?? 0) > 800) {
        const { calls, triangles } = display.info.render;
        root.dataset.draws = calls;
        root.dataset.triangles = triangles;
        ctx.logAt = now;
      }
    }
    if (first) {
      first = false;
      root.dataset.renderer = stage ? 'webgl' : 'static';
      root.setAttribute('aria-busy', 'false');
      if (stage && embedded) window.frameElement?.dispatchEvent(new Event('vizlab:ready'));
    }
    // A camera change or a scene callback may already have requested this frame.
    if (
      !s.paused ||
      travelling ||
      dirty ||
      (stage && offset.distanceToSquared(input) > 0.0000001)
    ) {
      if (!frame) frame = requestAnimationFrame(draw);
    } else last = 0;
  }
  function stop3d() {
    if (!display) return;
    stage?.dispose?.();
    freeWorld(scene, assets);
    lensFx?.dispose();
    display.dispose();
    display = null;
    stage = null;
  }
  let viewIndex = -1;
  function stillSize(w, h) {
    viewIndex = s.view;
    // Each row holds an independent 16:9 and 3:5 capture of the same view.
    // The closer aspect keeps the subject inside the frame across orientations.
    const portrait = w / h < 1.03;
    const ratio = portrait ? 324 / 540 : 960 / 540;
    const row = Math.ceil(Math.max(h, w / ratio));
    const x = (w - row * ratio) * 0.5 - (portrait ? (row * 960) / 540 : 0);
    world.style.backgroundSize = (row * 1284) / 540 + 'px ' + row * c.views.length + 'px';
    world.style.backgroundPosition = x + 'px ' + ((h - row) * 0.5 - s.view * row) + 'px';
  }
  function fallback() {
    stop3d();
    world.replaceChildren();
    $('.stamp span').textContent = '静态预览';
    $('.stamp').title = '此设备未启用 WebGL 2，可切换静态机位';
    world.setAttribute('aria-label', '静态机位预览，WebGL 2 不可用');
    world.style.backgroundImage = `url("${root.dataset.stills}")`;
    stillSize(world.clientWidth, world.clientHeight);
    marks.replaceChildren();
    root.dataset.renderer = 'static';
    offset.copy(input);
    travelling = false;
    for (const key of ['reset', 'in', 'out'])
      for (const btn of actions.get(key) ?? []) btn.disabled = true;
    refresh();
  }
  VizLabRuntime.onDispose(() => {
    destroyed = true;
    cancelAnimationFrame(frame);
    controller.abort();
    c.dispose?.();
    stop3d();
  });
  listen(window, 'resize', size);
  // WebKit can report the previous media query during resize. Reconcile the
  // camera fit and drawer state once the breakpoint change is delivered.
  listen(narrow, 'change', () => {
    if (s.compact !== narrow.matches) size();
  });
  listen(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    fallback();
  });
  const firstView = s.view;
  s.view = 0;
  c.init?.(ui);
  if (firstView) go(firstView);
  root.setAttribute('aria-busy', 'true');
  async function start() {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (gl) {
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      cheap = !!(
        debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
      );
      display = new T.WebGLRenderer({ canvas, context: gl, alpha: false, antialias: false });
      display.info.autoReset = false;
      display.shadowMap.type = T.PCFShadowMap;
      lensFx = lens(display, cheap || embedded || matchMedia('(pointer:coarse)').matches);
      const loader = new T.TextureLoader();
      function texture(key, linear = false) {
        const tex = loader.load(
          root.dataset[key],
          () => {
            invalidate();
          },
          undefined,
          () => {
            root.dataset.failed = key;
            invalidate();
          },
        );
        if (!linear) tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 4;
        assets.push(tex);
        return tex;
      }
      ctx = {
        scene,
        cam,
        pixels,
        display,
        assets,
        texture,
        cheap,
        embedded,
        root,
        settings: lensFx.settings,
        fabric: new Fabric(),
        ui,
        refresh,
        invalidate,
      };
      stage = c.create(ctx, s);
      world.appendChild(canvas);
    } else fallback();
    size();
    refresh();
  }
  start().catch((error) => {
    console.error(error);
    fallback();
  });
}

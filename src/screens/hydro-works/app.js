import './prototype.js';
import { createLoadReadout } from './load-readout.js';
import { cases, createHydrology } from './hydrology.js';

const byId = (id) => document.getElementById(id);
const root = byId('hydro'),
  host = byId('workshop');
const prototypeDialog = byId('prototype');
const suspended = () => document.hidden || prototypeDialog.open;
const q = (selector, scope = root) => [...scope.querySelectorAll(selector)];
const viewButtons = q('#views button');
const viewNames = {
  overview: '枢纽全景',
  spillway: '泄洪闸',
  reservoir: '上游库区',
  powerhouse: '水电厂房',
  hoist: '启闭机',
  stilling: '消力池',
  impact: '入水冲击',
  pressure: '弧门水压',
};
const route = ['overview', 'reservoir', 'spillway', 'hoist', 'stilling', 'powerhouse'];
const STATION_SECONDS = 9;
const finiteFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
const text = (id, x) => {
  const el = byId(id);
  if (el.textContent !== x) el.textContent = x;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
  short = matchMedia('(max-height:480px)');
const listeners = new AbortController(),
  events = { signal: listeners.signal };
const params = new URLSearchParams(location.search);
const requestedCase = params.get('case');
let scenario = Object.hasOwn(cases, requestedCase) ? requestedCase : 'normal',
  plant = createHydrology(scenario),
  metric = 'level',
  gate = -1,
  sample = 24,
  tipping = false;
let paused = reduced.matches,
  showPanels = !short.matches,
  rail = 'water',
  wanted = 'overview',
  free = false,
  inspecting = false,
  stationTime = 0,
  world,
  loading,
  disposed = false;
let simSeconds = 0,
  frame = 0,
  timer = 0,
  last = 0,
  lastHud = -1000;
const isLoadView = (key) => key === 'impact' || key === 'pressure';
let returnView = 'overview',
  previousPanels = showPanels,
  previousRail = rail;
const loadPanel = root.querySelector('.load-readout');
const loadReadout = createLoadReadout(
  loadPanel,
  (i, t, offset) => world?.loadMap.select(i, t, offset),
  (key) => chooseView(key),
);
function refreshLoads() {
  if (isLoadView(root.dataset.view)) loadReadout.refresh(root.dataset.view, world?.loadMap.rows);
}
const gateButtons = Array.from({ length: 3 }, (_, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gate-choice';
  button.dataset.gate = index;
  button.title = '选择 ' + (index + 1) + ' 号闸，单独调整开度';
  button.innerHTML =
    '<svg viewBox="0 0 56 44" aria-hidden="true"><defs><clipPath id="channel-' +
    index +
    '"><rect x="10" y="9" width="36" height="27"/></clipPath></defs><path class="water" d="M8 21q9-2 20 0t21 0v16H8z"/><g clip-path="url(#channel-' +
    index +
    ')"><g class="gate-blade"><rect class="blade" x="10" y="7" width="36" height="28" rx=".8"/><path class="ribs" d="M12 13h32m-32 6h32m-32 6h32m-32 6h32"/></g><path class="stream" d="M17 34q-2 3-1 5m8-6q-3 4-2 7m9-7q-1 4 1 7m6-6 3 6"/></g><path class="piers" d="M7 36h42M8 35V9h3m34 0h3v26M7 9h42"/><path class="brim" d="M6 6h44"/></svg><span class="gate-name">G0' +
    (index + 1) +
    ' <b>—</b></span>';
  byId('gate-diagram').append(button);
  button.onclick = () => {
    gate = index;
    draw(plant.read());
    if (isLoadView(wanted)) loadReadout.selectBay(index);
    else chooseView('spillway');
  };
  return button;
});
function clockAt(seconds) {
  const minutes = (((14 * 60 + Math.floor(seconds / 60)) % 1440) + 1440) % 1440;
  return (
    String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
  );
}
function chart() {
  const rain = metric === 'rain',
    list = plant.series(metric);
  const min = rain ? 0 : Math.floor((Math.min(...list) - 0.035) * 10) / 10;
  const max = rain
    ? Math.max(1, Math.ceil(Math.max(...list) * 1.05))
    : Math.ceil((Math.max(...list) + 0.035) * 10) / 10;
  const x = (i) => 2 + (246 * i) / 24,
    y = (v) => 59 - (51 * (v - min)) / (max - min);
  const points = list
    .map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1))
    .join(' ');
  byId('trend-area').setAttribute('d', rain ? '' : points + 'V64H2Z');
  byId('trend-line').setAttribute('d', rain ? '' : points);
  const bars = byId('rain-bars');
  if (rain) {
    if (!bars.childElementCount) {
      for (let i = 0; i < 25; i++)
        bars.append(document.createElementNS('http://www.w3.org/2000/svg', 'rect'));
    }
    list.forEach((v, i) => {
      const rect = bars.children[i];
      rect.setAttribute('x', x(i) - 2);
      rect.setAttribute('width', '5');
      rect.setAttribute('y', y(v));
      rect.setAttribute('height', Math.max(0, 59 - y(v)));
    });
  } else if (bars.childElementCount) bars.replaceChildren();
  byId('trend').setAttribute(
    'aria-label',
    rain ? '近24小时降雨强度，单位毫米每小时' : '近24小时水位，单位米',
  );
  text('chart-max', max.toFixed(rain ? 0 : 1));
  text('chart-min', min.toFixed(rain ? 0 : 1));
  const active = tipping ? sample : 24,
    reading = list[active].toFixed(rain ? 1 : 2) + (rain ? ' mm/h' : ' m');
  byId('read-dot').setAttribute('cx', x(active));
  byId('read-dot').setAttribute('cy', y(list[active]));
  byId('read-line').setAttribute('x1', x(active));
  byId('read-line').setAttribute('x2', x(active));
  const stamp = clockAt(plant.read().time - (24 - active) * 3600);
  byId('chart-tip').hidden = !tipping;
  text('chart-tip', stamp + ' · ' + reading);
  byId('chart-sample').setAttribute('aria-valuetext', 24 - active + ' 小时前，' + reading);
}
function draw(s) {
  text('clock', clockAt(s.time));
  text('level', s.level.toFixed(2));
  const delta = s.level - plant.series('level')[0];
  text('delta', (delta >= 0 ? '+' : '') + delta.toFixed(2) + ' m');
  text('inflow', finiteFormat.format(s.inflow));
  text('outflow', finiteFormat.format(s.discharge));
  const ceiling = Math.max(2200, s.inflow, s.discharge);
  byId('inbar').style.width = (s.inflow / ceiling) * 100 + '%';
  byId('outbar').style.width = (s.discharge / ceiling) * 100 + '%';
  text('power', s.power.toFixed(1));
  text('shift', s.displacement.toFixed(2));
  text('seep', s.seepage.toFixed(2));
  const selected = (values) =>
    gate < 0 ? values.reduce((sum, x) => sum + x, 0) / values.length : values[gate];
  const actual = Math.round(100 * selected(s.gateOpenings)),
    target = Math.round(100 * selected(s.gateTargets));
  const diffs = s.gateTargets
    .map((value, i) => value - s.gateOpenings[i])
    .filter((_, i) => gate < 0 || gate === i);
  const raising = diffs.some((d) => d > 0.00001),
    closing = diffs.some((d) => d < -0.00001);
  const moving = raising || closing;
  text('setting', String(actual));
  text('target-label', '目标 ' + target + '%');
  text('gate-caption', gate === -1 ? '三孔平均实际开度' : gate + 1 + ' 号闸实际开度');
  text(
    'gate-motion',
    paused && moving
      ? '已暂停 · 待执行'
      : raising && closing
        ? '分孔调节'
        : raising
          ? '开启中'
          : closing
            ? '关闭中'
            : '已到位',
  );
  byId('gate-motion').classList.toggle('moving', moving);
  byId('gate').value = String(target);
  byId('gate').style.setProperty('--percent', target + '%');
  byId('gate').setAttribute(
    'aria-valuetext',
    (gate < 0 ? '三孔联动' : '第 ' + (gate + 1) + ' 孔') +
      '目标 ' +
      target +
      '%，实际 ' +
      actual +
      '%',
  );
  byId('link-gates').setAttribute('aria-pressed', String(gate === -1));
  text('spill', finiteFormat.format(s.gateFlows.reduce((a, b) => a + b, 0)));
  gateButtons.forEach((b, i) => {
    const fraction = s.gateOpenings[i],
      pct = Math.round(100 * fraction) + '%';
    b.setAttribute('aria-pressed', String(i === gate));
    b.setAttribute('aria-label', '选择 ' + (i + 1) + ' 号闸，当前开度 ' + pct);
    b.querySelector('b').textContent = pct;
    b.querySelector('.gate-blade').setAttribute('transform', 'translate(0 ' + -24 * fraction + ')');
    b.querySelector('.stream').style.opacity = String(Math.min(1, 4 * fraction));
  });
  chart();
}
function controls() {
  const mode = root.dataset.mode,
    renderer = root.dataset.renderer;
  const analyzing = mode === 'three' && isLoadView(root.dataset.view);
  root.dataset.analysis = analyzing ? root.dataset.view : 'off';
  loadPanel.hidden = !analyzing;
  root.querySelector('.rail.water:not(.load-readout)').hidden = analyzing;
  root.querySelector('[data-rail="water"]').textContent = analyzing ? '受力分析' : '水雨情';
  byId('load-toggle').setAttribute('aria-pressed', String(analyzing));
  byId('load-toggle').disabled = renderer === 'fallback';
  byId('load-toggle').title = analyzing ? '退出受力分析' : '查看水工载荷分布';
  root.dataset.paused = String(paused);
  root.dataset.scenario = scenario;
  root.dataset.rail = rail;
  root.dataset.inspecting = String(inspecting);
  byId('pause').setAttribute('aria-label', paused ? '继续推演' : '暂停推演');
  byId('pause').title = (paused ? '继续推演' : '暂停推演') + '（仿真 1 分钟 / 秒）';
  byId('pause')
    .querySelector('use')
    .setAttribute('href', paused ? '#ico-play' : '#ico-pause');
  byId('panels').setAttribute('aria-expanded', String(showPanels));
  byId('panels').title = showPanels ? '收起仪表' : '展开仪表';
  byId('panels').setAttribute('aria-label', byId('panels').title);
  byId('instruments').hidden = !showPanels;
  q('#scenarios button').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.case === scenario)),
  );
  q('.rail-tabs button').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.rail === rail)),
  );
  q('.chart-tabs button').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.series === metric)),
  );
  viewButtons.forEach((b) => {
    b.setAttribute('aria-current', String(b.dataset.view === root.dataset.view));
    b.disabled = renderer === 'fallback';
  });
  byId('inspect').disabled = renderer === 'fallback';
  byId('inspect').setAttribute('aria-pressed', String(inspecting));
  byId('inspect').querySelector('span').textContent = inspecting ? '停止巡检' : '自动巡检';
  byId('orbit').hidden = mode !== 'three';
  byId('orbit').setAttribute('aria-pressed', String(free));
  byId('orbit').title = free ? '返回固定机位' : '拖动环绕，滚轮或双指缩放';
  const status =
    mode === 'three'
      ? (inspecting
          ? '巡检 ' + (route.indexOf(root.dataset.view) + 1) + ' / ' + route.length + ' · '
          : '三维巡检 · ') + viewNames[root.dataset.view]
      : renderer === 'fallback'
        ? '三维不可用 · 水情监测'
        : '正在载入三维场景';
  text('image-status', status);
}
function fallback() {
  inspecting = false;
  world?.dispose();
  world = null;
  host.replaceChildren();
  root.dataset.renderer = 'fallback';
  root.dataset.mode = 'fallback';
  root.dataset.view = 'overview';
  wanted = 'overview';
  free = false;
  restart();
  controls();
}
function showThree(key, initial = false) {
  try {
    world.setFree(false);
    free = false;
    if (inspecting) world.setInspection(key);
    else {
      world.setView(key, { immediate: initial });
      if (initial && key === 'overview') {
        free = true;
        world.setFree(true);
      }
    }
    world.setHydrology(plant.read());
    if (!suspended()) world.render(simSeconds);
    root.dataset.mode = 'three';
    root.dataset.view = key;
    controls();
    refreshLoads();
    restart();
  } catch (e) {
    console.warn('三维巡检不可用', e);
    fallback();
  }
}
async function chooseView(key, auto = false) {
  if (disposed) return;
  inspecting = auto;
  stationTime = 0;
  if (!Object.hasOwn(viewNames, key) || root.dataset.renderer === 'fallback') return;
  if (isLoadView(key) && !isLoadView(wanted)) {
    returnView = wanted;
    previousPanels = showPanels;
    previousRail = rail;
    showPanels = true;
    rail = 'water';
  } else if (!isLoadView(key) && isLoadView(wanted)) {
    showPanels = previousPanels;
    rail = previousRail;
  }
  wanted = key;
  if (world) {
    showThree(key);
    return;
  }
  if (loading) return;
  root.dataset.renderer = 'loading';
  controls();
  loading = (async () => {
    const { createHydroScene } = await import(new URL(root.dataset.scene, document.baseURI).href);
    if (disposed) return;
    const next = createHydroScene(host, {
      concreteUrl: root.dataset.concrete,
      rockUrl: root.dataset.rock,
      plungeUrl: root.dataset.plunge,
      floodUrl: root.dataset.flood,
      volumeUrl: root.dataset.volume,
      volumehighUrl: root.dataset.volumehigh,
      dropletsUrl: root.dataset.droplets,
      densityUrl: root.dataset.density,
      treesUrl: root.dataset.trees,
      hoistUrl: root.dataset.hoist,
      onSelect: (k) => chooseView(k),
      onLoadProbe: (i, t, offset) => loadReadout.pick(i, t, offset),
    });
    if (disposed || root.dataset.renderer === 'fallback') {
      next.dispose();
      return;
    }
    world = next;
    root.dataset.renderer = 'webgl';
    showThree(wanted, true);
  })();
  try {
    await loading;
  } catch (e) {
    if (!disposed) {
      console.warn('三维初始化失败，水情监测继续运行', e);
      fallback();
    }
  } finally {
    loading = null;
  }
}
host.addEventListener(
  'webglcontextlost',
  (e) => {
    e.preventDefault();
    if (!disposed) fallback();
  },
  { capture: true, ...events },
);
function tick(now) {
  if (disposed || suspended()) return;
  const dt = last > 0 ? Math.min(0.5, Math.max(0, (now - last) / 1000)) : 0;
  last = now;
  if (!paused) {
    simSeconds += dt;
    plant.advance(dt * 60);
  }
  if (root.dataset.mode === 'three' && world) {
    try {
      if (inspecting) {
        stationTime += dt;
        if (stationTime >= STATION_SECONDS) {
          stationTime %= STATION_SECONDS;
          wanted = route[(route.indexOf(wanted) + 1) % route.length];
          world.setInspection(wanted);
          root.dataset.view = wanted;
          controls();
        }
      }
      world.setHydrology(plant.read());
      world.render(simSeconds);
    } catch (error) {
      console.warn('三维渲染中断，水情监测继续运行', error);
      fallback();
    }
  }
  if (!paused && now - lastHud >= 350) {
    if (showPanels) draw(plant.read());
    else text('clock', clockAt(plant.read().time));
    refreshLoads();
    lastHud = now;
  }
  if (root.dataset.mode === 'three') frame = requestAnimationFrame(tick);
  else if (!paused) timer = setTimeout(() => tick(performance.now()), 350);
}
function restart() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  last = 0;
  if (!disposed && !suspended() && (root.dataset.mode === 'three' || !paused))
    frame = requestAnimationFrame(tick);
}
viewButtons.forEach((b) => (b.onclick = () => chooseView(b.dataset.view)));
byId('load-toggle').onclick = () => chooseView(isLoadView(wanted) ? returnView : 'impact');
byId('retry-three').onclick = () => {
  if (root.dataset.renderer !== 'fallback') return;
  root.dataset.mode = 'loading';
  root.dataset.renderer = 'idle';
  chooseView(wanted);
};

q('#scenarios button').forEach(
  (b) =>
    (b.onclick = () => {
      const key = b.dataset.case;
      if (key === scenario) return;
      scenario = key;
      plant = createHydrology(key);
      gate = -1;
      simSeconds = 0;
      tipping = false;
      sample = 24;
      draw(plant.read());
      controls();
      chooseView(wanted);
      restart();
    }),
);
byId('link-gates').title = '切换三孔联动与单孔调节';
byId('link-gates').onclick = () => {
  gate = gate === -1 ? 0 : -1;
  draw(plant.read());
};
byId('gate').oninput = () => {
  plant.setGate(gate, Number(byId('gate').value) / 100);
  draw(plant.read());
  if (root.dataset.mode !== 'three' || inspecting) chooseView('spillway');
};
q('.chart-tabs button').forEach(
  (b) =>
    (b.onclick = () => {
      metric = b.dataset.series;
      tipping = false;
      sample = 24;
      byId('chart-sample').value = 24;
      controls();
      chart();
    }),
);
const slider = byId('chart-sample');
function inspectChart(n) {
  tipping = true;
  sample = Math.min(24, Math.max(0, n));
  slider.value = sample;
  chart();
}
slider.oninput = () => inspectChart(Number(slider.value));
slider.onpointermove = (e) => {
  const bounds = slider.getBoundingClientRect();
  inspectChart(Math.round(((e.clientX - bounds.left) / bounds.width) * 24));
};
slider.onfocus = () => inspectChart(Number(slider.value));
slider.onblur = () => {
  tipping = false;
  slider.value = 24;
  chart();
};
slider.onpointerleave = () => {
  if (!slider.matches(':focus-visible')) {
    tipping = false;
    slider.value = 24;
    chart();
  }
};
function stopInspection() {
  inspecting = false;
  if (world && root.dataset.mode === 'three') {
    free = true;
    world.setFree(true);
  }
  controls();
}
byId('inspect').onclick = () => {
  if (inspecting) stopInspection();
  else chooseView(route.includes(wanted) ? wanted : 'overview', true);
};
host.addEventListener(
  'pointerdown',
  () => {
    if (inspecting) stopInspection();
  },
  { capture: true, ...events },
);
byId('orbit').onclick = () => {
  inspecting = false;
  if (!world) return;
  free = !free;
  world.setFree(free);
  controls();
};
byId('panels').onclick = () => {
  showPanels = !showPanels;
  controls();
  if (showPanels) draw(plant.read());
};
q('.rail-tabs button').forEach(
  (b) =>
    (b.onclick = () => {
      rail = b.dataset.rail;
      controls();
    }),
);
byId('pause').onclick = () => {
  paused = !paused;
  controls();
  draw(plant.read());
  restart();
};
short.addEventListener(
  'change',
  (e) => {
    showPanels = !e.matches;
    controls();
  },
  events,
);
reduced.addEventListener(
  'change',
  (e) => {
    if (e.matches) paused = true;
    controls();
    restart();
  },
  events,
);
document.addEventListener(
  'visibilitychange',
  () => {
    controls();
    restart();
  },
  events,
);
const dialogChanges = new MutationObserver(() => {
  controls();
  restart();
});
dialogChanges.observe(prototypeDialog, { attributes: true, attributeFilter: ['open'] });
window.addEventListener(
  'keydown',
  (e) => {
    if (prototypeDialog.open) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.target.closest('input,textarea,select'))
      return;
    if (e.key === 'Escape' && inspecting) stopInspection();
    else if (e.key === 'Escape' && isLoadView(wanted)) chooseView(returnView);
    else if (e.key === 'Escape' && free) byId('orbit').click();
    if (e.code === 'Space' && !e.target.closest('button,a')) {
      e.preventDefault();
      byId('pause').click();
    }
  },
  events,
);
window.VizLabRuntime.onDispose(() => {
  disposed = true;
  listeners.abort();
  dialogChanges.disconnect();
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  world?.dispose();
  world = null;
});
draw(plant.read());
controls();
restart();
const initialView = params.get('view');
if (initialView === 'tour') chooseView('overview', true);
else chooseView(Object.hasOwn(viewNames, initialView) ? initialView : 'overview');

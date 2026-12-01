import { createWorkshop } from './scene.js';
import { shots, SHOT_SECONDS } from './shots.js';
import { CYCLE_SECONDS, PITCH, TRANSFER_START, transferFraction } from './cadence.js';

const id = (name) => document.getElementById(name);
const root = id('assembly'),
  host = id('scene'),
  poster = id('poster');
const stills = JSON.parse(id('stills').textContent);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-height:480px)');
const controller = new AbortController();
const params = new URLSearchParams(location.search);
const initialTime = Number(params.get('t') ?? 7.2);
let time = Number.isFinite(initialTime)
  ? Math.max(0, Math.min(CYCLE_SECONDS - 0.01, initialTime))
  : 7.2;
let index = Math.max(
  0,
  shots.findIndex((shot) => shot.key === params.get('view')),
);
let shotTime = 0,
  running = !reduced.matches,
  tour = false,
  free = false,
  world,
  frame = 0,
  last = null,
  lastHud = -Infinity,
  selectedArm = 0,
  hidden = compact.matches;
const passNames = ['顶面', '侧围', '门槛'];
const armTools = ['焊枪', '拧紧轴', '扫描头'];
const phases = {
  approach: '接近',
  pick: '吸附取门',
  transfer: '移送',
  locate: '铰链对位',
  close: '合门',
  release: '释放',
  reset: '复位',
};
const stationViews = [1, 3, 5, 6];
const stationNames = ['车身焊装', '车门装配', '底盘合装', '光学检测'];
const group = (parent, names, fill) =>
  names.map((name, n) => {
    const fragment = document.createElement('template');
    fragment.innerHTML = fill(name, n);
    const row = fragment.content.firstElementChild;
    parent.append(row);
    return row;
  });
const viewButtons = group(
  id('views'),
  shots,
  (shot, n) =>
    '<button type="button" title="' +
    shot.description +
    '（' +
    (n + 1) +
    '）"><b>' +
    String(n + 1).padStart(2, '0') +
    '</b><span>' +
    shot.name +
    '</span></button>',
);
const passes = group(
  id('passes'),
  passNames,
  (name) =>
    '<div class="pass"><span>' + name + '</span><div class="track"><i></i></div><b>—</b></div>',
);
const joints = group(
  id('joints'),
  Array.from({ length: 6 }, (_, i) => 'A' + (i + 1)),
  (name) =>
    '<div class="joint"><span>' + name + '</span><div class="track"><i></i></div><b>—</b></div>',
);
const cells = group(
  id('cells'),
  stationNames,
  (name, n) =>
    '<button class="cell" title="查看' +
    name +
    '"><small>' +
    ['W01', 'D01', 'M01', 'Q01'][n] +
    '</small><strong>' +
    name +
    '</strong><span class="cell-state">—</span><svg><use href="#icon-forward"/></svg></button>',
);
const text = (el, value) => {
  if (el.textContent !== value) el.textContent = value;
};
const label = (el, value) => {
  el.title = value;
  el.setAttribute('aria-label', value);
};
function syncControls() {
  const live = root.dataset.renderer === 'webgl';
  id('play').disabled = !live;
  id('orbit').disabled = !live;
  id('tour').disabled = !live;
  id('seek').disabled = !live;
  id('arm').disabled = !live;
  label(id('play'), running ? '暂停仿真' : '播放仿真');
  id('play')
    .querySelector('use')
    .setAttribute('href', running ? '#icon-pause' : '#icon-start');
  id('tour').setAttribute('aria-pressed', String(tour));
  id('orbit').setAttribute('aria-pressed', String(free));
  id('orbit').title = free ? '返回预设机位' : '拖动环绕，滚轮缩放';
  id('tour').title = '每 24 秒切换到下一机位';
  text(
    id('status'),
    live
      ? running
        ? '仿真运行'
        : '仿真暂停'
      : root.dataset.renderer === 'loading'
        ? '载入车间'
        : '静帧预览',
  );
  root.dataset.playing = String(live && running);
}
function syncPanels() {
  root.classList.toggle('instruments-off', hidden);
  root.classList.toggle('compact-open', compact.matches && !hidden);
  id('instruments').inert = hidden;
  label(id('panels'), hidden ? '展开仪表' : '收起仪表');
  id('panels').setAttribute('aria-expanded', String(!hidden));
}
function rail(side) {
  root.dataset.rail = side;
  document
    .querySelectorAll('.rail-switch button')
    .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.rail === side)));
}
function activateView(n, manual = true) {
  if (manual) tour = false;
  if (free) world?.setFree(false);
  free = false;
  index = n;
  shotTime = 0;
  const shot = shots[n];
  poster.src = stills[n];
  root.dataset.view = shot.key;
  text(id('cameraId'), 'CAM ' + String(n + 1).padStart(2, '0'));
  text(id('view-title'), shot.name);
  text(id('view-type'), shot.type);
  viewButtons.forEach((b, i) => b.setAttribute('aria-current', String(i === n)));
  if ([1, 5, 6].includes(n)) {
    const station = [1, 5, 6].indexOf(n);
    if (selectedArm >> 1 !== station) selectedArm = station * 2;
    id('arm').value = String(selectedArm);
  }
  if (world) {
    world.setShot(index, 0);
    world.render();
    display();
  }
  syncControls();
}
function togglePlay() {
  if (!world) return;
  running = !running;
  last = null;
  syncControls();
}
viewButtons.forEach((b, i) => (b.onclick = () => activateView(i)));
cells.forEach((b, i) => (b.onclick = () => activateView(stationViews[i])));
id('play').onclick = togglePlay;
id('panels').onclick = () => {
  hidden = !hidden;
  syncPanels();
};
document
  .querySelectorAll('.rail-switch button')
  .forEach((b) => (b.onclick = () => rail(b.dataset.rail)));
compact.addEventListener(
  'change',
  (e) => {
    hidden = e.matches;
    syncPanels();
  },
  { signal: controller.signal },
);
id('arm').onchange = () => {
  selectedArm = Number(id('arm').value);
  activateView([1, 5, 6][Math.floor(selectedArm / 2)]);
};
id('tour').onclick = () => {
  tour = !tour;
  if (tour) {
    if (free) world.setFree(false);
    free = false;
    shotTime = 0;
    running = true;
    last = null;
  }
  syncControls();
};
id('orbit').onclick = () => {
  free = !free;
  tour = false;
  world.setFree(free);
  syncControls();
};
id('seek').oninput = () => {
  if (!world) return;
  time = Math.floor(time / CYCLE_SECONDS) * CYCLE_SECONDS + Number(id('seek').value);
  running = false;
  last = null;
  world.updateProduction(time);
  if (!free) world.setShot(index, Math.min(shotTime / SHOT_SECONDS, 1));
  world.render();
  display();
  syncControls();
};
addEventListener(
  'keydown',
  (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || e.target.closest('input,select,textarea'))
      return;
    if (/^[1-7]$/.test(e.key)) {
      e.preventDefault();
      activateView(Number(e.key) - 1);
    }
    if (e.code === 'Space' && !e.target.closest('button,a')) {
      e.preventDefault();
      togglePlay();
    }
    if (e.key === 'Escape' && free) {
      id('orbit').click();
    }
  },
  { signal: controller.signal },
);
const x = (u) => 3 + 234 * u,
  y = (u) => 53 - 45 * transferFraction(u);
const line = Array.from(
  { length: 101 },
  (_, n) => (n ? 'L' : 'M') + x(n / 100).toFixed(2) + ' ' + y(n / 100).toFixed(2),
).join(' ');
id('curve').setAttribute('d', line);
id('area').setAttribute('d', line + ' V55 H3 Z');
function display() {
  if (!world) return;
  const t = time % CYCLE_SECONDS,
    u = t / CYCLE_SECONDS;
  text(id('clock'), t.toFixed(1));
  text(id('travel'), (PITCH * transferFraction(u)).toFixed(2) + ' m');
  text(id('segment'), u < TRANSFER_START ? '工位作业' : '滑橇移送');
  id('cursor').setAttribute('d', 'M' + x(u) + ' 5V55');
  id('dot').setAttribute('cx', x(u));
  id('dot').setAttribute('cy', y(u));
  id('seek').value = t.toFixed(2);
  id('seek').style.setProperty('--seek', u * 100 + '%');
  id('seek').setAttribute('aria-valuetext', t.toFixed(1) + ' 秒');
  const paint = world.paint;
  const percent = (paint.coverage * 100).toFixed(1);
  text(id('coverage'), percent);
  id('ring').setAttribute('stroke-dasharray', percent + ' 100');
  text(id('flow'), paint.state.flow > 0.04 ? '喷枪出漆' : '喷枪待位');
  passes.forEach((row, i) => {
    const val = Math.round(100 * paint.state.progress.getComponent(i));
    row.querySelector('i').style.width = val + '%';
    text(row.lastElementChild, val + '%');
  });
  const arms = world.robotics.arms,
    arm = arms[selectedArm];
  joints.forEach((row, i) => {
    const deg = Math.round((arm.joints[i] * 180) / Math.PI);
    const len = Math.min(50, (Math.abs(deg) / 180) * 50),
      bar = row.querySelector('i');
    bar.style.left = (deg < 0 ? 50 - len : 50) + '%';
    bar.style.width = len + '%';
    text(row.lastElementChild, (deg > 0 ? '+' : '') + deg + '°');
  });
  const xyz = arm.tcp.toArray().map((n) => n.toFixed(2));
  text(id('tcp'), xyz.join(' / '));
  id('tcp').title = 'X ' + xyz[0] + ' m，Y ' + xyz[1] + ' m，Z ' + xyz[2] + ' m';
  const door = world.doorCell.group.userData.doorPhase;
  const lift = Math.max(0, Math.round((world.hall.lift.position.y + 0.255) * 1000));
  const weld = arms[0].engaged || arms[1].engaged,
    scan = arms[4].engaged || arms[5].engaged;
  [
    [weld ? '施焊' : '待位', weld],
    [phases[door], door !== 'reset'],
    [lift + ' mm', lift > 0],
    [scan ? '扫描' : '待位', scan],
  ].forEach(([value, on], i) => {
    const state = cells[i].querySelector('.cell-state');
    text(state, value);
    state.classList.toggle('on', on);
  });
}
let samplingTime = 0,
  sampledFrames = 0;
function tick(now) {
  frame = 0;
  if (!world || document.hidden) return;
  const dt = last === null ? 0 : Math.min(0.5, (now - last) / 1000);
  last = now;
  if (running) {
    time += dt;
    shotTime += dt;
    world.updateProduction(time);
    if (tour && shotTime >= SHOT_SECONDS) activateView((index + 1) % shots.length, false);
  }
  world.cameraStep(index, Math.min(shotTime / SHOT_SECONDS, 1), dt);
  if (world.needsRender) world.render();
  if (running && now - lastHud >= 110) {
    display();
    lastHud = now;
  }
  if (running && dt > 0) {
    samplingTime += dt;
    sampledFrames++;
    if (samplingTime >= 3) {
      world.adapt(sampledFrames / samplingTime);
      sampledFrames = 0;
      samplingTime = 0;
    }
  }
  frame = requestAnimationFrame(tick);
}
function visibility() {
  cancelAnimationFrame(frame);
  last = null;
  frame = 0;
  if (world && !document.hidden) frame = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', visibility, { signal: controller.signal });
reduced.addEventListener(
  'change',
  (event) => {
    if (event.matches && running) {
      running = false;
      last = null;
      syncControls();
    }
  },
  { signal: controller.signal },
);
function fallback() {
  cancelAnimationFrame(frame);
  world?.dispose();
  world = null;
  host.replaceChildren();
  root.dataset.renderer = 'fallback';
  running = false;
  free = false;
  tour = false;
  for (const key of ['clock', 'travel', 'coverage', 'tcp', 'segment', 'flow']) text(id(key), '—');
  for (const row of [...passes, ...joints]) {
    text(row.lastElementChild, '—');
    row.querySelector('i').style.width = '0%';
  }
  for (const row of cells) {
    const state = row.querySelector('.cell-state');
    text(state, '—');
    state.classList.remove('on');
  }
  id('ring').setAttribute('stroke-dasharray', '0 100');
  syncControls();
}
host.addEventListener(
  'webglcontextlost',
  (e) => {
    e.preventDefault();
    fallback();
  },
  { capture: true, signal: controller.signal },
);
window.VizLabRuntime.onDispose(() => {
  controller.abort();
  cancelAnimationFrame(frame);
  world?.dispose();
  world = null;
});
rail('left');
syncPanels();
activateView(index, false);
(async () => {
  try {
    const app = await createWorkshop(host, root.dataset, controller.signal);
    if (controller.signal.aborted || root.dataset.renderer === 'fallback') {
      app.dispose();
      return;
    }
    world = app;
    world.robotics.arms.forEach((arm, i) =>
      id('arm').add(new Option(arm.id + ' · ' + armTools[arm.station], String(i))),
    );
    world.updateProduction(time);
    world.setShot(index, 0);
    world.render();
    root.dataset.renderer = 'webgl';
    id('arm').value = String(selectedArm);
    display();
    syncControls();
    visibility();
  } catch (error) {
    if (!controller.signal.aborted) {
      console.warn('总装车间启用机位静帧', error);
      fallback();
    }
  }
})();

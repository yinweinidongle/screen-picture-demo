import * as T from 'three';
import { Kit, glowPoints } from './kit.js';
import { skybox, surfaceMaterials } from './materials.js';
import { buildings } from './buildings.js';
import { landscape } from './gardens.js';
import { streets, mobility } from './mobility.js';
import { cameras, clamp, towers, roads, gardens, mix, ease, TAU } from './plan.js';
import { optics } from './optics.js';
import { interior } from './interior.js';

function fromCamera({ eye, at, fov }) {
  const [x, y, z] = eye.map((v, i) => v - at[i]);
  return [...at, Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z)), Math.hypot(x, y, z), fov];
}
function viewpoint({ mode, location, feed, tower }, aspect) {
  const compact = matchMedia(
    '(max-width:1119px),(max-aspect-ratio:13/10),(max-height:620px)',
  ).matches;
  const fit = compact
    ? Math.max(1, (aspect < 1.31 ? 1.19 : 1.08) / aspect)
    : Math.max(1, 1.736 / aspect);
  const close = compact ? Math.max(1, 0.85 / aspect) : 1;
  if (mode === 1) return [0, -1.1, 0, 0.467, 0.86, (82 * fit * towers[tower].w) / 37, 34];
  if (mode === 2) {
    const pose = fromCamera(cameras[feed]);
    pose[6] += clamp((1.3 - aspect) * 20, 0, 18);
    return pose;
  }
  if (mode === 3 && location >= 0)
    return [...gardens[location].point, location === 2 ? -0.99 : 0.74, 0.72, 42 * close, 43];
  if (mode === 4 && location >= 0)
    return [...roads[location].point, location === 2 ? 1.55 : 0.38, 0.81, 66 * close, 43];
  if (mode === 3) return [0, 6, 11, -0.14, 1.01, 211 * fit, 40];
  if (mode === 4) return [0, 3, 0, 0.18, 1.18, 229 * fit, 43];
  return [0, compact && aspect < 1.31 ? 38 : 42, 0, 0.47, 0.354, 257 * fit, 34];
}
function align(camera, pose) {
  const [x, y, z, yaw, angle, dist, fov] = pose;
  const d = dist * Math.cos(angle);
  camera.position.set(x + d * Math.sin(yaw), y + dist * Math.sin(angle), z + d * Math.cos(yaw));
  camera.lookAt(x, y, z);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function drop(object, except = []) {
  const disposed = new Set(except);
  object.traverse((node) => {
    if (node.isInstancedMesh) node.dispose();
    const { geometry, material } = node;
    if (geometry) geometry.dispose();
    if (material && !disposed.has(material)) {
      material.map?.dispose();
      material.dispose();
      disposed.add(material);
    }
  });
}
export function createScene(root, stage, state, invalidate) {
  const gl = document.createElement('canvas');
  const ctx = gl.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  if (!ctx) return null;
  const renderer = new T.WebGLRenderer({ canvas: gl, context: ctx, alpha: false, antialias: true });
  stage.appendChild(gl);
  const lens = optics(renderer);
  renderer.info.autoReset = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.25, 860);
  const monitor = new T.PerspectiveCamera(52, 2, 0.22, 580);
  const load = new T.TextureLoader();
  let loaded = 0;
  function refreshTexture() {
    loaded++;
    invalidate();
  }
  const u = {};
  const values = {
    city: load.load(root.dataset.city, refreshTexture, undefined, refreshTexture),
    trees: load.load(root.dataset.trees, refreshTexture, undefined, refreshTexture),
    contact: null,
    ambient: null,
    day: 0,
    time: 0,
    pixels: 900,
    selected: -1,
    eco: 0,
    roomLights: new T.Vector4(),
    division: 0,
    inside: 0,
  };
  for (const [k, v] of Object.entries(values)) u[k] = { value: v };
  const mat = surfaceMaterials(u.city.value, u);
  skybox(scene, u);
  const lights = [],
    kit = new Kit();
  const campus = buildings(scene, mat, lights);
  streets(kit, mat, lights, campus.nameplate);
  const sprays = landscape(scene, kit, mat, lights, u);
  kit.mesh(scene, mat.solid);
  const move = mobility(scene, mat, u);
  glowPoints(scene, lights, u);
  mat.bake();
  let inside,
    aspect,
    dpr,
    pose,
    dest,
    origin,
    progress = 1,
    lastFeed = -1,
    feedIndex = -1;
  const track = new T.Vector3(),
    raycaster = new T.Raycaster();
  // Keep a low inspection camera outside the facade when a manual orbit
  // would otherwise travel through a nearby tower.
  const subject = new T.Vector3(),
    toward = new T.Vector3();
  const volumes = towers.map(
    ({ x, z, w, d, n }) =>
      new T.Box3(
        new T.Vector3(x - w / 2 - 0.44, 0, z - d / 2 - 0.44),
        new T.Vector3(x + w / 2 + 0.44, n * 4.1 + 5, z + d / 2 + 0.44),
      ),
  );
  const path = new T.Ray();
  function avoidWalls() {
    subject.set(pose[0], pose[1], pose[2]);
    path.set(subject, toward.subVectors(camera.position, subject).normalize());
    for (const volume of volumes) {
      if (volume.containsPoint(subject) || !path.intersectBox(volume, track)) continue;
      const limit = subject.distanceTo(track) - 1.21;
      if (limit > 2 && limit < subject.distanceTo(camera.position)) {
        path.at(limit, camera.position);
        camera.updateMatrixWorld();
      }
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = 380;
  canvas.height = 190;
  const output = canvas.getContext('2d');
  const target = new T.WebGLRenderTarget(canvas.width, canvas.height);
  const data = output.createImageData(canvas.width, canvas.height);
  const buffer = new Uint8Array(data.data.buffer);
  let pending = false,
    disposed = false,
    lastDay = -1;
  function preview(t) {
    const panel = document.getElementById('feed');
    if (
      !panel ||
      loaded < 2 ||
      pending ||
      !panel.offsetWidth ||
      (t - lastFeed < 0.116 &&
        feedIndex === state.feed &&
        panel.firstChild === canvas &&
        Math.abs(u.day.value - lastDay) < 0.211)
    )
      return;
    lastFeed = t;
    feedIndex = state.feed;
    lastDay = u.day.value;
    if (panel.firstChild !== canvas) panel.prepend(canvas);
    align(monitor, fromCamera(cameras[state.feed]));
    u.pixels.value = canvas.height;
    renderer.setRenderTarget(target);
    renderer.render(scene, monitor);
    renderer.setRenderTarget(null);
    pending = true;
    renderer
      .readRenderTargetPixelsAsync(target, 0, 0, canvas.width, canvas.height, buffer)
      .then(() => {
        if (!disposed) {
          output.putImageData(data, 0, 0);
          if (
            feedIndex !== state.feed ||
            Math.abs(lastDay - u.day.value) > 0.21 ||
            document.getElementById('feed') !== panel
          )
            invalidate();
        }
      })
      .catch((error) => {
        if (!disposed) console.warn('监控预览暂不可用', error);
      })
      .finally(() => {
        pending = false;
      });
  }
  function setView(immediate = false, arrive = false) {
    dest = viewpoint(state, aspect);
    if (arrive) {
      origin = dest.slice();
      origin[5] *= state.mode === 1 ? 1.33 : 1.085;
      origin[4] += 0.075;
      origin[3] -= state.mode === 1 ? 0.16 : 0.065;
      progress = 0;
    } else if (!pose || immediate) {
      pose = dest.slice();
      progress = 1;
    } else {
      origin = pose.slice();
      progress = 0;
      dest[3] += TAU * Math.round((pose[3] - dest[3]) / TAU);
    }
  }
  function floor() {
    if (inside) {
      drop(inside.scene, [mat.solid]);
      inside.occlusion.dispose();
      u.ambient.value = null;
      inside = null;
    }
    if (state.mode === 1) inside = interior(mat, u, state);
  }
  function resize(scale = 1, reset = true) {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    aspect = camera.aspect = w / h;
    dpr = Math.min(2, window.devicePixelRatio, Math.sqrt(2750000 / (w * h))) * scale;
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    lens.resize();
    if (reset) setView(true);
  }
  function gesture(dx, dy, factor = 1) {
    if (progress < 1) {
      dest = pose.slice();
      progress = 1;
    }
    dest[3] -= dx * 0.0055;
    dest[4] = clamp(dest[4] + dy * 0.004, state.mode === 1 ? 0.28 : 0.058, 1.49);
    const dist = viewpoint(state, aspect)[5];
    dest[5] = clamp(dest[5] * factor, dist * 0.53, dist * 1.48);
  }
  function frame(t, dt, still) {
    u.time.value = t;
    if (state.tour) dest[3] += dt * 0.079;
    if (progress < 1) {
      progress = clamp(progress + dt / (state.mode === 2 ? 1.05 : 1.42));
      for (let i = 0; i < pose.length; i++) pose[i] = mix(origin[i], dest[i], ease(progress));
    } else {
      for (let i = 0; i < pose.length; i++)
        pose[i] = mix(pose[i], dest[i], still ? 1 : 1 - Math.exp(-dt * 12));
    }
    u.day.value = mix(u.day.value, Number(state.day), still ? 1 : 1 - Math.exp(-dt * 3.2));
    u.eco.value = state.mode === 3 ? 1 : 0;
    u.selected.value = state.hover ?? -1;
    u.inside.value = state.mode === 1 ? 1 : 0;
    align(camera, pose);
    if (state.mode === 2 || state.location >= 0) avoidWalls();
    if (inside) inside.update(state);
    else {
      move(t, state.mode === 4);
      sprays.forEach((s, i) => (s.visible = state.water[i]));
      preview(t);
    }
    u.pixels.value = gl.height;
    const post = dpr >= 0.8;
    renderer.info.reset();
    renderer.setRenderTarget(post ? lens.target : null);
    renderer.render(inside ? inside.scene : scene, camera);
    if (post) lens.finish(u.day.value, !!inside, state.mode === 2 || state.location >= 0);
    if (stage.dataset.draws != renderer.info.render.calls)
      stage.dataset.draws = renderer.info.render.calls;
    if (stage.dataset.triangles != renderer.info.render.triangles)
      stage.dataset.triangles = renderer.info.render.triangles;
  }
  function project(index) {
    const { mode } = state;
    const p =
      mode === 0
        ? campus.anchors[index]
        : mode === 1
          ? inside?.points[index]
          : (mode === 3 ? gardens : roads)[index]?.point;
    if (!p) return null;
    track.set(...p).project(camera);
    if (track.z > 1 || track.z < 0) return null;
    return [(track.x + 1) * 0.5, (1 - track.y) * 0.5];
  }
  function pick(x, y) {
    if (state.mode !== 0 && state.mode !== 1) return -1;
    raycaster.setFromCamera({ x: 2 * x - 1, y: 1 - 2 * y }, camera);
    if (inside) return inside.pick(raycaster);
    const hit = raycaster.intersectObject(campus.walls, false)[0];
    if (!hit) return -1;
    const idx = hit.object.geometry.getAttribute('building').getX(hit.face.a);
    return idx < 3 ? idx : -1;
  }
  function dispose() {
    disposed = true;
    drop(scene);
    if (inside) {
      drop(inside.scene, [mat.solid]);
      inside.occlusion.dispose();
    }
    for (const key of ['city', 'contact', 'trees']) u[key].value.dispose();
    lens.dispose();
    target.dispose();
    renderer.dispose();
    gl.remove();
  }
  resize();
  floor();
  return { resize, floor, gesture, frame, pick, project, dispose, setView, gl };
}

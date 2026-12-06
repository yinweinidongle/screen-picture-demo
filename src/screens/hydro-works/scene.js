import { createLoadMap } from './load-map.js';
import { SITE_DATUM } from './site.js';
import { installLevelBuoy } from './level-buoy.js';
import { installHoists } from './hoist.js';
import { createPerformanceBudget } from './performance.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildStructures, gateRotation } from './structures.js';
import { makeSky, makeLandscape, elevation } from './landscape.js';
import { createWaterOptics } from './water-optics.js';
import { buildHydraulics } from './hydraulics.js';

const views = {
  overview: { eye: [115, 112, 190], target: [1, 32, -12], lens: 47 },
  spillway: { eye: [37, 73, 89], target: [-6, 32, 12], lens: 48 },
  reservoir: { eye: [101, 68, -79], target: [-33, 49, -258], lens: 53 },
  hoist: { eye: [19.2, 66.3, 2.0], target: [10.5, 61.4, -9.0], lens: 43 },
  impact: { eye: [8, 40, 95], target: [-4.5, 1, 61], lens: 46 },
  pressure: { eye: [2, 60, -63], target: [-4.5, 53, -8], lens: 45 },
  stilling: { eye: [22.6, 12.1, 90.4], target: [-5.6, 3.65, 55.8], lens: 48 },
  powerhouse: { eye: [42, 32, 107], target: [56, 12.3, 39], lens: 46 },
};
const clamp = T.MathUtils.clamp;
function loadStone(url) {
  // A neutral texel keeps PBR materials illuminated while the photograph decodes.
  const texture = new T.Texture();
  const base = document.createElement('canvas');
  base.width = base.height = 1024;
  const ctx = base.getContext('2d');
  ctx.fillStyle = '#c6c7bb';
  ctx.fillRect(0, 0, base.width, base.height);
  texture.image = base;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  let alive = true;
  texture.addEventListener('dispose', () => {
    alive = false;
  });
  if (url)
    new T.ImageLoader().load(
      url,
      (image) => {
        if (alive) {
          texture.image = image;
          texture.needsUpdate = true;
        }
      },
      undefined,
      () => {},
    );
  return texture;
}
export function createHydroScene(
  host,
  {
    onSelect,
    onLoadProbe,
    concreteUrl,
    rockUrl,
    treesUrl,
    hoistUrl,
    plungeUrl,
    floodUrl,
    dropletsUrl,
    densityUrl,
    volumeUrl,
    volumehighUrl,
  } = {},
) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.info.autoReset = false;
  const gl = renderer.getContext();
  const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    rendererInfo &&
    /swiftshader|llvmpipe|softpipe|software/i.test(
      gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL),
    );
  const budget = createPerformanceBudget(software);
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xa4bfca, 0.00135);
  const camera = new T.PerspectiveCamera(44, 1, 0.5, 4350);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.025;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.domElement.setAttribute('aria-label', '水库、溢洪道与水电厂房三维工程场景');
  host.append(renderer.domElement);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enabled = false;
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.105;
  orbit.minDistance = 2.6;
  orbit.maxDistance = 510;
  orbit.maxPolarAngle = Math.PI * 0.47;
  orbit.minPolarAngle = 0.18;
  orbit.zoomSpeed = 0.78;
  orbit.rotateSpeed = 0.6;
  const fill = new T.HemisphereLight(0xe1efff, 0xb2ac82, 1.48);
  scene.add(fill);
  const sun = new T.DirectionalLight(0xffebc9, 3.05);
  sun.position.set(-150, 197, 80);
  sun.target.position.set(2, 21, -6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(software ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -159,
    right: 159,
    top: 106,
    bottom: -104,
    near: 1,
    far: 590,
  });
  sun.shadow.bias = -0.00029;
  sun.shadow.normalBias = 0.18;
  scene.add(sun, sun.target);
  const concrete = loadStone(concreteUrl),
    rock = loadStone(rockUrl);
  concrete.anisotropy = rock.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  makeSky(scene);
  const { gateGroups, pickables, waterline } = buildStructures(scene, concrete);
  makeLandscape(scene, rock, treesUrl, waterline);
  const water = buildHydraulics(scene, {
    renderer,
    plungeUrl,
    floodUrl,
    dropletsUrl,
    densityUrl,
    volumeUrl,
    volumehighUrl,
  });
  const { lake, tail, sheets } = water;
  const loadMap = createLoadMap(scene, gateGroups);
  const updateBuoy = installLevelBuoy(scene);
  const optics = createWaterOptics(renderer, scene, camera, water.surfaces);
  pickables.push(lake, ...sheets);
  const target = orbit.target,
    fromEye = new T.Vector3(),
    fromTarget = new T.Vector3(),
    toEye = new T.Vector3(),
    toTarget = new T.Vector3();
  const picks = new T.Raycaster(),
    coords = new T.Vector2();
  let active = 'overview',
    free = false,
    transition = 1,
    last = 0,
    lens = 47,
    startLens = 47,
    disposed = false;
  let w = 0,
    h = 0,
    ratio = 1;
  let level = 53,
    tailLevel = 1.0,
    openings = [0.52, 0.64, 0.4];
  let first = true,
    shadowDirty = true,
    lastLevel = null;
  let inspection = false,
    orbitTime = 0,
    clipDuration = 1.5,
    arcHeight = 0,
    epoch = 0,
    lastShadow = -Infinity;
  let head = 5.5,
    gateFlows = [NaN, NaN, NaN];
  const pivotAxis = new T.Vector3(0, 1, 0),
    tracking = new T.Vector3();
  const hoists = installHoists(scene, {
    url: hoistUrl,
    pickables,
    onReady: () => {
      shadowDirty = true;
      epoch++;
    },
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setView(key, { immediate = false } = {}) {
    if (!(key in views)) return;
    const p = views[key];
    active = key;
    loadMap.setMode(key === 'impact' || key === 'pressure' ? key : null);
    for (const { jet } of water.bays) {
      jet.material.uniforms.surveyGhost.value = Number(key === 'impact');
      jet.material.depthWrite = key !== 'impact';
    }
    inspection = false;
    orbitTime = 0;
    epoch++;
    free = false;
    orbit.enabled = false;
    fromEye.copy(camera.position);
    fromTarget.copy(target);
    toEye.fromArray(p.eye);
    toTarget.fromArray(p.target);
    startLens = lens;
    const dist = fromEye.distanceTo(toEye);
    clipDuration = clamp(0.88 + dist * 0.009, 1.15, 2.95);
    arcHeight = dist > 18 ? Math.min(43, dist * 0.19) : 0;
    transition = immediate || reduced ? 1 : 0;
    if (transition === 1) {
      camera.position.copy(toEye);
      target.copy(toTarget);
      lens = p.lens;
    }
  }
  function setInspection(key) {
    if (!(key in views)) return;
    setView(key);
    inspection = true;
  }
  let resetFlow = true,
    hydraulicClock = -1;
  function setHydrology(next = {}) {
    if (Number.isFinite(next.time)) {
      resetFlow ||=
        next.time < hydraulicClock ||
        (next.time === 0 &&
          Number.isFinite(next.level) &&
          Math.abs(next.level - SITE_DATUM - level) > 0.01);
      hydraulicClock = next.time;
    }
    if (Number.isFinite(next.head)) head = next.head;
    if (Array.isArray(next.gateFlows)) for (let i = 0; i < 3; i++) gateFlows[i] = next.gateFlows[i];
    if (Number.isFinite(next.level)) level = next.level - SITE_DATUM;
    if (Number.isFinite(next.tail)) tailLevel = next.tail - SITE_DATUM;
    if (Array.isArray(next.gateOpenings)) {
      for (let i = 0; i < 3; i++)
        if (Number.isFinite(next.gateOpenings[i])) {
          const value = clamp(next.gateOpenings[i], 0, 1);
          if (Math.abs(openings[i] - value) > 0.0001) shadowDirty = true;
          openings[i] = value;
        }
    }
  }
  function setFree(val) {
    inspection = false;
    if (val === free) return;
    free = Boolean(val);
    orbit.enabled = free;
    if (free) {
      transition = 1;
      camera.lookAt(target);
      orbit.update();
    } else setView(active);
  }
  let down;
  function pointerDown(event) {
    down = { x: event.clientX, y: event.clientY };
  }
  function pointerUp(event) {
    if (!onSelect || !down || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5)
      return;
    const r = renderer.domElement.getBoundingClientRect();
    coords.set(
      ((event.clientX - r.left) / r.width) * 2 - 1,
      1 - ((event.clientY - r.top) / r.height) * 2,
    );
    picks.setFromCamera(coords, camera);
    if (active === 'impact' || active === 'pressure') {
      const hit = loadMap.pick(picks, pickables);
      if (hit) onLoadProbe?.(...hit);
      return;
    }
    const hit = picks.intersectObjects(pickables, true)[0];
    if (!hit) return;
    let node = hit.object;
    while (node && !node.userData.select) node = node.parent;
    if (node?.userData.select) onSelect(node.userData.select);
  }
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointerup', pointerUp);
  const impactCentre = new T.Vector3(-4, 3, 58);
  let nearVolume = false;
  function render(seconds = 0) {
    if (disposed) return;
    const now = performance.now(),
      dt = last ? clamp((now - last) / 1000, 0, 0.12) : 0;
    last = now;
    const width = Math.max(1, host.clientWidth),
      height = Math.max(1, host.clientHeight);
    const desired = budget.pixelRatio(now, width, height);
    if (width !== w || height !== h || desired !== ratio) {
      w = width;
      h = height;
      ratio = desired;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    renderer.info.reset();
    if (!free && transition < 1) {
      transition = Math.min(1, transition + dt / clipDuration);
      const a = transition ** 3 * (10 + transition * (6 * transition - 15));
      camera.position.lerpVectors(fromEye, toEye, a);
      camera.position.y += Math.sin(Math.PI * a) * arcHeight;
      camera.position.y = Math.max(
        camera.position.y,
        elevation(camera.position.x, camera.position.z) + 2.4,
      );
      target.lerpVectors(fromTarget, toTarget, a);
      lens = T.MathUtils.lerp(startLens, views[active].lens, a);
    }
    if (inspection && !free && transition === 1 && !reduced) {
      orbitTime += dt;
      const phase = Math.min(1, orbitTime / 6.3);
      const pan = phase * phase * (3 - 2 * phase);
      tracking
        .copy(toEye)
        .sub(toTarget)
        .applyAxisAngle(pivotAxis, 0.19 * pan);
      camera.position.copy(toTarget).add(tracking);
      camera.position.y += pan * Math.min(2.1, tracking.length() * 0.02);
    }
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(T.MathUtils.degToRad(lens * 0.5)) * Math.max(1, 1.21 / camera.aspect)),
    );
    camera.updateProjectionMatrix();
    if (free) {
      orbit.update(dt);
      const minimum = elevation(camera.position.x, camera.position.z) + 2.3;
      if (camera.position.y < minimum) {
        camera.position.y = minimum;
        camera.lookAt(target);
      }
    } else camera.lookAt(target);
    hoists.update(openings);
    waterline.value = level;
    lake.position.y = level;
    updateBuoy(level, seconds);
    tail.position.y = tailLevel;
    lake.userData.skipReflection =
      !free && transition === 1 && ['stilling', 'powerhouse'].includes(active);
    tail.userData.skipReflection =
      !free && transition === 1 && ['reservoir', 'hoist'].includes(active);
    lake.userData.epoch = tail.userData.epoch = epoch;
    for (const [i, gate] of gateGroups.entries()) gate.rotation.x = gateRotation(openings[i]);
    nearVolume = camera.position.distanceToSquared(impactCentre) < (nearVolume ? 114 : 100) ** 2;
    const analysis = active === 'impact' || active === 'pressure';
    water.update(seconds, head, openings, gateFlows, h * ratio, resetFlow, nearVolume && !analysis);
    lake.visible = active !== 'pressure';
    tail.material.uniforms.flatSurvey.value = Number(active === 'impact');
    if (analysis) {
      for (const { jet, roller, spray } of water.bays) {
        roller.visible = spray.visible = false;
        if (active === 'pressure') jet.visible = false;
      }
      loadMap.update(water.impacts, openings, level, tailLevel);
    }
    resetFlow = false;
    // The static ridge and concrete receive one shadow render per gate change.
    if (
      first ||
      (now - lastShadow > 230 &&
        (shadowDirty || lastLevel === null || Math.abs(level - lastLevel) > 0.3))
    ) {
      lastShadow = now;
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
      lastLevel = level;
    }
    first = false;

    // Keep analytical colours and vector glyphs out of the reusable environment probe.
    if (analysis) loadMap.setDisplayed(false);
    try {
      optics.capture(
        now,
        w * ratio,
        h * ratio,
        epoch,
        free || transition < 1 || active !== 'hoist',
      );
    } finally {
      if (analysis) loadMap.setDisplayed(true);
    }
    renderer.render(scene, camera);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    hoists.dispose();
    canvas.removeEventListener('pointerdown', pointerDown);
    canvas.removeEventListener('pointerup', pointerUp);
    orbit.dispose();
    loadMap.dispose();
    const meshes = new Set(),
      materials = new Set(),
      maps = new Set();
    scene.traverse((node) => {
      if (node.geometry) meshes.add(node.geometry);
      if (node.material)
        for (const mat of [].concat(node.material)) {
          materials.add(mat);
          if (mat.map) maps.add(mat.map);
        }
      if (node.isInstancedMesh) node.dispose();
    });
    optics.dispose();
    water.dispose();
    sun.shadow.dispose();
    maps.forEach((tex) => tex.dispose());
    meshes.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
    canvas.remove();
    renderer.forceContextLoss();
  }
  setView('overview', { immediate: true });
  return {
    setView,
    setFree,
    setInspection,
    setHydrology,
    loadMap,
    render,
    dispose,
    getStats: () => {
      const { calls, triangles, points } = renderer.info.render;
      return { calls, triangles, points, pixelRatio: ratio };
    },
  };
}

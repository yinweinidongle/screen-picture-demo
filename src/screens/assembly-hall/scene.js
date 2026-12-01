import { PITCH, CYCLE_SECONDS, transferFraction } from './cadence.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { buildWeldBranch } from './weldBranch.js';
import { buildHall } from './hall.js';
import { buildRobotics } from './robotics.js';
import { loadVehicleAssets } from './vehicles.js';
import { buildProduction } from './production.js';
import { shots } from './shots.js';
import { workshopOptics, windowShadows, epoxyReflection } from './optics.js';

const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const vec = (xyz) => new THREE.Vector3(...xyz);
const curves = shots.map((shot) => ({
  eye: new THREE.CatmullRomCurve3(shot.eye.map(vec)),
  look: new THREE.CatmullRomCurve3(shot.look.map(vec)),
}));
const viewEye = new THREE.Vector3(),
  viewLook = new THREE.Vector3();

function prepareShadows(scene, renderer) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const key = new THREE.DirectionalLight(0xffedce, 3.9);
  key.name = 'Clerestory daylight';
  key.position.set(-11.5, 8.4, -21);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -21,
    right: 21,
    top: 11,
    bottom: -11,
    near: 0.25,
    far: 62,
  });
  key.shadow.mapSize.set(2048, 1024);
  key.shadow.bias = -0.00017;
  key.shadow.normalBias = 0.021;
  key.shadow.radius = 2.2;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xd3e4ff, 0.61);
  rim.name = 'North window fill';
  rim.position.set(3, 5, 7);
  scene.add(rim);
  const sky = new THREE.HemisphereLight(0xc5d9ed, 0x706a62, 0.22);
  sky.name = 'Workshop sky fill';
  scene.add(sky);
  RectAreaLightUniformsLib.init();
  for (const [z, y, width, height, power, color] of [
    [3.6, 5.9, 36, 0.42, 11.2, 0xf5f7ff],
    [-3.8, 4.85, 36, 0.24, 14, 0xffeed5],
  ]) {
    const strip = new THREE.RectAreaLight(color, power, width, height);
    strip.position.set(0, y, z);
    strip.lookAt(0, 1.15, 0);
    strip.name = 'Assembly line strip softbox';
    scene.add(strip);
  }
}

function contactMaterial() {
  const mat = new THREE.ShaderMaterial({
    name: 'Soft contact occlusion',
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;void main(){
      vec2 p=abs(vUv*2.-1.);
      float d=pow(pow(p.x,3.)+pow(p.y,3.),1./3.);
      gl_FragColor=vec4(.041,.048,.052,.39*(1.-smoothstep(.15,1.,d)));
      #include <colorspace_fragment>
    }`,
  });
  return mat;
}

export async function createWorkshop(host, urls, signal) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  try {
    return await assembleWorkshop(host, urls, signal, renderer);
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
    throw error;
  }
}

async function assembleWorkshop(host, urls, signal, renderer) {
  const [assets, environment] = await Promise.all([
    loadVehicleAssets(urls, signal),
    fetch(urls.environment, { signal })
      .then(async (response) => {
        if (!response.ok) return null;
        const data = new HDRLoader().parse(await response.arrayBuffer());
        const map = new THREE.DataTexture(
          data.data,
          data.width,
          data.height,
          THREE.RGBAFormat,
          data.type,
        );
        map.flipY = true;
        map.minFilter = THREE.LinearFilter;
        map.magFilter = THREE.LinearFilter;
        map.colorSpace = THREE.LinearSRGBColorSpace;
        map.needsUpdate = true;
        return map;
      })
      .catch(() => null),
  ]);
  signal.throwIfAborted();

  host.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '实时三维汽车装配线');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.93;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.name = 'WERKRAUM · automotive assembly hall';
  scene.background = new THREE.Color(0xa7b4b8);
  scene.fog = new THREE.FogExp2(0x93a3af, 0.019);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.035, 105);
  camera.name = 'Production camera';
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enabled = false;
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.091;
  orbit.minDistance = 1.0;
  orbit.maxDistance = 15;
  orbit.maxPolarAngle = 1.51;
  orbit.rotateSpeed = 0.62;
  orbit.zoomSpeed = 0.8;
  orbit.panSpeed = 0.56;
  const hall = buildHall(scene);
  prepareShadows(scene, renderer);
  windowShadows(scene);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let roomMap;
  if (environment) {
    environment.mapping = THREE.EquirectangularReflectionMapping;
    roomMap = pmrem.fromEquirectangular(environment);
    environment.dispose();
  } else {
    const room = new RoomEnvironment();
    roomMap = pmrem.fromScene(room);
    room.dispose();
  }
  scene.environment = roomMap.texture;
  scene.environmentIntensity = 0.57;
  // Capture the actual overhead lights, glazing and rails for paint and tool reflections.
  const cubeTarget = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  const probe = new THREE.CubeCamera(0.16, 85, cubeTarget);
  probe.position.set(0.1, 1.95, 0.42);
  probe.update(renderer, scene);
  const reflected = pmrem.fromCubemap(cubeTarget.texture);
  cubeTarget.dispose();
  pmrem.dispose();
  const robotics = buildRobotics(scene);
  const contact = contactMaterial();
  const pad = new THREE.PlaneGeometry(1, 1);
  function contactPatch(parent, width, depth) {
    const m = new THREE.Mesh(pad, contact);
    m.name = 'Ground contact';
    m.scale.set(width, depth, 1);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.012;
    parent.add(m);
    return m;
  }
  for (const arm of robotics.arms) contactPatch(arm.root, 1.65, 1.6);
  const production = buildProduction({
    scene,
    hall,
    robotics,
    assets,
    contactPatch,
    reflection: reflected.texture,
  });

  const updateWeld = buildWeldBranch(scene, hall, assets, contactPatch);
  const floorReflection = epoxyReflection(scene, Reflector, false);
  const optics = workshopOptics(renderer, scene, camera);
  // Broad reflected window light for the interior camera. Its rectangular
  // footprint keeps highlights off the center display while lifting the seats.
  const cabinBounce = new THREE.RectAreaLight(0xfff0da, 0, 1.25, 0.72);
  cabinBounce.name = 'Cockpit bounce card';
  scene.add(cabinBounce);
  function meterCabin(index) {
    const interior = shots[index].key === 'cabin';
    renderer.toneMappingExposure = interior ? 1.12 : 0.93;
    cabinBounce.intensity = interior ? 4.5 : 0;
    if (interior) {
      const travel =
        PITCH *
        transferFraction(
          THREE.MathUtils.euclideanModulo(productionTime, CYCLE_SECONDS) / CYCLE_SECONDS,
        );
      cabinBounce.position.set(9.12 + travel, 2.4, -0.42);
      cabinBounce.lookAt(9.49 + travel, 1.65, 0.13);
    }
  }
  let dirty = true;
  orbit.addEventListener('change', () => {
    dirty = true;
  });
  let cameraTime = -1,
    productionTime = 0,
    mode = 'auto',
    density = 1,
    currentShot = 0,
    currentU = 0,
    free = false;
  const viewTarget = new THREE.Vector3();
  function updateProduction(t) {
    dirty = true;
    productionTime = t;
    updateWeld(t);
    return production.update(t);
  }
  function frameLens(lens) {
    // Keep the main subject inside portrait and panoramic viewfinders.
    return THREE.MathUtils.radToDeg(
      2 *
        Math.atan(
          Math.tan(THREE.MathUtils.degToRad(lens * 0.5)) *
            Math.max(1, (camera.aspect < 0.85 ? 1.48 : 1.64) / camera.aspect),
        ),
    );
  }
  function shotPose(index, u) {
    const curve = curves[index];
    curve.eye.getPoint(u, viewEye);
    curve.look.getPoint(u, viewLook);
    if (shots[index].track) {
      const transfer =
        PITCH *
        transferFraction(
          THREE.MathUtils.euclideanModulo(productionTime, CYCLE_SECONDS) / CYCLE_SECONDS,
        );
      viewEye.x += transfer;
      viewLook.x += transfer;
    }
  }
  function setShot(index, u = 0) {
    dirty = true;
    blend = 1;
    cameraTime = productionTime;
    currentShot = index;
    currentU = clamp(u, 0, 1);
    meterCabin(index);
    shotPose(index, currentU);
    camera.position.copy(viewEye);
    viewTarget.copy(viewLook);
    camera.fov = frameLens(shots[index].lens);
    camera.updateProjectionMatrix();
    camera.lookAt(viewTarget);
    camera.updateMatrixWorld();
    orbit.target.copy(viewTarget);
  }
  const startEye = new THREE.Vector3(),
    startLook = new THREE.Vector3();
  let blend = 1,
    startFov = 36;
  function transition(index, u = 0) {
    if (currentShot !== index) {
      setShot(index, u);
      blend = 1;
      return;
    }
    startEye.copy(camera.position);
    startLook.copy(viewTarget);
    startFov = camera.fov;
    currentShot = index;
    currentU = u;
    blend = 0;
  }
  function cameraStep(index, u, dt) {
    if (free) {
      orbit.update(dt);
      orbit.target.x = clamp(orbit.target.x, -30, 30);
      orbit.target.z = clamp(orbit.target.z, -12.5, 13.5);
      orbit.target.y = clamp(orbit.target.y, 0.2, 7.5);
      const p = camera.position;
      p.x = clamp(p.x, -35.7, 35.7);
      p.z = clamp(p.z, -15.8, 16.7);
      p.y = clamp(p.y, 0.22, 9.1);
      viewTarget.copy(orbit.target);
      camera.lookAt(viewTarget);
      return;
    }
    if (
      currentShot === index &&
      currentU === u &&
      blend === 1 &&
      (!shots[index].track || cameraTime === productionTime)
    )
      return;
    cameraTime = productionTime;
    if (currentShot !== index) transition(index, u);
    dirty = true;
    currentU = u;
    meterCabin(index);
    shotPose(index, u);
    blend = Math.min(1, blend + dt / 1.55);
    const s = smooth(0, 1, blend);
    camera.position.lerpVectors(startEye, viewEye, s);
    // Move between cells on the aisle side of every robot pedestal.
    camera.position.z += Math.sin(Math.PI * s) * Math.min(2.8, startEye.distanceTo(viewEye) * 0.21);
    camera.position.y += Math.sin(Math.PI * s) * 0.28;
    viewTarget.lerpVectors(startLook, viewLook, s);
    camera.lookAt(viewTarget);
    camera.fov = THREE.MathUtils.lerp(startFov, frameLens(shots[index].lens), s);
    camera.updateProjectionMatrix();
    orbit.target.copy(viewTarget);
  }
  function setFree(value) {
    free = value;
    orbit.enabled = value;
    if (value) {
      orbit.target.copy(viewTarget);
      orbit.update();
    } else transition(currentShot, currentU);
  }
  function resize() {
    dirty = true;
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    if (w / h < 0.85) camera.setViewOffset(w, h, 0, Math.round(h * 0.085), w, h);
    else camera.clearViewOffset();
    camera.fov = frameLens(shots[currentShot].lens);
    camera.updateProjectionMatrix();
    const budget = mode === 'eco' ? 780000 : 1750000;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(budget / (w * h)), density);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    optics.resize(w, h, renderer.getPixelRatio());
  }
  function setQuality(next) {
    mode = next;
    density = Math.min(devicePixelRatio, 2);
    floorReflection.visible = mode !== 'eco';
    renderer.shadowMap.enabled = true;
    resize();
  }
  function adapt(fps) {
    if (mode === 'auto' && fps > 0) {
      const next = clamp(
        density + (fps < 23 ? -0.13 : fps > 50 ? 0.07 : 0),
        0.56,
        Math.min(devicePixelRatio, 1.6),
      );
      if (Math.abs(density - next) > 0.03) {
        density = next;
        resize();
      }
    }
  }
  function render() {
    if (mode === 'eco') renderer.render(scene, camera);
    else optics.render();
    dirty = false;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const context = renderer.getContext();
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  const software =
    debug &&
    /swiftshader|llvmpipe|software/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  setQuality(
    window.parent !== window ||
      (software && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      ? 'eco'
      : 'auto',
  );
  function dispose() {
    observer.disconnect();
    orbit.dispose();
    optics.dispose();
    floorReflection.dispose();
    const geometries = new Set(),
      materials = new Set(),
      textures = new Set();
    scene.traverse((node) => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) for (const mat of [].concat(node.material)) materials.add(mat);
      node.shadow?.dispose();
    });
    for (const mat of materials) {
      for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value);
      mat.dispose();
    }
    for (const texture of textures) {
      texture.dispose();
      texture.image?.close?.();
    }
    for (const geometry of geometries) geometry.dispose();
    roomMap.dispose();
    reflected.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    renderer.forceContextLoss();
  }
  return {
    hall,
    robotics,
    get paint() {
      return updateWeld.paint;
    },
    get doorCell() {
      return production.doorCell;
    },
    updateProduction,
    setShot,
    transition,
    cameraStep,
    setFree,
    adapt,
    render,
    dispose,
    get needsRender() {
      return dirty;
    },
  };
}

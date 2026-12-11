import * as T from 'three';
import { makeOptics } from './optics.js';
import { makeVehicle } from './vehicle.js';
import { makePorts } from './ports.js';
import { createHorizon } from './horizon.js';
import { createExhaust } from './exhaust.js';
import { clamp, pulse, smooth } from './mission.js';
import { release } from './geometry.js';

// Time, azimuth, camera elevation, distance, subject height, vertical FOV, roll.
// Sample a C1 curve so a seek renders exactly the same pose as a continuous pass.
const shots = [
  [0, -0.43, -0.235, 119, 30, 46, 0],
  [3, -0.32, -0.265, 110, 29, 48, 0],
  [7.5, -0.115, -0.33, 117, 24, 49, -0.01],
  [10, 0.11, -0.46, 121, 21, 48, -0.032],
  [14.7, 0.86, -0.71, 60, 9, 43, -0.34],
  [17, 1.02, -0.345, 72, 15, 47, -0.29],
  [20.5, 0.64, 0.33, 130, 29, 47, -0.07],
  [24, 0.23, 0.465, 138, 29, 45, 0.085],
  [29, -0.4, 0.21, 119, 26, 43, 0.148],
  [33.5, -0.85, 0.054, 117, 24, 38, 0.037],
  [36.2, -0.73, 0.127, 98, 25, 36, -0.08],
  [39.3, -0.36, 0.21, 104, 27.5, 35, 0],
  [42.5, -0.13, 0.33, 122, 29, 43, -0.032],
  [46.5, 0.27, 0.33, 108, 22, 47, 0.16],
  [50, 0.78, 0.18, 89, 21, 43, 0.32],
  [55, 1.134, 0.028, 63, 20, 41, 0.23],
  [60, 0.68, 0.31, 72, 21, 44, 0.052],
  [65, 0.22, 0.178, 96, 20, 43, -0.14],
  [69, -0.28, -0.011, 106, 19, 42, -0.21],
  [74, -0.82, 0.125, 117, 24, 43, -0.147],
  [79, -0.94, 0.53, 116, 24, 43, -0.085],
  [83, -0.55, 0.82, 123, 20, 44, 0.03],
  [87, -0.01, 1.03, 101, 13, 49, 0.085],
  [91.2, 0.56, 1.065, 83, 8, 55, 0.115],
  [95.3, 0.98, 0.762, 94, 12, 53, 0.043],
  [99.5, 0.75, 0.23, 117, 17.5, 42, 0],
  [102.4, 0.32, 0.03, 124, 17.5, 37, 0],
  [108, -0.14, 0.124, 157, 14.7, 36, 0],
];
function shotAt(t, output) {
  let i = 1;
  while (i < shots.length - 1 && shots[i][0] < t) i++;
  const a = shots[i - 1],
    b = shots[i],
    before = shots[Math.max(0, i - 2)],
    after = shots[Math.min(shots.length - 1, i + 1)];
  const span = b[0] - a[0],
    u = clamp((t - a[0]) / span);
  for (let j = 1; j <= output.length; j++) {
    const m = ((b[j] - before[j]) * span) / (b[0] - before[0]);
    const n = ((after[j] - a[j]) * span) / (after[0] - a[0]);
    output[j - 1] = a[j] + smooth(0, 1, u) * (b[j] - a[j]) + u * (1 - u) * ((1 - u) * m - u * n);
  }
}
function makeCameraRig(camera) {
  let focus = 0,
    manual = 0,
    onboard = 0;
  const shot = new Float32Array(6);
  const target = new T.Vector3(),
    eye = new T.Vector3(),
    sideAxis = new T.Vector3(),
    mount = new T.Vector3(),
    sight = new T.Vector3();
  const free = { yaw: 0, tilt: 0, zoom: 1 },
    drag = { ...free };
  const reset = () => Object.assign(drag, { yaw: 0, tilt: 0, zoom: 1 });
  function update(state, mode, dt, snap, aspect, reduced) {
    const { t, throttle } = state;
    const ease = snap || reduced ? 1 : 1 - Math.exp(-dt * 5.5);
    focus += ((mode === 'detail' ? 1 : 0) - focus) * ease;
    manual += ((mode === 'orbit' ? 1 : 0) - manual) * ease;
    onboard += ((mode === 'onboard' ? 1 : 0) - onboard) * ease;
    const damp = snap || reduced ? 1 : 1 - Math.exp(-dt * 11);
    for (const key of ['yaw', 'tilt', 'zoom']) free[key] += (drag[key] - free[key]) * damp;
    shotAt(t, shot);
    const [yaw, tilt, dist, trackY, fov, bank] = shot;
    const portrait = 1 - smooth(0.56, 1.04, aspect);
    const stageWide = pulse(20, 31, 75, 85, t);
    // The tracking pivot is on the booster. Frame both stages between the
    // instrument columns while the stack rotates toward the horizon.
    const both = pulse(18, 29, 41.5, 48, t);
    const inspect = pulse(34, 38, 41.7, 46, t);
    const nozzle = pulse(48, 54.6, 56.1, 63, t);
    const close = pulse(32, 37.2, 39.85, 45, t);
    const overfly = pulse(9, 12.4, 17, 20.3, t);
    const clearance = clamp(
      (1.1 + 0.26 * both + 0.27 * inspect) / aspect - 1,
      0,
      0.83 + 0.57 * inspect,
    );
    const side = 1 + Math.max(portrait * 0.79, clearance) * stageWide + 0.51 * portrait * overfly;
    const lens = T.MathUtils.lerp(fov + portrait * 5, 34, focus);
    const az = yaw + manual * free.yaw + focus * (0.51 + 0.11 * Math.sin(t * 0.21));
    const el = clamp(
      tilt +
        manual * free.tilt +
        focus * (0.12 * Math.sin(t * 0.18) - 0.15 + 0.43 * smooth(87, 95, t)),
      -1.1,
      1.25,
    );
    const detailDistance = 66 + 12 * stageWide - 41 * close - 60 * nozzle;
    const range =
      T.MathUtils.lerp(dist * side, detailDistance, focus) * T.MathUtils.lerp(1, free.zoom, manual);
    const inspectHeight = T.MathUtils.lerp(
      6 + 29 * pulse(9, 18, 48, 60, t) + 6 * pulse(62, 68, 76, 84, t),
      1.4,
      nozzle,
    );
    target.set(0, trackY, 0).lerp(
      eye
        .copy(state.axis)
        .multiplyScalar(inspectHeight - 22)
        .addScaledVector(T.Object3D.DEFAULT_UP, 22),
      focus,
    );
    // Shift the tracking point to the interstage as the camera closes in.
    const lead = 10.4 * both + 5.82 * inspect + 6 * pulse(39, 42.35, 43, 46, t);
    target.x += lead * (1 - focus) + 4.2 * inspect * focus;
    target.y += (3.5 * inspect - 1.8 * both + 13 * overfly * portrait) * (1 - focus);
    const pan =
      ((1 - focus) * (1 - manual) * overfly * 0.055 +
        focus * (0.049 + 0.025 * overfly) * (1 - nozzle)) *
      (1 - portrait) *
      range;
    target.x += pan * Math.cos(az);
    target.z -= pan * Math.sin(az);
    eye
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(range)
      .add(target);
    // The downward camera rides on the first stage. Both its outward axis
    // and horizon rotate with the vehicle during separation and the flip.
    if (onboard > 0.00001) {
      const axis = state.axis;
      sideAxis.set(axis.y, -axis.x, 0);
      mount.copy(axis).multiplyScalar(14.5);
      mount.y += 22;
      mount.z = 3.56;
      sight
        .copy(axis)
        .multiplyScalar(-25)
        .addScaledVector(sideAxis, 12.9 - 8.2 * portrait);
      sight.y += 22;
      sight.z = -3.2;
      eye.lerp(mount, onboard);
      target.lerp(sight, onboard);
    }
    camera.up.set(0, 1 - onboard, -onboard).normalize();
    eye.y = Math.max(eye.y, -state.height + (t < 37 ? -3.5 : 1.1));
    const jitter =
      reduced || mode !== 'track' ? 0 : throttle * (0.026 + 0.058 * (1 - smooth(3, 13, t)));
    eye.x += jitter * Math.sin(t * 28.1);
    eye.y += jitter * 0.75 * Math.sin(t * 37.3);
    camera.position.copy(eye);
    camera.fov = T.MathUtils.lerp(lens, 69, onboard);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    camera.rotateZ(
      bank * (1 - 0.8 * portrait * overfly) * (1 - manual) * (1 - focus * 0.6) * (1 - onboard) -
        0.22 * onboard,
    );
    camera.updateMatrixWorld();
    return (
      Math.abs(onboard - Number(mode === 'onboard')) > 0.0001 ||
      Math.abs(focus - Number(mode === 'detail')) > 0.0001 ||
      Math.abs(manual - Number(mode === 'orbit')) > 0.0001 ||
      Math.abs(free.yaw - drag.yaw) +
        Math.abs(free.tilt - drag.tilt) +
        Math.abs(free.zoom - drag.zoom) >
        0.0003
    );
  }
  return { update, reset, drag };
}
export function createScene(host, urls, debug, invalidate) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    powerPreference: 'high-performance',
    alpha: true,
  });
  if (!gl) throw new Error('当前设备不支持 WebGL 2');
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    info && /swiftshader|software|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.setAttribute('aria-label', '猎鹰九号运载火箭三维飞行场景');
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.35, 3600);
  const sun = new T.DirectionalLight(0xffe2c5, 3.65);
  sun.position.set(41, 7, 19);
  const rim = new T.DirectionalLight(0x87caff, 2.25);
  rim.position.set(-24, 19, -7);
  const ambient = new T.HemisphereLight(0xc6ddff, 0x817774, 1.14);
  scene.add(sun, rim, ambient);
  const loader = new T.TextureLoader();
  const texture = (url) =>
    loader.load(url, invalidate, undefined, () => {
      host.dataset.missing = 'true';
      invalidate();
    });
  const sky = createHorizon(
    scene,
    texture(urls.dawn),
    texture(urls.orbit),
    texture(urls.sunrise),
    texture(urls.cloudsea),
  );
  const vehicle = makeVehicle(scene);
  const port = makePorts(scene);
  const plume = createExhaust(scene, vehicle, texture(urls.steam), debug);
  const rig = makeCameraRig(camera);
  renderer.info.autoReset = false;
  const optics =
    software || debug === 'baseline' || window.parent !== window ? null : makeOptics(renderer);
  const viewport = new T.Vector2();
  let quality = 1,
    slow = 0,
    fast = 0;
  function render(state, mode, dt, snap, reduced) {
    const w = host.clientWidth || 1,
      h = host.clientHeight || 1;
    if (!snap && dt > 0.036) {
      slow++;
      fast = 0;
    } else if (!snap && dt < 0.02) {
      fast++;
      slow = Math.max(0, slow - 1);
    }
    if (slow >= 10) {
      quality = Math.max(0.66, quality - 0.11);
      slow = 0;
    }
    if (fast >= 145) {
      quality = Math.min(1, quality + 0.055);
      fast = 0;
    }
    const cap = software ? 650000 : window.parent === window ? 2850000 : 860000;
    const scale = Math.min(devicePixelRatio, 1.75, Math.sqrt(cap / (w * h))) * quality;
    const pw = Math.round(w * scale),
      ph = Math.round(h * scale);
    renderer.getSize(viewport);
    if (viewport.x !== pw || viewport.y !== ph) renderer.setSize(pw, ph, false);
    vehicle.update(state);
    const moving = rig.update({ ...state, axis: vehicle.axis }, mode, dt, snap, w / h, reduced);
    const space = smooth(5700, 41000, state.height);
    sun.intensity = 4.15 + space * 1.6;
    sun.position.set(34, 8 + space * 12, -39 + space * 22);
    ambient.intensity = 0.97 - space * 0.55;
    rim.intensity = 1.9 + space * 0.15;
    const landing = smooth(78, 91, state.t);
    rim.position.set(-30 + landing * 13, 14 + landing * 14, 16 + landing * 14);
    rim.intensity += landing * 0.83;
    sun.color.setRGB(1, 0.6 + 0.2 * space, 0.3 + 0.29 * space);
    sky(state, port(state));
    plume(state, camera);
    renderer.info.reset();
    renderer.render(scene, camera);
    optics?.render(state, vehicle, camera, pw, ph);
    if (debug) {
      const { calls, triangles } = renderer.info.render;
      host.dataset.draws = String(calls);
      host.dataset.triangles = String(triangles);
      host.dataset.buffer = pw + 'x' + ph;
    }
    return moving;
  }
  return {
    render,
    reset: rig.reset,
    drag: rig.drag,
    dispose() {
      optics?.dispose();
      release(scene);
      renderer.dispose();
      renderer.domElement.remove();
      if (!gl.isContextLost()) renderer.forceContextLoss();
    },
  };
}

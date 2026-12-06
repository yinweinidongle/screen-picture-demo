import * as T from 'three';
import { GATES, chute } from './structures.js';
import { BAY_WIDTH, FULL_LIFT, SILL_Y } from './site.js';
import { createPool } from './pool-water.js';
import { createSpillwaySheet, createBucketJet } from './spillway-water.js';
import { createHydraulicJump, loadPlungeAtlases } from './plunge-surface.js';
import { setVolumeFrame } from './plunge-volume.js';
import { createSpray } from './impact-water.js';
import { setJumpScale } from './basin-waves.js';
import { createFoamTransport } from './foam-transport.js';
import { createBasinFlow } from './basin-flow.js';
import { createDischargeHistory } from './water-fields.js';

const gravity = 9.81;
const [lipY, lipZ] = chute(1);
const lipSlope = (lipY - chute(0.9999)[0]) / (lipZ - chute(0.9999)[1]);
const bed = [];
let previousPoint = chute(0);
for (let i = 1; i <= 32; i++) {
  const point = chute(i / 32);
  bed.push({
    ds: Math.hypot(point[1] - previousPoint[1], point[0] - previousPoint[0]),
    drop: SILL_Y - (point[0] + previousPoint[0]) / 2,
  });
  previousPoint = point;
}

// Integrate parcel travel over the actual profile. The toe receives the gate's
// discharge several seconds later, then throws the aerated jet into the pool.
function transitSeconds(speed) {
  let seconds = 0;
  for (const { ds, drop } of bed) seconds += ds / Math.sqrt(speed * speed + 2 * gravity * drop);
  return seconds;
}
function throttleReflections(water, excluded) {
  const savedVisibility = [];
  const paint = water.onBeforeRender;
  let lastFrame = -Infinity,
    epoch = -1;
  const lastEye = new T.Vector3(1e6, 0, 0),
    lastRotation = new T.Quaternion();
  water.onBeforeRender = function (renderer, scene, camera) {
    if (water.userData.skipReflection) return;
    const now = performance.now(),
      generation = water.userData.epoch || 0;
    const moving =
      lastEye.distanceToSquared(camera.position) > 0.06 ||
      lastRotation.angleTo(camera.quaternion) > 0.0011;
    if (epoch === generation && now - lastFrame < (moving ? 54 : 160)) return;
    lastFrame = now;
    epoch = generation;
    lastEye.copy(camera.position);
    lastRotation.copy(camera.quaternion);
    for (let i = 0; i < excluded.length; i++) {
      savedVisibility[i] = excluded[i].visible;
      excluded[i].visible = false;
    }
    try {
      paint.call(this, renderer, scene, camera);
    } finally {
      for (let i = 0; i < excluded.length; i++) excluded[i].visible = savedVisibility[i];
    }
  };
}

export function buildHydraulics(
  scene,
  { renderer, plungeUrl, floodUrl, dropletsUrl, densityUrl, volumeUrl, volumehighUrl },
) {
  const lake = createPool(true),
    tail = createPool(false);
  scene.add(lake, tail);
  const bays = GATES.map((x, i) => {
    const sheet = createSpillwaySheet(x, i),
      jet = createBucketJet(x, i),
      roller = createHydraulicJump(x, i),
      spray = createSpray(x, i);
    spray.material.uniforms.dimension = roller.material.uniforms.dimension;
    sheet.userData.select = 'spillway';
    scene.add(sheet, jet, roller, spray);
    return { sheet, jet, roller, spray, lastWet: -Infinity };
  });
  const plunge = loadPlungeAtlases(
    {
      normal: plungeUrl,
      flood: floodUrl,
      droplets: dropletsUrl,
      density: densityUrl,
      volume: volumeUrl,
      volumehigh: volumehighUrl,
    },
    bays.map((b) => b.roller),
    bays.map((b) => b.spray),
  );
  const surfaces = [
    lake,
    tail,
    ...bays.flatMap(({ sheet, jet, roller, spray }) => [sheet, jet, roller, spray]),
  ];
  const uniforms = surfaces.map((m) => m.material.uniforms);
  const basin = createBasinFlow();
  const tracer = createFoamTransport(renderer, basin.texture);
  const impacts = GATES.map((x) => ({ x, z: lipZ, width: BAY_WIDTH, flow: 0, velocity: 0 }));
  tail.material.uniforms.basinField.value = basin.texture;
  tail.material.uniforms.levelZero.value = tracer.levelZero;
  for (const { jet, roller } of bays) {
    roller.material.uniforms.levelZero.value = tracer.levelZero;
    jet.material.uniforms.levelZero.value = tracer.levelZero;
  }
  throttleReflections(
    lake,
    surfaces.filter((s) => s !== lake),
  );
  throttleReflections(
    tail,
    surfaces.filter((s) => s !== tail),
  );
  const history = createDischargeHistory();
  const historyMap = new T.DataTexture(history.data, history.width, 3);
  historyMap.magFilter = historyMap.minFilter = T.LinearFilter;
  historyMap.needsUpdate = true;
  for (const u of uniforms) u.flowHistory.value = historyMap;
  const inletState = new Float64Array(9),
    atLip = new Float64Array(3),
    atImpact = new Float64Array(3);
  let lastTime = -Infinity;
  function update(seconds, head, openings, flows, viewport, reset, nearVolume) {
    reset ||= seconds < lastTime;
    lastTime = seconds;
    for (const [i, opening] of openings.entries()) {
      const wet = Math.max(0, Math.min(opening, head / FULL_LIFT));
      const area = BAY_WIDTH * wet * FULL_LIFT;
      const estimate = 0.62 * Math.sqrt(2 * gravity * Math.max(0.05, head - wet * FULL_LIFT * 0.5));
      const discharge =
        area > 0 ? Math.max(0, Number.isFinite(flows[i]) ? flows[i] : estimate * area) : 0;
      inletState[i * 3] = discharge;
      inletState[i * 3 + 1] = wet;
      inletState[i * 3 + 2] = T.MathUtils.clamp(
        discharge > 0 ? discharge / area : estimate,
        0.45,
        19.5,
      );
    }
    if (history.update(seconds, inletState, reset)) historyMap.needsUpdate = true;
    for (const u of uniforms) {
      u.historyOffset.value = history.offset;
      u.time.value = seconds;
    }
    for (const [i, bay] of bays.entries()) {
      const { sheet, jet, roller, spray } = bay;
      const transit = transitSeconds(inletState[i * 3 + 2]);
      history.sample(i, transit, atLip);
      const [flow, lift, inlet] = atLip;
      const energy = Math.sqrt(inlet * inlet + 2 * gravity * (SILL_Y - lipY));
      // Bulk jet speed includes entrainment and friction on the concrete apron.
      const bulkSpeed = energy * (0.4 + 0.15 * lift);
      const depth = flow / (BAY_WIDTH * Math.max(0.3, bulkSpeed));
      const crest = lipY + 0.04 + depth;
      const horiz = bulkSpeed / Math.sqrt(1 + lipSlope * lipSlope),
        vertical = horiz * lipSlope;
      const flight =
        (vertical +
          Math.sqrt(
            vertical * vertical +
              2 * gravity * Math.max(0, lipY + 0.04 + depth * 0.38 - tail.position.y),
          )) /
        gravity;
      const reach = horiz * flight,
        age = transit + flight;
      history.sample(i, age, atImpact);
      const fallSpeed = Math.max(0, gravity * flight - vertical);
      const impactSpeed = Math.hypot(fallSpeed, horiz);
      const jetDepth = atImpact[0] / (BAY_WIDTH * Math.max(0.3, impactSpeed));
      const froude =
        atImpact[0] > 0.08 ? impactSpeed / Math.sqrt(gravity * Math.max(0.025, jetDepth)) : 0;
      if (reset) bay.lastWet = -Infinity;
      if (inletState[i * 3] > 0.08) bay.lastWet = seconds;
      const elapsed = seconds - bay.lastWet;
      sheet.visible = elapsed < transit + 0.4;
      jet.visible = elapsed < age + 0.5;
      roller.visible = elapsed < age + 14;
      spray.visible = elapsed < age + 7;
      for (const surface of [sheet, jet]) {
        const u = surface.material.uniforms;
        u.crest.value = crest;
        u.duration.value = flight;
        u.vertical.value = vertical;
        u.reach.value = reach;
        u.inlet.value = inlet;
        u.transit.value = transit;
        u.opening.value = lift;
      }
      for (const effect of [roller, spray]) {
        effect.position.y = tail.position.y - 1;
        effect.position.z = reach;
        const u = effect.material.uniforms;
        for (const [name, value] of [
          ['fallSpeed', fallSpeed],
          ['jetDepth', jetDepth],
          ['froude', froude],
        ])
          if (u[name]) u[name].value = value;
        u.impactAge.value = age;
        u.power.value = Math.min(1, atImpact[0] / 480);
        u.opening.value = atImpact[1];
      }
      setJumpScale(roller.material.uniforms.dimension.value, atImpact[0], jetDepth, froude);
      const volume = roller.userData.volume;
      const wetImpact = atImpact[0] > 0.12 && elapsed < age + 0.5;
      if (nearVolume && wetImpact) {
        plunge.ensureVolume('normal');
        if (atImpact[0] > 290) plunge.ensureVolume('flood');
      }
      volume.visible = Boolean(nearVolume && wetImpact && plunge.volumes.normal);
      roller.material.visible = !volume.visible;
      if (volume.visible)
        setVolumeFrame(
          volume,
          plunge.volumes.normal,
          plunge.volumes.flood,
          seconds,
          i,
          atImpact[0],
          tail.position.y,
          lipZ + reach,
        );
      spray.material.uniforms.viewport.value = viewport;
      const width =
        (BAY_WIDTH - 0.06) *
        T.MathUtils.lerp(0.39, 0.99, T.MathUtils.smoothstep(atImpact[0], 0.8, 36)) *
        (1.09 + 0.11 * atImpact[1]);
      const impact = impacts[i];
      impact.z = lipZ + reach;
      impact.width = width;
      impact.flow = atImpact[0];
      impact.velocity = horiz;
      impact.fallSpeed = fallSpeed;
      for (const plane of [lake, tail]) {
        const u = plane.material.uniforms;
        u.gates.value.setComponent(i, atImpact[1]);
        u.impactAge.value.setComponent(i, age);
        u.impactZ.value.setComponent(i, lipZ + reach);
        u.jetWidth.value.setComponent(i, width);
      }
    }
    basin.update(seconds, impacts, reset);
    tracer.update(seconds, impacts, reset);
    tail.material.uniforms.foamTransport.value = tracer.texture;
    for (const { roller, jet } of bays) {
      roller.material.uniforms.foamTransport.value = tracer.texture;
      jet.material.uniforms.foamTransport.value = tracer.texture;
      jet.material.uniforms.tailBase.value = tail.position.y;
    }
  }
  function dispose() {
    plunge.dispose();
    tracer.dispose();
    basin.dispose();
    historyMap.dispose();
    lake.getRenderTarget().dispose();
    tail.getRenderTarget().dispose();
  }
  return { lake, tail, surfaces, bays, impacts, sheets: bays.map((b) => b.sheet), update, dispose };
}

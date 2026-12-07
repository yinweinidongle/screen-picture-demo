/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { inspectionOptics } from './optics.js';
import { aircraftMirror } from './reflection.js';
import { createDrone } from './drone.js';
import { buildField, packetTexture } from './field.js';
import { plantMargins } from './landscape.js';
import {
  SENSOR_DROP,
  packets,
  ROW_GAP,
  ROWS,
  PANEL_Y,
  TILT,
  LENGTH,
  WIDTH,
  panelX,
} from './mission.js';

import { BEAM_SLOPE, DESCENT, SPREAD, SCAN_PERIOD } from './scan.js';

function scanner(uniforms) {
  const height = 4.9;
  const geometry = new T.ConeGeometry(height * BEAM_SLOPE * 1.22, height, 72, 1, true);
  geometry.translate(0, -height / 2, 0);
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `uniform vec3 sensor;uniform float missionTime;varying vec3 world;
      float opaqueDistance(vec3 origin,vec3 ray){
        float limit=ray.y<-.001?-origin.y/ray.y:100.;
        for(int i=-1;i<=1;i++){
          float row=floor(-sensor.z/${ROW_GAP.toFixed(4)}+.5)+float(i);
          if(row<0. || row>=${ROWS.toFixed(1)})continue;
          float rz=-row*${ROW_GAP.toFixed(4)}, tilt=${Math.tan(TILT).toFixed(6)};
          float den=ray.y+tilt*ray.z;
          if(abs(den)<.0001)continue;
          float t=(${PANEL_Y.toFixed(4)}-origin.y-tilt*(origin.z-rz))/den;
          vec3 hit=origin+t*ray;
          float left=${panelX(0).toFixed(4)}, pitch=${(panelX(1) - panelX(0)).toFixed(4)}, rack=${(panelX(4) - panelX(0)).toFixed(4)};
          float block=clamp(floor((hit.x-left+pitch*.5)/rack),0.,3.);
          float col=clamp(floor((hit.x-left-block*rack)/pitch+.5),0.,3.);
          float cx=left+block*rack+col*pitch;
          if(t>0. && abs(hit.x-cx)<${(WIDTH / 2).toFixed(4)} && abs(hit.z-rz)<${((Math.cos(TILT) * LENGTH) / 2).toFixed(4)})limit=min(limit,t);
        }
        return limit;
      }
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        float limit=opaqueDistance(world,ray);
        float extinction=0.;
        float stepSize=min(limit,5.8)/24.;
        for(int i=0;i<24;i++){
          vec3 p=world+ray*(float(i)+.5)*stepSize;
          float depth=sensor.y-p.y;
          if(depth<=.015 || p.y<0.)continue;
          float radial=length(p.xz-sensor.xz)/(depth*${BEAM_SLOPE.toFixed(3)});
          float core=exp(-2.8*radial*radial);
          float feather=1.-smoothstep(.50,1.18,radial);
          extinction += stepSize*core*feather/(.48+.28*depth);
        }
        float a=1.-exp(-.44*extinction);
        gl_FragColor=vec4(vec3(.59,.87,.78),a);
        #include <colorspace_fragment>
      }`,
  });
  const beam = new T.Mesh(geometry, material);
  beam.renderOrder = 4;
  return beam;
}

export function mountScene(host, resources, invalidate) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    canvas: host,
  });
  const compact = matchMedia('(max-width: 700px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, compact ? 1.15 : 1.6));
  const optics =
    compact || !renderer.extensions.has('EXT_color_buffer_float')
      ? null
      : inspectionOptics(renderer);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  const scene = new T.Scene();
  scene.background = new T.Color(0x9aabae);
  scene.fog = new T.FogExp2(0xa5b5bc, 0.0055);
  const camera = new T.PerspectiveCamera(50, 1, 0.08, 300);
  const uniforms = {
    sensor: { value: new T.Vector3() },
    aircraftMap: { value: null },
    mirrorProjection: { value: new T.Matrix4() },
    mirrorPlane: { value: 1e5 },
    mirrorTexel: { value: new T.Vector2() },
    missionTime: { value: 0 },
    packetTable: { value: packetTexture() },
    latestPacket: { value: 0 },
    scanActive: { value: 1 },
  };
  const beam = scanner(uniforms),
    { drone, rotate } = createDrone();
  scene.add(drone, beam);
  drone.traverse((part) => part.layers.enable(1));
  const mirror = aircraftMirror(renderer, scene, uniforms, compact);
  const pulseGeometry = new T.RingGeometry(0.927, 1.054, 96);
  pulseGeometry.rotateX(-Math.PI / 2);
  const pulses = Array.from({ length: 3 }, () => {
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { strength: { value: 0 } },
      vertexShader: `varying vec2 ringPos;void main(){ringPos=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 ringPos;uniform float strength;void main(){
        float d=abs(length(ringPos)-1.);
        float core=exp(-d*d/.000075),halo=exp(-d*d/.00070);
        gl_FragColor=vec4(.63,.92,.80,(core+.35*halo)*strength);
        #include <colorspace_fragment>
      }`,
    });
    const pulse = new T.Mesh(pulseGeometry, material);
    pulse.renderOrder = 5;
    scene.add(pulse);
    return pulse;
  });
  const sun = new T.DirectionalLight(0xffebd7, 2.24);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 14,
    bottom: -14,
    near: 1,
    far: 95,
  });
  sun.shadow.normalBias = 0.007;
  sun.shadow.radius = 3.1;
  sun.shadow.bias = -0.000085;
  scene.add(sun, sun.target);
  scene.add(new T.HemisphereLight(0xc5dbef, 0x927f68, 0.27));
  const lamp = new T.PointLight(0xb7ffe6, 1.6, 7);
  scene.add(lamp);
  const manager = new T.LoadingManager();
  let mapsReady = false,
    skyTexture = null,
    probe = null;
  manager.onLoad = () => {
    mapsReady = true;
    redraw();
  };
  for (const obj of scene.children) if (obj.isLight) obj.layers.enable(1);
  const loader = new T.TextureLoader(manager);
  let disposed = false,
    dirty = true;
  function redraw() {
    if (!disposed) {
      dirty = true;
      invalidate();
    }
  }
  const maps = [resources.gravel, resources.normal].map((src) => loader.load(src, redraw));
  buildField(scene, uniforms, maps);
  plantMargins(scene, loader.load(resources.trees, redraw));
  const skyRotation = new T.Euler(0, 3.7, 0);
  const sunlight = new T.Vector3(0.54242, 0.74301, 0.39206).applyEuler(skyRotation).normalize();
  const shadowRight = new T.Vector3(sunlight.z, 0, -sunlight.x).normalize();
  const shadowUp = new T.Vector3().crossVectors(sunlight, shadowRight);

  new HDRLoader()
    .loadAsync(resources.sky)
    .then((sky) => {
      if (disposed) {
        sky.dispose();
        return;
      }
      // The shadow-casting directional light already supplies the solar disc.
      // Bound its radiance in the lighting panorama to avoid adding it twice.
      const pixels = sky.image.data,
        threshold = T.DataUtils.toHalfFloat(9);
      for (let i = 0; i < pixels.length; i += 4) {
        const high = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
        if (high <= threshold) continue;
        const scale = 9 / T.DataUtils.fromHalfFloat(high);
        for (let c = 0; c < 3; c++)
          pixels[i + c] = T.DataUtils.toHalfFloat(T.DataUtils.fromHalfFloat(pixels[i + c]) * scale);
      }
      sky.needsUpdate = true;
      sky.mapping = T.EquirectangularReflectionMapping;
      skyTexture = sky;
      scene.background = sky;
      scene.environment = sky;
      scene.backgroundRotation.copy(skyRotation);
      scene.environmentRotation.copy(skyRotation);
      scene.environmentIntensity = 0.78;
      scene.backgroundIntensity = 0.91;

      redraw();
    })
    .catch(() => {
      host.dataset.sky = 'fallback';
    });
  const focus = new T.Vector3(),
    eye = new T.Vector3();
  const resize = new ResizeObserver(redraw);
  resize.observe(host);
  let lastW = 0,
    lastH = 0,
    lastTime = -1,
    lastMode = '';
  function draw(time, pose, mode, active) {
    if (disposed || (!dirty && lastTime === time && lastMode === mode)) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (w !== lastW || h !== lastH) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      lastW = w;
      lastH = h;
    }
    lastTime = time;
    lastMode = mode;
    dirty = false;
    uniforms.missionTime.value = time;
    uniforms.scanActive.value = Number(active);
    drone.position.set(pose.x, pose.y, pose.z);
    drone.rotation.set(
      0.065 + 0.016 * Math.sin(time * 0.91),
      pose.yaw,
      0.027 * Math.sin(time * 0.64),
      'YXZ',
    );
    rotate(time);
    uniforms.sensor.value.copy(drone.position);
    uniforms.sensor.value.y -= SENSOR_DROP;
    beam.position.copy(uniforms.sensor.value);
    beam.visible = active;
    const latest = Math.min(packets.length - 1, Math.floor(time / SCAN_PERIOD));
    uniforms.latestPacket.value = latest;
    for (let i = 0; i < pulses.length; i++) {
      const pulse = pulses[i],
        packet = packets[latest - i];
      pulse.visible = false;
      if (!active || !packet) continue;
      const depth = (time - packet.time) / (1 / DESCENT + BEAM_SLOPE / SPREAD);
      if (depth <= 0.035 || depth >= packet.y) continue;
      pulse.visible = true;
      pulse.position.set(
        packet.x + (packet.vx * depth) / DESCENT,
        packet.y - depth,
        packet.z + (packet.vz * depth) / DESCENT,
      );
      pulse.scale.setScalar(depth * BEAM_SLOPE);
      pulse.material.uniforms.strength.value = 0.45 * (1 - (0.45 * depth) / packet.y);
    }
    lamp.position.copy(beam.position);
    lamp.intensity = active ? 1.6 : 0;
    const topView = mode === 'overview',
      extent = topView ? 28 : 15;
    const shadowCamera = sun.shadow.camera;
    if (shadowCamera.right !== extent || shadowCamera.top !== extent) {
      Object.assign(shadowCamera, { left: -extent, right: extent, bottom: -extent, top: extent });
      shadowCamera.updateProjectionMatrix();
    }
    const centre = sun.target.position;
    centre.set(topView ? 0 : pose.x, 0, topView ? (-ROW_GAP * (ROWS - 1)) / 2 : pose.z);
    // Snap the light-space origin so thin rails do not shimmer during flight.
    const texel = (2 * extent) / sun.shadow.mapSize.x;
    for (const axis of [shadowRight, shadowUp]) {
      const coordinate = centre.dot(axis);
      centre.addScaledVector(axis, Math.round(coordinate / texel) * texel - coordinate);
    }
    sun.position.copy(sun.target.position).addScaledVector(sunlight, 58);
    if (mode === 'overview') {
      focus.set(0, 0, (-ROW_GAP * (ROWS - 1)) / 2);
      eye.set(8, Math.max(28, 30 / camera.aspect), 13);
    } else {
      const zoom = Math.max(1, 0.98 / camera.aspect);
      eye.set(pose.x + 2.55 * zoom, pose.y + 1.44 * zoom, pose.z + 4.85 * zoom);
      focus.set(pose.x - 0.28, pose.y - 0.99, pose.z - 0.5);
    }
    camera.position.copy(eye);
    camera.lookAt(focus);
    // Capture the installation once. The sky, trees, metal racks and gravel
    // then provide local reflections even on the shaded side of the fuselage.
    if (skyTexture && mapsReady && !probe) {
      const type = renderer.extensions.has('EXT_color_buffer_float')
        ? T.HalfFloatType
        : T.UnsignedByteType;
      probe = new T.WebGLCubeRenderTarget(compact ? 128 : 256, { type });
      const capture = new T.CubeCamera(0.15, 220, probe);
      capture.position.set(0, 2.5, -ROW_GAP * 2.5);
      const moving = [drone, beam, ...pulses],
        visibility = moving.map((obj) => obj.visible);
      moving.forEach((obj) => (obj.visible = false));
      uniforms.scanActive.value = 0;
      uniforms.missionTime.value = -10;
      lamp.intensity = 0;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      capture.update(renderer, scene);
      renderer.shadowMap.autoUpdate = true;
      moving.forEach((obj, i) => (obj.visible = visibility[i]));
      uniforms.scanActive.value = Number(active);
      uniforms.missionTime.value = time;
      lamp.intensity = active ? 1.6 : 0;
      scene.environment = probe.texture;
      scene.environmentRotation.set(0, 0, 0);
      scene.environmentIntensity = 1.06;
      host.dataset.sky = 'ready';
    }
    const reflected = mirror.draw(camera, drone, w, h);
    const shot = optics?.draw(
      scene,
      camera,
      camera.position.distanceTo(drone.position) + 0.5,
      mode === 'follow',
    );
    if (!shot) renderer.render(scene, camera);
    if (!host.dataset.ready) {
      host.dataset.ready = 'true';
      host.dataset.drawCalls = String(
        (shot?.calls ?? renderer.info.render.calls) + reflected.calls,
      );
      host.dataset.triangles = String(
        (shot?.triangles ?? renderer.info.render.triangles) + reflected.triangles,
      );
    }
  }
  return {
    draw,
    dispose() {
      if (disposed) return;
      disposed = true;
      resize.disconnect();
      const geometry = new Set(),
        materials = new Set(),
        textures = new Set(maps);
      scene.traverse((obj) => {
        if (obj.geometry) geometry.add(obj.geometry);
        if (obj.material) materials.add(obj.material);
        if (obj.isInstancedMesh) obj.dispose();
      });
      materials.forEach((m) => {
        for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
        m.dispose();
      });
      geometry.forEach((g) => g.dispose());
      if (skyTexture) textures.add(skyTexture);
      textures.add(uniforms.packetTable.value);
      probe?.dispose();
      textures.forEach((t) => t.dispose());
      optics?.dispose();
      mirror.dispose();
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

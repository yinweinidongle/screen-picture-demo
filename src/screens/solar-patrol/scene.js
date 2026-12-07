/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createDrone } from './drone.js';
import { buildField } from './field.js';
import { plantMargins } from './landscape.js';
import {
  SENSOR_DROP,
  BEAM_SLOPE,
  ROW_GAP,
  ROWS,
  PANEL_Y,
  TILT,
  LENGTH,
  WIDTH,
  panelX,
} from './mission.js';

function scanner(uniforms) {
  const height = 4.9;
  const geometry = new T.ConeGeometry(height * BEAM_SLOPE, height, 72, 1, true);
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
        float glow=0.,rings=0.;
        for(int i=0;i<18;i++){
          float travel=(float(i)+.5)*.19;
          if(travel>=limit)break;
          vec3 p=world+ray*travel;
          float depth=sensor.y-p.y;
          if(depth<=0. || p.y<0.) continue;
          float radial=length(p.xz-sensor.xz)/(depth*${BEAM_SLOPE.toFixed(3)});
          if(radial>=1.)continue;
          float layer=1.-smoothstep(.035,.15,abs(fract(depth/1.55-missionTime*.88)-.5));
          glow+=.082*(.46+.54*pow(1.-radial,1.45))/(.55+.27*depth);
          rings+=.032*layer*smoothstep(.72,.96,radial);
        }
        float a=clamp(glow+rings,0.,.34);
        gl_FragColor=vec4(mix(vec3(.16,.80,.66),vec3(.62,.98,.86),glow),a);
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
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const scene = new T.Scene();
  scene.background = new T.Color(0x9aabae);
  scene.fog = new T.FogExp2(0xb6aba0, 0.008);
  const camera = new T.PerspectiveCamera(50, 1, 0.08, 300);
  const uniforms = {
    sensor: { value: new T.Vector3() },
    missionTime: { value: 0 },
    scanActive: { value: 1 },
  };
  const beam = scanner(uniforms),
    { drone, rotate } = createDrone();
  scene.add(drone, beam);
  const pulseGeometry = new T.RingGeometry(0.987, 1.014, 96);
  pulseGeometry.rotateX(-Math.PI / 2);
  const pulses = Array.from({ length: 3 }, () => {
    const material = new T.MeshBasicMaterial({
      color: 0x9affe0,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    });
    const pulse = new T.Mesh(pulseGeometry, material);
    pulse.renderOrder = 5;
    scene.add(pulse);
    return pulse;
  });
  const sun = new T.DirectionalLight(0xffdeaf, 2.65);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 18,
    bottom: -18,
    near: 1,
    far: 95,
  });
  sun.shadow.normalBias = 0.024;
  sun.shadow.bias = -0.00022;
  scene.add(sun, sun.target);
  scene.add(new T.HemisphereLight(0xd6e5ef, 0x957c5f, 0.7));
  const lamp = new T.PointLight(0xb7ffe6, 1.6, 7);
  scene.add(lamp);
  const loader = new T.TextureLoader();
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
  const skyRotation = new T.Euler(0, Math.PI + 0.16, 0);
  const sunlight = new T.Vector3(0.808, 0.04, 0.588).applyEuler(skyRotation).normalize();
  sunlight.y = 0.19;
  sunlight.normalize();
  new HDRLoader()
    .loadAsync(resources.sky)
    .then((sky) => {
      if (disposed) {
        sky.dispose();
        return;
      }
      sky.mapping = T.EquirectangularReflectionMapping;
      scene.background = sky;
      scene.environment = sky;
      scene.backgroundRotation.copy(skyRotation);
      scene.environmentRotation.copy(skyRotation);
      scene.environmentIntensity = 0.68;
      scene.backgroundIntensity = 0.83;
      host.dataset.sky = 'ready';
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
    for (let i = 0; i < pulses.length; i++) {
      const pulse = pulses[i],
        phase = (time * 0.68 + i / 3) % 1;
      const depth = 0.12 + phase * (beam.position.y - 0.14);
      pulse.position.copy(beam.position);
      pulse.position.y -= depth;
      pulse.scale.setScalar(depth * BEAM_SLOPE * 0.96);
      pulse.visible = active;
      pulse.material.opacity = 0.85 * (1 - phase * 0.77);
    }
    lamp.position.copy(beam.position);
    lamp.intensity = active ? 1.6 : 0;
    sun.target.position.set(pose.x, 0, pose.z);
    sun.position.copy(sun.target.position).addScaledVector(sunlight, 58);
    if (mode === 'overview') {
      focus.set(0, 0, (-ROW_GAP * (ROWS - 1)) / 2);
      eye.set(8, Math.max(28, 30 / camera.aspect), 13);
    } else {
      const zoom = Math.max(1, 0.98 / camera.aspect);
      eye.set(pose.x + 2.9 * zoom, pose.y + 1.83 * zoom, pose.z + 5.5 * zoom);
      focus.set(pose.x - 0.28, pose.y - 0.71, pose.z - 0.45);
    }
    camera.position.copy(eye);
    camera.lookAt(focus);
    renderer.render(scene, camera);
    if (!host.dataset.ready) {
      host.dataset.ready = 'true';
      host.dataset.drawCalls = String(renderer.info.render.calls);
      host.dataset.triangles = String(renderer.info.render.triangles);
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
      if (scene.environment) textures.add(scene.environment);
      textures.forEach((t) => t.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}

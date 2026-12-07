/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  panels,
  panelX,
  WIDTH,
  LENGTH,
  PANEL_Y,
  ROW_GAP,
  TILT,
  packets,
  COLS,
  ROWS,
} from './mission.js';
import { BEAM_SLOPE, DEVELOP_TIME, pulseGlsl } from './scan.js';
import { glassFinish } from './finishes.js';
import { thermalGlsl } from './thermal.js';

function cellTexture() {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 768;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#64798b';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 6; i++) {
      const x = i * 64,
        y = j * 64,
        n = (17 * i + 31 * j) % 12;
      const grad = ctx.createLinearGradient(x, y, x + 64, y + 64);
      grad.addColorStop(0, 'rgb(' + (13 + n) + ',' + (27 + n) + ',' + (42 + n) + ')');
      grad.addColorStop(1, '#162a3c');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 0.8);
      ctx.lineTo(x + 60, y + 0.8);
      ctx.lineTo(x + 63.5, y + 4);
      ctx.lineTo(x + 63.5, y + 60);
      ctx.lineTo(x + 60, y + 63.2);
      ctx.lineTo(x + 4, y + 63.2);
      ctx.lineTo(x + 0.5, y + 60);
      ctx.lineTo(x + 0.5, y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(156,182,193,0.41)';
      for (let k = 5; k < 64; k += 4) ctx.fillRect(x + 1, y + k, 62, 0.55);
      ctx.fillStyle = 'rgba(176,188,194,0.63)';
      for (let k = 10; k < 64; k += 21) ctx.fillRect(x + k, y + 1, 0.85, 62);
    }
  ctx.strokeStyle = '#182b36';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, c.width, c.height);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

const scanGlsl = `
uniform vec3 sensor;
uniform float missionTime;
uniform float scanActive;
varying vec3 scanWorld;
uniform sampler2D packetTable;
uniform int latestPacket;
${pulseGlsl}
float hitTime(int packet) {
  return arrival(scanWorld,texelFetch(packetTable,ivec2(0,packet),0),
                 texelFetch(packetTable,ivec2(1,packet),0).xy);
}
float surfaceLit(){
  float depth=sensor.y-scanWorld.y;
  float radial=length(scanWorld.xz-sensor.xz)/max(.01,depth*${BEAM_SLOPE.toFixed(3)});
  return (1.-smoothstep(.05,1.,radial))*step(.01,depth)*scanActive;
}
float echo(){
  if(scanActive==0. || distance(scanWorld.xz,sensor.xz)>5.) return 0.;
  float ring=0.;
  for(int i=0;i<3;i++){
    int k=latestPacket-i;
    if(k<0)break;
    float age=missionTime-hitTime(k);
    ring=max(ring,exp(-age*age/.00075));
  }
  return ring;
}`;

const panelOptics = `
varying vec4 reading;
varying vec2 cellUv;
varying vec2 packetRange;
varying float batchSeed;
uniform sampler2D aircraftMap;
uniform mat4 mirrorProjection;
uniform vec2 mirrorTexel;
uniform float mirrorPlane;
${thermalGlsl}
vec4 reflectedAircraft(float film){
  vec3 n=vec3(0.,${Math.cos(TILT).toFixed(7)},${Math.sin(TILT).toFixed(7)});
  if(abs(dot(n,scanWorld)-mirrorPlane)>.01)return vec4(0.);
  vec4 p=mirrorProjection*vec4(scanWorld,1.);
  vec2 uv=p.xy/p.w*.5+.5;
  if(p.w<=0. || any(greaterThan(abs(uv-.5),vec2(.5))))return vec4(0.);
  vec2 blur=mirrorTexel*(.9+film*2.5);
  return .4*texture2D(aircraftMap,uv)+.15*(texture2D(aircraftMap,uv+vec2(blur.x,0.))+
    texture2D(aircraftMap,uv-vec2(blur.x,0.))+texture2D(aircraftMap,uv+vec2(0.,blur.y))+
    texture2D(aircraftMap,uv-vec2(0.,blur.y)));
}
float localCoverage(){
  float age=missionTime-reading.x;
  if(age<-.03)return 0.;
  float first=10000.;
  for(int k=int(packetRange.x); k<int(packetRange.y); k++){
    first=min(first,hitTime(k));
  }
  return smoothstep(0.,${DEVELOP_TIME.toFixed(3)},missionTime-first);
}`;

function shade(mat, uniforms, modules) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 scanWorld;
        ${modules ? 'attribute vec4 report; attribute vec2 pulseRange; varying vec4 reading; varying vec2 packetRange; varying vec2 cellUv; varying float batchSeed;' : ''}`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
        #endif
        scanWorld=(modelMatrix*wp).xyz;
        ${modules ? 'reading=report; cellUv=uv; packetRange=pulseRange; batchSeed=fract(float(gl_InstanceID)*.618034);' : ''}`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      '#include <common>\n' + scanGlsl + (modules ? panelOptics : ''),
    );
    if (modules) {
      // Develop the thermal image beneath the dielectric layer. Directional
      // highlights, the sky reflection and shadows remain visible on the glass.
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          float film=texture2D(roughnessMap,cellUv*.74+vec2(batchSeed, batchSeed*.63)).g;
          float settled=exp(-cellUv.y*18.)*.06;
          roughnessFactor=clamp(.095+.22*film+settled,.09,.38);`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          material.clearcoatRoughness=.055+.16*film+settled;`,
        )
        .replace(
          '#include <transmission_fragment>',
          `#include <transmission_fragment>
          float exposed=localCoverage();
          if(exposed>0.){
            float temp=panelTemp(cellUv,reading.yzw);
            vec3 ink=pow(iron(temp),vec3(2.2));
            vec2 grid=abs(fract(cellUv*vec2(6.,12.)+.5)-.5);
            ink*=mix(.78,1.,smoothstep(.012,.06,min(grid.x,grid.y)));
            vec3 lighting=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.008));
            totalDiffuse=mix(totalDiffuse,ink*(.32+.64*clamp(lighting,vec3(.08),vec3(1.8))),
                             exposed*mix(.69,.96,smoothstep(40.,56.,temp)));
          }`,
        );
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        float rowZ=mod(scanWorld.z+${(ROW_GAP / 2).toFixed(3)},${ROW_GAP.toFixed(3)})-${(ROW_GAP / 2).toFixed(3)};
        float rackX=mod(scanWorld.x+12.9,25.8)-12.9;
        float shade=(1.-smoothstep(.15,1.7,abs(rowZ)))*(1.-smoothstep(10.,11.,abs(rackX)));
        float rackCenter=clamp(floor((rackX+11.)/5.50),0.,3.)*5.50-8.25;
        float foot=length(vec2(abs(rackX-rackCenter)-1.84,rowZ));
        float site=step(-58.,scanWorld.z)*step(scanWorld.z,.8)*step(abs(scanWorld.x),63.);
        reflectedLight.indirectDiffuse*=1.-site*(.34*shade+.38*exp(-foot*4.5));`,
      );
    }
    if (modules) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec4 localImage=reflectedAircraft(film);
        float fresnel=.043+.957*pow(1.-abs(dot(geometryViewDir,geometryClearcoatNormal)),5.);
        vec3 skyLight=reflectedLight.indirectSpecular+clearcoatSpecularIndirect*material.clearcoat;
        outgoingLight=max(vec3(0.),outgoingLight-skyLight*localImage.a)+localImage.rgb*fresnel;
        #include <opaque_fragment>`,
      );
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=vec3(.23,.40,.54)*surfaceLit()*.18+vec3(.51,.78,.93)*echo()*.24;\n#include <opaque_fragment>',
    );
  };
  mat.customProgramCacheKey = () => (modules ? 'pv-module' : 'pv-ground');
}

export function packetTexture() {
  const data = new Float32Array(packets.length * 8);
  packets.forEach((p, i) => data.set([p.x, p.y, p.z, p.time, p.vx, p.vz, 0, 0], i * 8));
  const tex = new T.DataTexture(data, 2, packets.length, T.RGBAFormat, T.FloatType);
  tex.needsUpdate = true;
  return tex;
}

function batch(scene, geo, mat, poses, shadows = true) {
  const mesh = new T.InstancedMesh(geo, mat, poses.length),
    o = new T.Object3D();
  poses.forEach(([x, y, z, w, h, d, rx = 0, ry = 0, rz = 0], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

export function buildField(scene, uniforms, maps) {
  const { glassFilm, glassNormals } = glassFinish();
  const steel = new T.MeshStandardMaterial({ color: 0x96a0a2, metalness: 0.75, roughness: 0.39 });
  const casing = new T.MeshStandardMaterial({ color: 0x939c91, metalness: 0.44, roughness: 0.59 });
  const support = new T.MeshStandardMaterial({ color: 0x58616a, metalness: 0.67, roughness: 0.48 });
  const concrete = new T.MeshStandardMaterial({ color: 0x97938b, roughness: 0.92 });
  const face = new T.MeshPhysicalMaterial({
    map: cellTexture(),
    metalness: 0.08,
    roughness: 0.29,
    clearcoat: 0.43,
    clearcoatRoughness: 0.24,
    ior: 1.47,
    specularIntensity: 0.57,
    roughnessMap: glassFilm,
    clearcoatNormalMap: glassNormals,
    clearcoatNormalScale: new T.Vector2(0.065, 0.065),
    envMapIntensity: 0.55,
  });
  shade(face, uniforms, true);
  const all = [...panels],
    bases = [],
    legs = [],
    rails = [],
    feet = [];
  // Neighboring fields provide scale beyond the six rows assigned to the flight.
  for (let r = -1; r < 13; r++)
    for (let block = -2; block <= 2; block++)
      for (let c = 0; c < COLS; c++) {
        if (block === 0 && r >= 0 && r < ROWS) continue;
        if (r < 0 && block === 0) continue;
        all.push({
          x: panelX(c) + block * 25.8,
          z: -r * ROW_GAP,
          contact: 1e6,
          peak: 33,
          u: 0.5,
          v: 0.5,
        });
      }
  const poses = [],
    report = [],
    ranges = [];
  for (const p of all) {
    bases.push([p.x, PANEL_Y - 0.055, p.z, WIDTH + 0.033, 0.084, LENGTH + 0.033, TILT]);
    poses.push([p.x, PANEL_Y, p.z, WIDTH, LENGTH, 1, -Math.PI / 2 + TILT]);
    report.push(p.contact, p.peak, p.u, p.v);
    ranges.push(p.firstPacket ?? 0, p.endPacket ?? 0);
  }
  for (let r = -1; r < 13; r++)
    for (let block = -2; block <= 2; block++) {
      if (r < 0 && block === 0) continue;
      for (let group = 0; group < 4; group++) {
        const x = (panelX(group * 4) + panelX(group * 4 + 3)) / 2 + block * 25.8,
          z = -r * ROW_GAP;
        for (const s of [-1, 1]) {
          legs.push([x + s * 1.84, 0.48, z, 0.062, 0.95, 0.088]);
          feet.push([x + s * 1.84, 0.083, z, 0.32, 0.15, 0.35]);
          rails.push([x, 0.91 - s * 0.14, z + s * 0.53, 5.12, 0.07, 0.055, TILT]);
          legs.push([x + s * 1.84, 0.82, z - 0.23, 0.044, 0.82, 0.048, -0.75]);
        }
      }
    }
  const box = new T.BoxGeometry();
  batch(scene, box, steel, bases);
  batch(scene, box, support, legs);
  batch(scene, box, steel, rails);
  batch(scene, box, concrete, feet, false);
  const geo = new T.PlaneGeometry();
  geo.setAttribute('pulseRange', new T.InstancedBufferAttribute(new Float32Array(ranges), 2));
  geo.setAttribute('report', new T.InstancedBufferAttribute(new Float32Array(report), 4));
  batch(scene, geo, face, poses, false);
  for (const tex of maps) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(85, 75);
    tex.anisotropy = 8;
  }
  maps[0].colorSpace = T.SRGBColorSpace;
  const dirt = new T.MeshStandardMaterial({
    map: maps[0],
    normalMap: maps[1],
    normalScale: new T.Vector2(0.57, 0.57),
    roughness: 0.95,
    color: 0xb8bbb4,
  });
  shade(dirt, uniforms, false);
  const ground = new T.Mesh(new T.PlaneGeometry(215, 190), dirt);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -18;
  ground.receiveShadow = true;
  scene.add(ground);
  const sheds = [],
    ribs = [],
    plinths = [],
    fittings = [];
  for (const [x, z] of [
    [-12.95, -5],
    [12.95, -19],
    [-38.65, -45],
    [4, -62],
    [38.65, -38],
  ]) {
    sheds.push([x, 1.12, z, 3.8, 2.06, 2.55]);
    plinths.push([x, 0.1, z, 4.28, 0.2, 2.94]);
    ribs.push([x, 2.21, z, 4.05, 0.12, 2.78], [x - 0.91, 1.16, z + 1.29, 0.99, 1.71, 0.055]);
    for (let k = 0; k < 13; k++)
      fittings.push([x + 1.91, 1.24, z - 0.98 + k * 0.16, 0.04, 1.54, 0.04]);
    fittings.push(
      [x - 0.58, 1.12, z + 1.336, 0.035, 0.18, 0.043],
      [x + 1.13, 2.36, z - 0.48, 0.83, 0.24, 0.61],
    );
    for (let k = 0; k < 14; k++)
      ribs.push([x + 0.26 + k * 0.082, 1.4, z + 1.285, 0.034, 0.69, 0.06]);
  }
  batch(scene, box, casing, sheds);
  batch(scene, box, steel, fittings);
  batch(scene, box, support, ribs);
  batch(scene, box, concrete, plinths);
  const wires = [],
    struct = [];
  function line(list, a, b) {
    list.push(...a, ...b);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 47 + 12,
      z = -70 - i * 3,
      h = 11;
    for (const side of [-1, 1])
      for (const depth of [-1, 1]) {
        let last = [x + side * 1.55, 0, z + depth * 1.55];
        for (let l = 1; l <= 6; l++) {
          const k = 1 - l / 7,
            y = (l * h) / 6,
            q = [x + side * 1.55 * k, y, z + depth * 1.55 * k];
          line(struct, last, q);
          line(struct, last, [x - side * 1.55 * k, y, z + depth * 1.55 * k]);
          last = q;
        }
      }
    for (let arm = 0; arm < 2; arm++)
      for (const s of [-1, 1]) {
        const y = h - arm * 2,
          dx = s * (2.4 + arm * 0.6);
        line(struct, [x, y, z], [x + dx, y, z]);
        line(struct, [x, y - 0.95, z], [x + dx, y, z]);
        if (i === 2) continue;
        for (let j = 0; j < 16; j++) {
          const point = (k) => [x + dx + 47 * k, y - 0.9 - 1.8 * Math.sin(k * Math.PI), z - 3 * k];
          line(wires, point(j / 16), point((j + 1) / 16));
        }
      }
  }
  for (const [verts, color] of [
    [struct, 0x606260],
    [wires, 0x55565b],
  ]) {
    const lines = new T.BufferGeometry();
    lines.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    scene.add(new T.LineSegments(lines, new T.LineBasicMaterial({ color })));
  }
}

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
  BEAM_SLOPE,
  COLS,
  ROWS,
} from './mission.js';
import { thermalGlsl } from './thermal.js';

function cellTexture() {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 768;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8496a8';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 6; i++) {
      const x = i * 64,
        y = j * 64,
        n = (17 * i + 31 * j) % 12;
      const grad = ctx.createLinearGradient(x, y, x + 64, y + 64);
      grad.addColorStop(0, 'rgb(' + (21 + n) + ',' + (43 + n) + ',' + (65 + n) + ')');
      grad.addColorStop(1, '#233d58');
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
float surfaceLit(){
 float depth=sensor.y-scanWorld.y;
 float radius=max(0.01,depth*${BEAM_SLOPE.toFixed(3)});
 float d=length(scanWorld.xz-sensor.xz);
 return (1.-smoothstep(radius*.74,radius,d))*step(.01,depth)*scanActive;
}
float echo(){
 float d=length(scanWorld.xz-sensor.xz);
 float wave=fract(d/1.55-missionTime*.88);
 return (1.-smoothstep(.012,.065,abs(wave-.5)))*surfaceLit();
}`;

function shade(mat, uniforms, modules) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 scanWorld;\n' +
          (modules ? 'attribute vec4 report; varying vec4 reading; varying vec2 cellUv;' : ''),
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nscanWorld=(modelMatrix*wp).xyz;\n' +
          (modules ? 'reading=report;cellUv=uv;' : ''),
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\n' +
          scanGlsl +
          (modules ? '\nvarying vec4 reading; varying vec2 cellUv;\n' + thermalGlsl : ''),
      )
      .replace(
        '#include <opaque_fragment>',
        (modules
          ? `
        float age=missionTime-reading.x;
        if(age>=0.){
          float temp=panelTemp(cellUv,reading.yzw);
          float mixAmount=(temp>48.?0.86:0.40)+0.32*exp(-0.16*age);
          vec3 ink=pow(iron(temp),vec3(2.2))*1.65;
          vec2 line=abs(fract(cellUv*vec2(6.,12.)+.5)-.5);
          ink*=mix(.78,1.,smoothstep(.012,.055,min(line.x,line.y)));
          outgoingLight=mix(outgoingLight,ink,clamp(mixAmount,0.,.98));
        }`
          : `float rowDistance=abs(mod(scanWorld.z+${(ROW_GAP / 2).toFixed(3)},${ROW_GAP.toFixed(3)})-${(ROW_GAP / 2).toFixed(3)});
             float rackDistance=abs(mod(scanWorld.x+12.9,25.8)-12.9);
             float rowShade=(1.-smoothstep(.12,1.65,rowDistance))*(1.-smoothstep(10.,11.,rackDistance));
             float site=step(-58.,scanWorld.z)*step(scanWorld.z,.6)*step(abs(scanWorld.x),63.);
             outgoingLight*=1.-.25*rowShade*site;`) +
          '\noutgoingLight+=vec3(.08,.54,.36)*surfaceLit()*.37+vec3(.19,.88,.53)*echo()*.70;\n#include <opaque_fragment>',
      );
  };
  mat.customProgramCacheKey = () => (modules ? 'pv-module' : 'pv-ground');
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
  const steel = new T.MeshStandardMaterial({ color: 0x96a0a2, metalness: 0.75, roughness: 0.39 });
  const casing = new T.MeshStandardMaterial({ color: 0x939c91, metalness: 0.44, roughness: 0.59 });
  const support = new T.MeshStandardMaterial({ color: 0x58616a, metalness: 0.67, roughness: 0.48 });
  const concrete = new T.MeshStandardMaterial({ color: 0x97938b, roughness: 0.92 });
  const face = new T.MeshPhysicalMaterial({
    map: cellTexture(),
    metalness: 0.34,
    roughness: 0.29,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
    ior: 1.41,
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
    report = [];
  for (const p of all) {
    bases.push([p.x, PANEL_Y - 0.055, p.z, WIDTH + 0.033, 0.084, LENGTH + 0.033, TILT]);
    poses.push([p.x, PANEL_Y, p.z, WIDTH, LENGTH, 1, -Math.PI / 2 + TILT]);
    report.push(p.contact, p.peak, p.u, p.v);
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
    color: 0xd3c6ae,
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

/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { clamp, mix, mod } from '../../shared/voyage/math.js';
import { rise } from './relief.js';

export const scale = 6;
export const places = [
  ['南麓站', 'SOUTH', 1.92, 7.24],
  ['穆尔营地', 'MUIR', 2.14, 1.89],
  ['东侧冰川', 'EAST', 3.58, -1.45],
  ['北侧山脊', 'NORTH', -1.54, -3.42],
  ['西南山谷', 'VALLEY', -3.22, 3.78],
];
const steps = 1024;
export function survey(dem) {
  // A fictional closed circuit, resampled at uniform horizontal arc lengths.
  // The graphic on the ground is the projected flight track, not a hiking path.
  const points = [
    [1.92, 7.24],
    [1.32, 6.4],
    [1.13, 5.07],
    [0.64, 4.39],
    [1.04, 3.63],
    [1.88, 2.82],
    [2.14, 1.89],
    [1.72, 1.53],
    [1.32, 0.86],
    [1.65, 0.33],
    [2.72, -0.35],
    [3.58, -1.45],
    [3.46, -2.91],
    [2.28, -3.44],
    [0.57, -3.34],
    [-0.61, -3.77],
    [-1.54, -3.42],
    [-1.86, -2.17],
    [-2.76, -1.24],
    [-3.63, 0.28],
    [-3.26, 1.31],
    [-2.53, 2.22],
    [-3.22, 3.78],
    [-2.71, 5.36],
    [-1.48, 5.98],
    [-0.53, 6.52],
    [0.46, 7.94],
    [1.78, 8.12],
  ];
  const curve = new T.CatmullRomCurve3(
    points.map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
  );
  curve.arcLengthDivisions = steps * 3;
  const length = curve.getLength();
  const samples = curve.getSpacedPoints(steps).map((p) => dem.inspect(p.x, p.z));
  // A rolling clearance envelope smooths short gullies and isolated ridges.
  const at = (i) => samples[mod(i, steps)];
  for (let i = 0; i < steps; i++) {
    let safety = -Infinity;
    for (let j = -36; j <= 36; j++) safety = Math.max(safety, at(i + j).h - 0.011 * Math.abs(j));
    samples[i].safety = safety + 0.234;
  }
  for (let i = 0; i < steps; i++) {
    let sum = 0;
    for (let j = -11; j <= 11; j++) sum += at(i + j).safety * (12 - Math.abs(j));
    samples[i].flight = sum / 144;
  }
  samples[steps] = samples[0];
  const stations = places.map(([name, code, x, z]) => {
    let best = 0;
    for (let i = 1; i < steps; i++)
      if (Math.hypot(at(i).x - x, at(i).z - z) < Math.hypot(at(best).x - x, at(best).z - z))
        best = i;
    return { ...at(best), name, code, t: best / steps };
  });
  function get(t) {
    const f = mod(t) * steps,
      i = Math.floor(f),
      a = at(i),
      b = at(i + 1),
      u = f - i;
    const x = mix(a.x, b.x, u),
      z = mix(a.z, b.z, u);
    const flight = mix(a.flight, b.flight, u);
    const h = dem.elevation(x, z);
    return { x, z, h, flight };
  }
  function sample(s) {
    const t = s.progress,
      p = get(t),
      a = get(t - 0.003),
      b = get(t + 0.003);
    const track = Math.atan2(b.x - a.x, b.z - a.z);
    const above = (b.flight - a.flight) / (0.006 * length);
    const phase = Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z);
    const roll = clamp(Math.sin(phase) * 1.1, -0.37, 0.37);
    const point = s.spot ?? dem.inspect(p.x, p.z);
    return {
      ...p,
      t,
      track,
      roll,
      above,
      point,
      dist: t * length,
      speed: Math.round(136 / Math.sqrt(1 + above * above * 7.1)),
    };
  }
  return { length, samples, stations, sample, get };
}
export function ribbon(ctx, plan, uniforms) {
  const positions = [],
    track = [],
    indices = [],
    offsets = [];
  const list = plan.samples;
  for (let i = 0; i <= steps; i++) {
    const p = list[i],
      a = list[mod(i - 1, steps)],
      b = list[mod(i + 1, steps)];
    const angle = Math.atan2(b.x - a.x, b.z - a.z);
    for (const side of [-1, 1]) {
      const offset = side * 0.031;
      positions.push(p.x, p.h * rise + 0.035, p.z);
      offsets.push(Math.cos(angle) * offset, -Math.sin(angle) * offset);
      track.push(i / steps, side);
    }
    if (i) {
      const k = i * 2;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('lane', new T.Float32BufferAttribute(offsets, 2));
  g.setAttribute('pathUV', new T.Float32BufferAttribute(track, 2));
  g.setIndex(indices);
  const trail = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `attribute vec2 pathUV,lane;varying vec2 v;void main(){v=pathUV;vec3 p=position;p.xz+=lane*clamp(distance(cameraPosition,p)*.154,.127,1.49);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 v;uniform float cursor,clock;
    void main(){
      float n=fract(v.x*34.-clock*.728);
      float q=abs(v.y);
      float core=1.-smoothstep(.235,.637,q);
      float live=1.-smoothstep(.0,.12,fract(cursor-v.x));
      float pulse=exp(-n*14.);
      vec3 ink=mix(vec3(2.1,.263,.017),vec3(2.85,1.39,.23),live)+vec3(2.6,1.74,.722)*pulse;
      vec3 border=vec3(.194,.033,.012);
      gl_FragColor=vec4(mix(border,ink,core),1.-smoothstep(.48,1.,q));
    }`,
    }),
  );
  trail.renderOrder = 2;
  ctx.scene.add(trail);
  const group = new T.Group();
  const base = new T.CylinderGeometry(0.071, 0.088, 0.052, 24);
  const rim = new T.TorusGeometry(0.073, 0.012, 8, 32);
  const white = new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.18, 0.43) });
  const burnt = new T.MeshBasicMaterial({ color: 0x913914 });
  for (const p of plan.stations) {
    const anchor = new T.Mesh(base, burnt);
    anchor.position.set(p.x, p.h * rise + 0.055, p.z);
    const ring = new T.Mesh(rim, white);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.026;
    anchor.add(ring);
    group.add(anchor);
  }
  ctx.scene.add(group);
  return (s) => {
    group.visible = trail.visible = s.route;
    for (const pin of group.children) {
      const dist = ctx.cam.position.distanceTo(pin.position);
      pin.scale.setScalar(clamp(dist * 0.092, 0.064, 1.23));
      pin.visible = dist > 1.1;
    }
  };
}

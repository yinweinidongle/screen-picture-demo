/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { crossings } from './traffic.js';
import { deck } from './streets.js';
import { haze } from './weather.js';
import { mix, tau, seed } from '../../shared/voyage/math.js';

const vector = (...p) => new T.Vector3(...p);
const ice = [0.09, 0.98, 1.83],
  white = [1.63, 1.89, 2.01],
  honey = [2.91, 1.13, 0.37],
  bronze = [0.127, 0.064, 0.038],
  metal = [0.081, 0.163, 0.221],
  red = [3.16, 0.08, 0.03];

function framework(ctx, uniforms) {
  const points = [],
    colors = [],
    indices = [],
    bulbs = [],
    lampColor = [],
    power = [];
  function beam(a, b, w, ink, d = w) {
    const axis = b.clone().sub(a).normalize();
    const up = Math.abs(axis.y) > 0.94 ? vector(0, 0, 1) : vector(0, 1, 0);
    const ux = axis
      .clone()
      .cross(up)
      .normalize()
      .multiplyScalar(w / 2);
    const uy = ux
      .clone()
      .cross(axis)
      .normalize()
      .multiplyScalar(d / 2);
    const p = points.length / 3;
    for (const end of [a, b]) {
      for (const [i, j] of [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ]) {
        points.push(...end.clone().addScaledVector(ux, i).addScaledVector(uy, j).toArray());
        colors.push(...ink);
      }
    }
    for (let i = 0; i < 4; i++) {
      const u = p + i,
        q = p + ((i + 1) % 4);
      indices.push(u, q, u + 4, q, q + 4, u + 4);
    }
    indices.push(p, p + 1, p + 2, p, p + 2, p + 3, p + 4, p + 5, p + 6, p + 4, p + 6, p + 7);
  }
  function lamp(at, color, radius, rate = 0) {
    bulbs.push(...at.toArray());
    lampColor.push(...color);
    power.push(radius, rate);
  }
  function build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    const sculpture = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms,
        vertexColors: true,
        side: T.DoubleSide,
        vertexShader: `varying vec3 p;varying vec3 ink;void main(){p=position;ink=color;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p;varying vec3 ink;${haze}
       void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float q=.67+.33*dot(n,vec3(.42,.86,.25));gl_FragColor=vec4(mist(ink*q+daylight*.17*q,p),1.);}`,
      }),
    );
    sculpture.layers.enable(1);
    ctx.scene.add(sculpture);
    const lights = new T.BufferGeometry();
    lights.setAttribute('position', new T.Float32BufferAttribute(bulbs, 3));
    lights.setAttribute('color', new T.Float32BufferAttribute(lampColor, 3));
    lights.setAttribute('power', new T.Float32BufferAttribute(power, 2));
    const flares = new T.Points(
      lights,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, px: ctx.pixels },
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute vec2 power;uniform float px,clock;varying vec3 ink;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          float pulse=power.y==0.?1.:.1+.9*smoothstep(.69,.95,sin(clock*power.y+position.x));
          ink=color*pulse;gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(px*power.x/(-eye.z),2.,44.);
        }`,
        fragmentShader: `varying vec3 ink;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);gl_FragColor=vec4(ink,exp(-r*139.)+.27*exp(-r*18.));}`,
      }),
    );
    flares.renderOrder = 4;
    flares.layers.enable(1);
    ctx.scene.add(flares);
  }
  return { beam, lamp, build };
}

function suspension(index, { beam, lamp }) {
  const { start, end, span, tower, mid } = crossings[index];
  const u = end[0] - start[0],
    v = end[1] - start[1],
    length = Math.hypot(u, v);
  const loc = (t, y, side = 0) =>
    vector(start[0] + t * u + (side * v) / length, y, start[1] + t * v - (side * u) / length);
  const center = ((mid[0] - start[0]) * u + (mid[1] - start[1]) * v) / (length * length);
  const half = (0.5 * span) / length,
    a = center - half,
    b = center + half;
  const height = tower + 0.057;
  const line = index === 0 ? honey : ice,
    stone = index === 0 ? bronze : metal;
  for (let i = 0; i < 36; i++) {
    const s = i / 36,
      t = (i + 1) / 36;
    beam(loc(s, deck(s)), loc(t, deck(t)), 0.302, metal, 0.042);
    for (const d of [-0.15, 0.15]) {
      beam(loc(s, deck(s) + 0.017, d), loc(t, deck(t) + 0.017, d), 0.009, line);
      lamp(loc(s, deck(s) + 0.047, d), line, 0.069);
    }
  }
  for (const t of [a, b]) {
    beam(loc(t, -0.08), loc(t, 0.349), 0.46, stone, 0.264);
    beam(loc(t - 0.004, 0.361), loc(t + 0.004, 0.361), 0.543, stone, 0.117);
    for (const dx of [-0.182, 0.182]) {
      beam(loc(t, 0.38, dx), loc(t, height, dx), 0.091, stone, 0.117);
      beam(loc(t, 0.424, dx * 1.26), loc(t, height + 0.01, dx * 1.26), 0.011, line);
      lamp(loc(t, height + 0.035, dx), red, 0.17, 3.62);
    }
    if (index === 0) {
      beam(loc(t, 0.38), loc(t, height), 0.054, stone, 0.111);
      // Two pointed arches, limestone courses, caps and diagonal stays.
      for (const d of [-0.182, 0, 0.182]) {
        for (const y of [0.439, 0.475, 0.749, height + 0.084])
          beam(loc(t, y, d), loc(t, y + 0.018, d), 0.115, [0.247, 0.155, 0.1], 0.149);
        for (const dir of [-1, 1]) {
          beam(
            loc(t + dir * 0.0041, 0.46, d),
            loc(t + dir * 0.0041, height - 0.085, d),
            0.044,
            [0.192, 0.103, 0.069],
            0.014,
          );
          for (let j = 1; j < 7; j++) {
            const x = t + dir * (j * 0.0095 + 0.014);
            beam(
              loc(t, height + 0.028, d),
              loc(x, deck(x) + 0.01, d * 0.79),
              0.004,
              [0.92, 0.34, 0.08],
            );
          }
        }
      }
      for (const d of [-0.09, 0.09]) {
        for (const dir of [-1, 1]) {
          beam(
            loc(t, height - 0.188, d + 0.061 * dir),
            loc(t, height - 0.102, d),
            0.051,
            stone,
            0.111,
          );
          for (const side of [-0.0039, 0.0039])
            beam(
              loc(t + side, height - 0.188, d + 0.054 * dir),
              loc(t + side, height - 0.12, d),
              0.007,
              honey,
              0.007,
            );
        }
      }
    } else {
      for (const d of [-0.18, 0.18])
        beam(loc(t, 0.545, d), loc(t, height - 0.058, -d), 0.024, metal);
    }
    beam(loc(t, height, -0.228), loc(t, height, 0.228), 0.125, stone, 0.165);
    for (const side of [-0.0041, 0.0041])
      for (let q = 0; q < 5; q++) {
        beam(
          loc(t + side, height - 0.055 + q * 0.027, -0.224),
          loc(t + side, height - 0.055 + q * 0.027, 0.224),
          0.006,
          [0.26, 0.13, 0.07],
          0.006,
        );
      }
    beam(loc(t, height + 0.081, -0.23), loc(t, height + 0.081, 0.23), 0.011, line);
    beam(loc(t, height - 0.079, -0.2), loc(t, height - 0.079, 0.2), 0.011, line);
  }
  // Centre span and two side spans use a parabolic cable approximation.
  for (const side of [-0.142, 0.142]) {
    for (const [from, to, high, count] of [
      [a, b, 0, 52],
      [a, a - half * 0.79, 1, 21],
      [b, b + half * 0.79, 1, 21],
    ]) {
      let prev;
      for (let i = 0; i <= count; i++) {
        const k = i / count,
          t = mix(from, to, k);
        const top = mix(height + 0.045, deck(t) + 0.065, high ? k * (2 - k) : 4 * k * (1 - k));
        const p = loc(t, top, side);
        if (prev) beam(prev, p, 0.013, line);
        if (i % 2 === 0) {
          beam(
            loc(t, deck(t), side),
            p,
            0.006,
            index === 0 ? [0.97, 0.37, 0.114] : [0.066, 0.42, 0.73],
          );
          lamp(p, line, 0.087);
        }
        prev = p;
      }
    }
  }
}

export function landmarks(ctx, city, uniforms) {
  const f = framework(ctx, uniforms),
    rand = seed(435);
  crossings.forEach((_, i) => suspension(i, f));
  const b = city.landmark,
    h = b.height / 100;
  const at = (y, x = 0, z = 0) => vector(b.x + x, h + y, b.z + z);
  f.beam(at(-0.036), at(0.089), 0.253, metal, 0.253);
  for (const [bottom, top, radius, tone] of [
    [0.07, 0.33, 0.036, white],
    [0.33, 0.91, 0.023, ice],
    [0.91, 1.11, 0.013, white],
  ]) {
    f.beam(at(bottom), at(top), radius, tone);
  }
  for (let i = 0; i < 24; i++) {
    const p = (t) => at(0.108, 0.136 * Math.cos((t * tau) / 24), 0.136 * Math.sin((t * tau) / 24));
    f.beam(p(i), p(i + 1), 0.017, ice);
    if (i % 4 === 0) f.beam(p(i), at(0.47), 0.004, white);
  }
  f.lamp(at(1.114), red, 0.387, 3.2);
  f.lamp(at(0.062), ice, 0.57);
  for (const b of city.buildings) {
    if (b.height < 82 || b === city.landmark) continue;
    const roof = b.height / 100,
      root = vector(b.x, roof, b.z);
    const height = 0.02 + rand() * 0.084;
    f.beam(root, root.clone().setY(roof + height), 0.082 + rand() * 0.132, metal, 0.098);
    if (b.height > 133 && rand() > 0.22) {
      const tip = root.clone().setY(roof + height + rand() * 0.19);
      f.beam(root, tip, 0.011, metal);
      f.lamp(tip, red, 0.132 + rand() * 0.12, 2.26 + rand() * 0.58);
    }
    if (rand() > 0.51) {
      for (let i = 0; i < b.rings[0].length; i++) {
        const [x, z] = b.rings[0][i],
          q = vector(x, roof + 0.005, z);
        const next = b.rings[0][(i + 1) % b.rings[0].length];
        f.beam(q, vector(next[0], roof + 0.005, next[1]), 0.009, i % 4 === 1 ? honey : ice);
      }
    }
  }
  f.build();
}

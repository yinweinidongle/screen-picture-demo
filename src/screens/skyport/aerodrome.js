/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  mount,
  mesh,
  sign,
  contour,
  lathe,
  lit,
  metal,
  glints,
  canvasMap,
  tiled,
} from '../../shared/voyage/fabric.js';
import { tau, seed, mod, smooth } from '../../shared/voyage/math.js';
import { parked } from './airliner.js';
export const spot = [104, -245];
export const mast = [-231, -184];
function strip(ctx) {
  const rand = seed(563);
  const tex = tiled(
    canvasMap(512, 512, (c, w, h) => {
      const i = c.createImageData(w, h);
      for (let k = 0; k < i.data.length; k += 4) {
        const v = 106 + rand() * 65 + rand() * 73;
        i.data.set([v, v, v, 255], k);
      }
      c.putImageData(i, 0, 0);
      c.fillStyle = 'rgba(20,27,37,.33)';
      c.fillRect(0, 0, 512, 3);
      c.fillRect(0, 0, 3, 512);
    }),
    256,
    5,
  );
  const runway = metal(0x596475, 0.16, 0.52, { map: tex, bumpMap: tex, bumpScale: 0.025 });
  const ground = ctx.fabric.batch(ctx.scene, false);
  const greens = tiled(
    canvasMap(512, 512, (c, w, h) => {
      const i = c.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v =
            128 +
            rand() * 72 +
            15 * (Math.sin(x * 0.07) + Math.sin(y * 0.052) * 0.5) +
            23 * (Math.floor(x / 128) % 2);
          i.data.set([v, v, v, 255], 4 * (w * y + x));
        }
      c.putImageData(i, 0, 0);
    }),
    64,
    46,
  );
  const grass = metal(0x869251, 0.02, 0.88, { map: greens });
  ground.box(0, -0.04, 0, 3600, 0.08, 64, runway);
  ground.box(0, -0.36, 0, 9700, 0.5, 6800, grass);
  ground.box(0, -0.09, -117, 3670, 0.1, 28, 0x4b5461);
  ground.box(
    0,
    -0.106,
    -288,
    1320,
    0.16,
    291,
    metal(0xabb5bb, 0.11, 0.61, { map: tiled(tex.clone(), 81, 17) }),
  );
  for (const x of [-1730, -1120, -520, 0, 650, 1130, 1730]) {
    ground.box(x, -0.073, -74, 27, 0.08, 102, 0x656e73);
    ground.box(x, 0.008, -78, 0.32, 0.016, 99, 0xffbd46);
  }
  const lamps = [];
  for (const a of [-1, 1]) {
    ground.box(0, 0.013, a * 25, 3600, 0.02, 0.63, 0xdddcd6);
    for (let x = -1800; x <= 1800; x += 30) {
      lamps.push([x, 0.42, a * 26.5, 3.75, Math.abs(x) > 1360 ? 0xffb63f : 0xfff1d6]);
      lamps.push([x, 0.42, -117 + a * 13, 4.23, 0x348bff]);
    }
    for (let x = -1780; x < 1800; x += 55)
      ground.box(x, 0.006, -117 + a * 11.58, 54, 0.017, 0.28, 0xf8cd63);
    for (let z = -13.95; z <= 14; z += 2.1) ground.box(a * 1718, 0.032, z, 36, 0.026, 1.38, ivory);
    for (const v of [-1, 1]) {
      ground.box(a * 1380, 0.025, v * 12, 42, 0.02, 6, ivory);
      for (let j = 0; j < 5; j++) {
        const x = a * (1550 - j * 196);
        for (let k = 0; k < 3; k++)
          ground.box(x, 0.026, v * (9.4 + k * 1.94), 22, 0.018, 1.24, ivory);
      }
    }
    sign(
      ctx.scene,
      a === -1 ? '09' : '27',
      21,
      24,
      [a * 1645, 0.066, 0],
      a * Math.PI * 0.5,
      '#f3efdf',
      -Math.PI * 0.5,
    );
    for (let i = 0; i < 80; i++) {
      const x = -1777 + i * 45;
      if (Math.abs(x) < 1560) ground.box(x, 0.016, 0, 25, 0.024, 0.83, ivory);
      if (a === 1) lamps.push([x, 0.17, 0, 1.78, 0xb4ffbc]);
      if (i % 3 === 0) {
        ground.box(x, 0.52, a * 42, 5.81, 1.07, 0.57, 0xf8a32a);
        ground.box(x - 0.93, 0.52, a * 42, 0.77, 1.02, 0.61, 0x25272e);
      }
    }
  }
  ground.box(0, 0.007, -117, 3600, 0.026, 0.45, 0xffbf50);
  // Soft tyre marks at both touchdown zones.
  const streak = canvasMap(1024, 128, (c, w, h) => {
    c.fillStyle = '#1c1c1c';
    for (let i = 0; i < 530; i++) {
      c.globalAlpha = rand() * 0.113;
      c.fillRect(w * rand(), h * rand(), 18 + rand() * 268, rand() * 5);
    }
    c.globalCompositeOperation = 'destination-in';
    const fade = c.createLinearGradient(0, 0, w, 0);
    for (const [k, v] of [
      [0, 0],
      [0.11, 1],
      [0.77, 1],
      [1, 0],
    ])
      fade.addColorStop(k, 'rgba(0,0,0,' + v + ')');
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
  });
  const rubber = new T.MeshBasicMaterial({
    map: streak,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });
  for (const d of [-1, 1])
    for (const z of [-3.2, 3.2]) ground.box(1052 * d, 0.06, z, 699, 0.003, 4.7, rubber);
  for (let i = 0; i < 390; i++) {
    const angle = rand() * tau,
      r = 1000 + rand() * 1640,
      x = Math.cos(angle) * r,
      z = Math.sin(angle) * r;
    if (Math.abs(z) < 300) continue;
    const h = 8 + rand() ** 3 * 110;
    const w = 28 + rand() * 34,
      d = 27 + rand() * 34;
    ground.box(x, h * 0.5, z, w, h, d, rand() < 0.44 ? 0x677f90 : 0x596c7e);
    for (let j = 4; j < h; j += 9) ground.box(x, j, z, w + 0.35, 1.25, d + 0.38, 0xa2b1bc);
    ground.box(x, h + 1, z, w * 0.67, 2.4, d * 0.67, 0x41465c);
    if (i % 4 === 0) lamps.push([x, h + 1, z, 9, 0xff4e1d]);
  }
  for (let j = 0; j < 312; j++) {
    const x = -2200 + rand() * 4400,
      z = (j % 2 ? 1 : -1) * (460 + rand() * 132);
    const h = 8 + rand() * 20;
    ground.ball(x, h * 0.29, z, 26, h * 0.56, 17, rand() > 0.54 ? 0x425538 : 0x446454, 7);
  }
  for (let k = 0; k < 3; k++) {
    const ridge = [];
    for (let j = 0; j <= 140; j++) {
      // Keep the mountains clear of both runway ends and the arrival path.
      const angle = (tau * j) / 140,
        corridor = 1 - smooth(0.08, 0.33, Math.abs(Math.cos(angle))),
        radius = 1875 + k * 220 + 1880 * corridor;
      const top =
        152 +
        k * 131 +
        Math.cos(angle * 13) * 66 +
        Math.sin(angle * 3) * 106 +
        Math.sin(angle * 23 + 2 * k) * 46 +
        rand() * 93;
      ridge.push(
        Array.from({ length: 6 }, (_, l) => {
          const d = radius - (6 - l) * 91 + rand() * 43;
          return [Math.sin(angle) * d, (l / 5) * top - 12, Math.cos(angle) * d];
        }),
      );
    }
    mesh(
      ctx.scene,
      contour(ridge, false),
      metal(k ? 0x496476 : 0x394a46, 0.04, 0.96, { side: T.DoubleSide, flatShading: true }),
      0,
      0,
      0,
      false,
    );
  }
  ground.flush();
  return glints(ctx.scene, lamps, ctx.pixels);
}
const ivory = 0xdeddd8;
function tower(ctx, b, light) {
  const [x, z] = mast;
  const geometry = lathe(
    [
      [13, 0],
      [14, 2],
      [12, 4],
      [8, 9],
      [6.2, 48],
      [7.8, 53],
      [12.2, 56],
      [12.2, 57],
      [5, 57.4],
      [5, 63],
      [0.1, 63],
    ],
    32,
  );
  b.custom(geometry, x, 0, z, 1, 1, 1, 0xb7c7ce);
  const g = lathe(
    [
      [8, 56],
      [12.65, 62.49],
      [11.8, 63.3],
    ],
    12,
  );
  b.custom(g, x, 0, z, 1, 1, 1, 0x234a66);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.beam(
      [x + 8.1 * Math.sin(a), 55, z + 8.1 * Math.cos(a)],
      [x + 12.8 * Math.sin(a), 63, z + 12.8 * Math.cos(a)],
      0.37,
      0x637a8d,
    );
    b.box(x + 11.2 * Math.sin(a), 61.03, z + 11.2 * Math.cos(a), 4.5, 0.37, 0.29, light, 0, a);
  }
  b.disc(x, 64, z, 13.77, 1.38, 0xe2e0da, 24);
  b.disc(x, 65.3, z, 7.54, 1.48, 0x515d64, 22);
  b.disc(x, 70, z, 0.33, 14, 0xbbccdb);
  b.box(x, 72, z, 9, 0.48, 0.65, 0xdf4331);
  b.ball(x + 5, 67, z + 2, 2.63, 2.64, 2.63, 0xe6e8ed, 16);
}
function service(ctx, x, z, orange = false) {
  const group = mount(ctx.scene, x, 0, z);
  const b = ctx.fabric.batch(group);
  b.round(0, 0.81, 0, 4.19, 0.72, 1.89, 0.16, 0x4f5157);
  b.round(1, 1.98, 0, 1.94, 1.93, 1.97, 0.13, orange ? 0xf9a402 : ivory);
  b.box(1.07, 2.43, 0, 1.89, 0.62, 2.028, 0x1a3451);
  b.box(2.04, 1.5, 0, 0.1, 0.31, 1.84, 0xf8efba);
  b.box(-0.91, 1.38, 0, 2.05, 0.51, 1.87, 0x336168);
  const wheel = (a) => {
    for (const v of [-1, 1]) b.disc(a, 0.45, v * 0.85, 0.439, 0.32, 0x121923, 12, Math.PI * 0.5);
  };
  wheel(-1.47);
  wheel(1.39);
  for (let j = 0; j < 3; j++) {
    const cx = -4.59 - j * 4.15;
    b.box(cx, 0.72, 0, 3.07, 0.4, 2.18, 0x495864);
    b.box(cx, 1.74, 0, 2.9, 1.81, 2, orange ? 0xc0cbd2 : 0x155697);
    b.box(cx + 2, 0.48, 0, 1.53, 0.11, 0.14, 0x343940);
    b.box(cx, 1.78, 0, 0.25, 1.9, 2.06, 0xd5d8d1);
    wheel(cx - 1.1);
    wheel(cx + 1.1);
  }
  b.flush();
  return group;
}
export function terminal(ctx) {
  const { scene, pixels } = ctx;
  const root = mount(scene);
  const b = ctx.fabric.batch(root),
    lights = [];
  const litPane = lit(0xffcb8c, 0.69);
  const z = -331;
  const facade = metal(0x285273, 0.67, 0.21);
  const glass = metal(0x396d84, 0.52, 0.26, {
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
  });
  b.box(0, 11, z, 624, 22, 81, facade);
  b.box(0, 1, z, 630, 1.73, 89, 0xa9afbc);
  b.box(0, 10.5, z, 628, 1.14, 84, 0xc4c8cc);
  b.box(0, 24.16, z, 628, 3.38, 88, 0x628599);
  const roofY = (x, d) =>
    27.36 +
    8.75 * Math.sin(0.0352 * x + Math.PI * 0.5) +
    3.9 * Math.cos(d * 0.039) +
    4.7 * Math.cos(x * 0.201);
  const roofRows = Array.from({ length: 284 }, (_, i) => {
    const x = i * 2.24 - 317;
    return Array.from({ length: 36 }, (_, j) => {
      const d = j * 3.42 - 57;
      return [x, roofY(x, d), z + d];
    });
  });
  mesh(root, contour(roofRows, false), metal(0xe5e9ed, 0.23, 0.38, { side: T.DoubleSide }));
  for (let d = 0; d < 284; d += 2) {
    const a = roofRows[d];
    for (let k = 0; k < 35; k += 7)
      b.pipe(a[k], a[k + 7], 0.195, d % 14 === 0 ? 0x7193a3 : ivory, 6);
    if (d < 282) b.beam(a.at(-1), roofRows[d + 2].at(-1), 0.85, ivory);
  }
  for (let i = 0; i <= 158; i++) {
    const x = i * 3.91 - 310;
    b.box(x, 12, z + 41, 0.265, 21.73, 0.56, ivory);
    for (let j = 0; j < 2; j++)
      if ((i * 7 + j * 9) % 5) b.box(x + 1.87, 6 + j * 11.28, z + 40.62, 3.3, 4.57, 0.218, litPane);
    if (i % 4 === 0) {
      const h = roofY(x, 53);
      b.disc(x, h / 2, z + 47, 0.416, h, ivory, 10);
      for (const v of [-1, 1])
        b.beam([x, h * 0.48, z + 47], [x + v * 8, roofY(x + v * 8, 53), z + 53], 0.294, ivory);
    }
  }
  for (let j = 0; j < 12; j++) {
    const x = spot[0] + (j - 7) * 52;
    parked(ctx, b, x, spot[1], j);
    b.box(x, 0.02, -235, 0.23, 0.03, 85, 0xffcc56);
    for (const d of [-1, 1]) b.box(x + d * 23, 0.02, -237, 0.19, 0.034, 75, 0xe25c46);
    b.box(x - 14, 4.32, -279, 3.72, 3.35, 29, glass);
    b.box(x - 14, 6.12, -279, 4.04, 0.29, 30.4, 0xe6e8ea);
    b.box(x - 14, 2.63, -279, 4.03, 0.52, 30.4, 0xbdbebc);
    b.box(x - 8.48, 4.82, -261.19, 15.36, 3.45, 3.75, 0xb9c9d0, 0, -0.496);
    b.box(x - 8.48, 4.96, -261.19, 15.41, 1.19, 3.95, 0x335873, 0, -0.496);
    b.disc(x - 14, 3.61, -264.18, 2.56, 7.32, 0xc4cbcb, 12);
    for (let i = 0; i < 7; i++) b.box(x - 14, 4.42, -268.41 - 3 * i, 3.91, 3.29, 0.12, ivory);
    b.box(x - 14, 9.56, -266.92, 4.64, 2.47, 0.4, 0x17364b);
    sign(
      root,
      'A' + String(j + 1).padStart(2, '0'),
      3.77,
      1.91,
      [x - 14, 9.65, -266.6],
      0,
      '#ffedaa',
      0,
      true,
    );
    b.disc(x - 14, 7.54, -267, 0.195, 3.64, ivory);
    b.disc(x + 21, 13, -277, 0.33, 26, 0x535c5d);
    b.box(x + 21, 26, -277, 5.2, 0.37, 2.4, ivory);
    lights.push([x + 21, 25.47, -275.58, 17, 0xffe2b0]);
    b.box(x + 7.1, 1.45, -253, 2.74, 2.9, 6.45, 0xe0d7d0);
    b.box(x + 7.1, 2.25, -249.24, 2.63, 0.89, 1.12, 0x25507b);
  }
  tower(ctx, b, litPane);
  for (let j = 0; j < 29; j++) {
    const x = (674 + 170 * (j % 7)) * (j % 2 ? 1 : -1);
    const d = -195 - (j % 4) * 106;
    b.box(x, 12, d, 147, 24, 91, 0x7b909c);
    b.box(x, 24.38, d, 149, 1, 93, 0xc2cace);
    b.box(x, 9.98, d + 46, 108, 19.84, 0.84, 0x446479);
    for (let k = -4; k <= 4; k++) {
      b.box(x + k * 15.77, 11.21, d + 46.68, 0.57, 22.42, 0.53, ivory);
      b.box(x + k * 15.77, 16.14, d + 46.61, 13.92, 3.04, 0.51, litPane);
    }
  }
  b.flush();
  const strips = strip(ctx);
  const beacons = glints(scene, lights, pixels, 0.91);
  const cars = [service(ctx, 0, -214, true), service(ctx, 0, -192), service(ctx, 0, -202, true)];
  cars[1].rotation.y = Math.PI;
  return {
    root,
    update(t, n) {
      strips.material.uniforms.power.value = 0.53 + n * 1.37;
      beacons.material.uniforms.power.value = 0.12 + n * 1.73;
      litPane.color.set(0xffc476).multiplyScalar(0.38 + 1.41 * n);
      cars.forEach(
        (car, i) =>
          (car.position.x = mod(t * (i === 1 ? -7 : 5.17 + i * 0.54) + 395 + 93 * i, 650) - 325),
      );
    },
  };
}

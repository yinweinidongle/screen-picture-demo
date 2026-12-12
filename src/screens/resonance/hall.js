/* SPDX-License-Identifier: MIT */
import {
  T,
  lightField,
  keyLight,
  lit,
  metal,
  mesh,
  mount,
  canvasMap,
  tiled,
  seed,
  tau,
  glints,
} from '../../shared/prism/objects.js';
import { floorHeight, rowCount, colCount, seatAt } from './acoustics.js';
function veneer() {
  const rand = seed(721);
  const map = canvasMap(256, 512, (g, w, h) => {
    for (let p = 0; p < 8; p++) {
      const x = p * 32,
        v = rand() * 32;
      g.fillStyle = `rgb(${143 + v},${72 + v},${34 + v * 0.7})`;
      g.fillRect(x, 0, 32, h);
      g.strokeStyle = '#24090083';
      g.strokeRect(x, 0, 32, h);
      for (let i = 0; i < 126; i++) {
        const r = rand() * 32;
        g.strokeStyle = i % 2 === 0 ? '#ffc4881d' : '#250e0726';
        g.beginPath();
        for (let j = 0; j <= 102; j++)
          g.lineTo(x + r + Math.sin(j * 0.08 + r * 0.22) * 1.11 + rand() * 0.6, 5.1 * j);
        g.stroke();
      }
    }
  });
  return metal(0xf3bc8b, 0.23, 0.46, { map: tiled(map, 6, 1.65) });
}
function piano(ctx, brass) {
  const p = mount(ctx.scene, 0, 1.21, -9.19);
  p.rotation.y = -0.584;
  p.scale.setScalar(1.48);
  const b = ctx.fabric.batch(p);
  const lacquer = metal(0x151011, 0.71, 0.194),
    felt = 0x561817;
  const outline = new T.Shape();
  outline.moveTo(-0.82, 0.62);
  outline.lineTo(0.82, 0.62);
  outline.bezierCurveTo(0.81, -0.73, 0.11, -0.56, 0.13, -1.78);
  outline.bezierCurveTo(0.11, -2.58, -0.86, -2.43, -0.86, -1.96);
  outline.lineTo(-0.82, 0.62);
  const board = (y, depth, material, lid = false) => {
    const g = new T.ExtrudeGeometry(outline, {
      depth,
      bevelSegments: 2,
      bevelSize: 0.024,
      bevelThickness: 0.024,
      curveSegments: 25,
    });
    g.rotateX(Math.PI * 0.5);
    if (lid) {
      g.translate(0.82, 0, 0);
      g.rotateZ(0.66);
      g.translate(-0.82, 0, 0);
    }
    mesh(p, g, material, 0, y, 0);
  };
  board(0.995, 0.28, lacquer);
  board(1.001, 0.012, brass);
  board(1.044, 0.048, lacquer, true);
  b.box(0, 0.78, 0.759, 1.67, 0.142, 0.391, lacquer);
  b.box(0, 0.863, 0.739, 1.644, 0.072, 0.395, felt);
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * 0.03;
    b.box(x, 0.906, 0.793, 0.028, 0.036, 0.297, 0xf9edd6);
    if ([0, 1, 3, 4, 5].includes(i % 7))
      b.box(x + 0.015, 0.94, 0.713, 0.018, 0.051, 0.189, lacquer);
  }
  for (let i = 0; i < 32; i++) {
    let x = -0.74 + i * 0.041;
    b.pipe([x, 1.016, 0.56], [x * 0.49 - 0.4, 1.016, -1.82 + i * 0.046], 0.0048, 0xe6b985, 4);
  }
  for (const [x, z] of [
    [-0.73, 0.694],
    [0.73, 0.694],
    [-0.42, -1.92],
  ]) {
    b.box(x, 0.43, z, 0.104, 0.78, 0.104, lacquer);
    b.box(x, 0.099, z, 0.116, 0.11, 0.116, brass);
    b.ball(x, 0.045, z, 0.045, 0.049, 0.047, brass);
  }
  b.pipe([0.713, 1.06, 0.23], [0.25, 1.82, 0.23], 0.021, 0x271815);
  b.box(0.0, 1.081, 0.32, 1.14, 0.26, 0.04, lacquer, -0.32);
  for (const sign of [-1, 1]) {
    const score = canvasMap(256, 200, (g, w, h) => {
      g.fillStyle = '#ead9ac';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#594733';
      g.fillStyle = '#24170c';
      g.lineWidth = 1;
      for (let row = 0; row < 4; row++) {
        for (let l = 0; l < 5; l++) g.fillRect(14, 16 + row * 45 + 4 * l, 228, 1);
        for (let j = 0; j < 19; j++) {
          const x = 20 + j * 11.62,
            y = 32 + row * 45 - 2 * Math.round(4 + 3 * Math.sin(row + 1.3 * j + sign));
          g.beginPath();
          g.ellipse(x, y, 3.1, 2, -0.5, 0, tau);
          g.fill();
          g.fillRect(x + 2, y - 14, 1, 14);
          if (j % 4 === 2) g.fillRect(x + 6, 16 + row * 45, 1, 16);
        }
      }
    });
    const leaf = mesh(
      p,
      new T.PlaneGeometry(0.483, 0.389),
      metal(0xffffff, 0.0, 0.83, { map: score, side: T.DoubleSide }),
      sign * 0.244,
      1.186,
      0.332,
    );
    leaf.rotation.set(-0.32, -sign * 0.11, 0);
  }
  b.box(0, 0.42, 1.44, 0.97, 0.144, 0.47, lacquer);
  for (const x of [-0.39, 0.39])
    for (const z of [1.29, 1.59]) b.box(x, 0.184, z, 0.063, 0.406, 0.063, lacquer);
  for (const x of [-0.038, 0.038]) b.pipe([x, 0.718, 0.68], [x, 0.104, 0.68], 0.021, brass);
  b.box(0, 0.1, 0.7, 0.32, 0.044, 0.138, brass);
  b.flush();
}
export function hall(ctx) {
  const { scene } = ctx;
  scene.background = new T.Color(0x170c09);
  scene.fog = new T.FogExp2(0x24120c, 0.016);
  lightField(scene, true);
  scene.environmentIntensity = 0.57;
  const hemi = new T.HemisphereLight(0xffddbd, 0x552510, 0.66);
  scene.add(hemi);
  keyLight(ctx, {
    pos: [-4, 11, 1],
    target: [0, 1, -7],
    color: 0xffdeab,
    strength: 2.04,
    radius: 16,
    freeze: true,
    normalBias: 0.011,
  });
  const lamp = new T.PointLight(0xff8735, 132, 26);
  lamp.position.set(0, 8.1, -8.78);
  scene.add(lamp);
  const half = new T.PointLight(0xffc58b, 56, 23);
  half.position.set(0, 8.74, 2.4);
  scene.add(half);
  const brass = metal(0xd3a05e, 0.85, 0.238),
    silver = metal(0xdbccc6, 0.88, 0.21);
  const varnish = veneer(),
    ebony = 0x281614,
    black = 0x120b0b;
  const seats = metal(0x72191b, 0.025, 0.94, { emissive: 0x180204 });
  const beam = lit(0xffbf74, 2.82),
    luminous = lit(0xffdb91, 4.72);
  const trim = 0xa46132;
  const b = ctx.fabric.batch(scene, true),
    light = [];
  b.box(0, -0.33, 0.2, 22.7, 0.6, 28.8, ebony);
  b.box(0, 0.54, -10, 22.44, 1.25, 8.11, varnish);
  for (let i = 0; i < 35; i++) b.box(i * 0.629 - 10.7, 1.213, -9.97, 0.012, 0.003, 8.16, 0x492213);
  b.box(0, 1.183, -9.97, 22.7, 0.058, 8.22, varnish);
  for (let j = 0; j < 4; j++) {
    b.box(0, 1.09 - j * 0.248, -5.72 + j * 0.31, 5.47, 0.246, 0.32, trim);
    b.box(0, 1.13 - j * 0.248, -5.546 + j * 0.31, 5.43, 0.025, 0.023, beam);
  }
  b.box(0, 6.82, -13.85, 22.8, 14, 0.57, varnish);
  b.box(0, 6.82, 14.3, 22.8, 14, 0.46, varnish);
  b.box(0, 14.12, 0, 22.62, 0.85, 28.6, black);
  b.box(0, 7.13, -13.49, 13.1, 10.49, 0.344, black);
  for (let j = 0; j < 79; j++) {
    const x = (j - 39) * 0.159,
      d = Math.abs(x);
    const h =
      3.73 + 4.61 * Math.pow(0.51 + 0.49 * Math.cos(x * 1.31), 1.02) + 0.73 * Math.cos(x * 0.88);
    const z = -13.01 + 0.16 * Math.sin(2.2 * x);
    const radius = 0.057 + 0.012 * Math.sin(x * 4.1);
    b.disc(x, 3.25 + h / 2, z, radius, h, j % 6 === 0 ? brass : silver, 12);
    b.disc(x, 3.192, z, radius * 0.71, 0.186, brass, 12);
    b.box(x, 3.87 + 0.041 * d, z + radius, 0.085, 0.11, 0.012, black);
    b.disc(x, 3.76 + 0.041 * d, z, radius * 1.05, 0.042, brass, 12);
  }
  b.box(0, 2.09, -13.055, 13.1, 1.88, 0.83, varnish);
  b.box(0, 3.04, -12.65, 13.22, 0.055, 0.14, beam);
  for (const side of [1, -1]) {
    b.box(side * 11.48, 6.96, 0, 0.55, 14, 28.7, varnish);
    for (let j = 0; j < 21; j++) {
      const x = side * (6.52 + j * 0.218);
      b.box(x, 7.39, -12.94, 0.156, 12.55, 0.39, trim);
      if (j % 4 === 0) b.box(x + 0.067, 7, -12.714, 0.017, 11.27, 0.08, beam);
    }
    for (let i = 0; i < 26; i++) {
      const z = -13.25 + i * 1.08;
      b.box(side * 11, 7, z, 0.42, 14, 0.19, ebony);
      if (i % 3 === 1) {
        b.box(side * 10.788, 6.9, z, 0.076, 12.77, 0.043, beam);
        for (const y of [4.33, 7.94, 11.28]) {
          b.box(side * 10.35, y, z, 0.18, 0.7, 0.195, luminous);
          light.push([side * 10.21, y, z, 2.74, 0xffae57]);
        }
      }
    }
    for (const level of [2.4, 5.7, 9.05]) {
      for (const [offset, w, h, c] of [
        [0, 2.82, 0.22, ebony],
        [0.14, 2.85, 0.055, beam],
        [0.66, 2.69, 0.99, varnish],
        [1.14, 2.75, 0.075, brass],
        [0.33, 2.76, 0.049, brass],
      ]) {
        b.box(side * 9.8, level + offset, 1.93, w, h, 23.8, c);
      }
      for (let i = 0; i < 28; i++) {
        const z = -9.84 + i * 0.86;
        b.box(side * 8.42, level + 0.68, z, 0.17, 1.07, 0.046, brass);
        b.box(side * 8.894, level + 1.18, z, 0.54, 0.54, 0.6, seats);
      }
    }
  }
  for (let i = 0; i < 13; i++) {
    const z = -12 + i * 2.092;
    const y = 12.95 + 0.388 * Math.cos(i * 0.937);
    b.box(0, y, z, 20.89, 0.214, 1.91, varnish);
    b.box(0, y - 0.14, z + 0.93, 20.77, 0.05, 0.066, beam);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 3.67;
      b.disc(x, y - 0.145, z, 0.119, 0.057, luminous);
      light.push([x, y - 0.22, z, 1.8, 0xffc480]);
    }
  }
  for (let i = 0; i < rowCount; i++) {
    const y = floorHeight(i);
    b.box(0, y - 0.12, -3.71 + i * 1.113, 16.76, 0.23, 1.14, ebony);
    for (const sign of [-1, 1]) {
      b.box(0.56 * sign, y + 0.012, -3.71 + i * 1.113, 0.034, 0.017, 1.054, beam);
      if (i % 2 === 0) light.push([0.558 * sign, y + 0.13, -3.71 + i * 1.113, 0.55, 0xff9b42]);
    }
    for (let j = 0; j < colCount; j++) {
      const [x, , z] = seatAt(i, j),
        angle = x * 0.046;
      b.round(x, y + 0.73, z + 0.261, 0.74, 0.84, 0.173, 0.075, seats, -0.104, angle);
      b.box(x, y + 0.76, z + 0.356, 0.686, 0.682, 0.069, trim, -0.104, angle);
      b.box(x, y + 0.43, z, 0.73, 0.177, 0.568, seats, 0, angle);
      for (const sign of [-1, 1]) b.box(x + sign * 0.36, y + 0.337, z, 0.079, 0.636, 0.497, ebony);
      b.box(x, y + 0.87, z + 0.395, 0.172, 0.052, 0.026, brass, 0, angle);
    }
  }
  for (let j = 0; j < 3; j++) {
    const radius = 2.15 - j * 0.52;
    const h = 11.23 - j * 0.368;
    b.hoop(0, h, -5.14, radius, 0.054, brass, 1.57, 0, 0, 72);
    for (let k = 0; k < 36; k++) {
      const a = (k * tau) / 36,
        x = radius * Math.cos(a),
        z = -5.14 + radius * Math.sin(a);
      b.disc(x, h - 0.122, z, 0.048, 0.265, luminous, 8);
      if (k % 4 === 0) light.push([x, h - 0.02, z, 1.34, 0xffb262]);
      if (k % 12 === 0) b.pipe([x, h, z], [x * 0.7, 13.1, z], 0.021, brass, 6);
    }
  }
  b.flush();
  glints(scene, light, ctx.pixels, 0.65);
  piano(ctx, brass);
}

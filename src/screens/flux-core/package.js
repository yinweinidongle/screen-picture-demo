/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, metal, lit, glints, canvasMap, sign } from '../../shared/voyage/fabric.js';
import { stream, mergePipes } from '../../shared/voyage/current.js';
import { tau, seed } from '../../shared/voyage/math.js';
const pi2 = Math.PI / 2;
const copper = metal(0xd79657, 0.75, 0.295);
const tin = metal(0xbccad1, 0.79, 0.27);
const dark = metal(0x34404c, 0.66, 0.37);
const graphite = 0x141e28;
const pin = 0xce9948;
function copperBoard(blue) {
  const rng = seed(153);
  return canvasMap(1024, 1024, (c, w, h) => {
    c.fillStyle = blue ? '#0a2730' : '#162d23';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(512, 512);
      c.rotate(i * pi2);
      for (let j = -50; j <= 50; j++) {
        const x = j * 9,
          mid = 190 + rng() * 134,
          slide = 57 * rng();
        c.strokeStyle = rng() > 0.12 ? '#6990777a' : '#ebb763d1';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(x * 0.52, 100);
        c.lineTo(x * 0.52, mid - 62);
        c.lineTo(x * 0.52 + slide, mid - 62 + slide);
        c.lineTo(x * 0.52 + slide, mid + 24);
        c.lineTo(x, 493);
        c.stroke();
        c.fillStyle = '#b9bb98';
        c.beginPath();
        c.arc(x, 492, 2.75, 0, tau);
        c.fill();
      }
      c.restore();
    }
    for (let j = 0; j < 470; j++) {
      const x = rng() * w,
        y = rng() * h;
      c.fillStyle = '#b5c8ac';
      c.fillRect(x, y, 3, 2);
      c.fillRect(x + 7, y, 3, 2);
      c.fillStyle = '#272424';
      c.fillRect(x + 3, y, 4, 2);
    }
    c.strokeStyle = '#97ad9495';
    c.lineWidth = 4;
    c.strokeRect(15, 15, 994, 994);
  });
}
function makeFan(ctx, rotor, i) {
  const b = ctx.fabric.batch(rotor, false);
  b.disc(0, 0, 0, 0.19, 0.16, 0x566675, 16, pi2);
  for (let j = 0; j < 9; j++) {
    const a = (j * tau) / 9;
    b.box(0.38 * Math.cos(a), 0.38 * Math.sin(a), 0, 0.42, 0.153, 0.09, 0x46576a, 0.28, 0, a + 0.4);
  }
  b.flush();
}
export function chassis(ctx) {
  const root = mount(ctx.scene),
    tray = mount(root),
    lid = mount(root);
  const { fabric, pixels } = ctx;
  const b = fabric.batch(tray),
    f = fabric.batch(lid);
  const trayPaint = metal(0x4b5e6e, 0.68, 0.34),
    lamp = lit(0xadff59, 2.14);
  const lines = [],
    ret = [],
    wires = [],
    blades = [],
    glows = [];
  const board = metal(0xffffff, 0.32, 0.52, { map: copperBoard(false) });
  b.round(0, 0.05, 0, 13.1, 0.22, 8.94, 0.09, trayPaint);
  b.box(0, 0.24, -0.19, 12.82, 0.16, 8.02, board);
  for (const side of [-1, 1]) {
    b.box(6.52 * side, 0.73, 0, 0.15, 1.39, 8.96, trayPaint);
    b.box(6.55 * side, 1.45, 0, 0.26, 0.13, 8.96, tin);
    for (let i = -3; i <= 3; i++) b.disc(6.55 * side, 1.53, i * 1.29, 0.071, 0.042, graphite, 10);
    b.box(side * 5.69, 0.54, -0.58, 1.08, 0.42, 6.48, 0x0e141a);
    for (let k = 0; k < 26; k++)
      b.box(side * 5.69, 0.95, -3.49 + k * 0.233, 1, 0.52, 0.07, 0x66777e);
    const x = side * 5.17;
    b.pipe([x, 0.98, -4.9], [x, 0.98, 2.52], 0.16, copper, 12);
    for (let i = 0; i < 8; i++) b.disc(x, 0.98, -4.48 + i * 0.96, 0.19, 0.14, tin, 12, pi2);
    b.box(side * 6.17, 0.95, 4.49, 0.98, 1.52, 0.3, trayPaint);
    b.round(side * 6.16, 0.96, 4.8, 0.36, 1.21, 0.42, 0.15, 0xaabdba);
  }

  for (let j = 0; j < 8; j++) {
    const x = ((j % 4) - 1.5) * 2.43,
      z = Math.floor(j / 4) * 3.1 - 2.34;
    b.round(x, 0.39, z, 2.26, 0.15, 2.61, 0.066, 0x122231);
    b.box(x, 0.52, z, 2.12, 0.22, 2.31, dark);
    b.round(x, 0.69, z, 1.96, 0.23, 2.06, 0.11, copper);
    b.box(x, 0.92, z, 1.74, 0.27, 1.95, tin);
    b.box(x, 1.078, z, 1.34, 0.068, 1.4, metal(0x273540, 0.57, 0.31));
    b.box(x, 1.13, z - 0.54, 1.12, 0.052, 0.062, lamp);
    for (let k = -4; k <= 4; k++) b.box(x + 0.13 * k, 1.13, z + 0.18, 0.047, 0.052, 0.61, 0x536673);
    for (const side of [-1, 1])
      for (const d of [-1, 1])
        b.disc(x + side * 0.85, 1.02, z + d * 0.92, 0.072, 0.145, 0xc7c6bd, 12);
    const polarity = j % 4 < 2 ? -1 : 1;
    for (const d of [-1, 1]) {
      b.disc(x - 0.76 * d, 1.2, z - 0.56, 0.13, 0.4, tin, 12);
      const height = 1.34 + (j % 4 === 1 || j % 4 === 2 ? 0.28 : 0) + 0.25 * (d > 0);
      const points = [
        [x - 0.76 * d, 1.35, z - 0.56],
        [x - 0.76 * d, height + 0.14, z - 0.69],
        [x - 0.97 * d, height + 0.25, z - 1.17 + 0.12 * d],
        [x + polarity * 1.2, height + 0.25, z - 1.19 + 0.12 * d],
        [polarity * 4.87, height, z - 1.18 + 0.16 * d],
        [polarity * 5.17, 0.98, z - 1.18 + 0.16 * d],
      ];
      if (d > 0) lines.push(points.reverse());
      else ret.push(points);
    }
    for (let i = 0; i < 3; i++)
      wires.push([
        [x - 0.1 + i * 0.1, 0.47, z + 1.04],
        [x - 0.1 + i * 0.1, 1.18, z + 1.32],
        [x + 1.14, 1, z + 1.41],
        [x + 1.15, 0.43, z + 0.33],
      ]);
  }
  for (let j = 0; j < 8; j++) {
    const x = (j - 3.5) * 1.41;
    b.box(x, 0.9, 3.89, 1.38, 1.45, 0.99, graphite);
    b.hoop(x, 0.91, 4.4, 0.639, 0.032, 0x82939c);
    const rotor = mount(tray, x, 0.91, 4.46);
    blades.push(rotor);
    makeFan(ctx, rotor, j);
    b.box(x, 1.63, 4.401, 0.37, 0.086, 0.067, lamp);
    glows.push([x, 1.65, 4.53, 0.83, 0xc1ff5c]);
    for (let k = -2; k <= 2; k++) b.box(x, 0.92 + k * 0.19, 4.588, 1.14, 0.017, 0.03, 0x768388);
  }
  for (let j = 0; j < 16; j++) {
    const x = (j - 7.5) * 0.57;
    b.box(x, 0.69, -4.15, 0.49, 0.67, 0.58, 0x818c96);
    b.box(x, 0.71, -4.46, 0.423, 0.45, 0.1, graphite);
  }
  b.flush();
  glints(tray, glows, pixels);
  mergePipes(tray, wires, 0.029, metal(0x111a22, 0.44, 0.46));
  const inlet = stream(tray, lines, { r: 0.073, color: 0x28d2ff, soft: true, loops: 2 });
  const outlet = stream(tray, ret, { r: 0.069, color: 0xff7f35, soft: true, loops: 2 });
  f.round(0, 0, 0, 13.3, 0.17, 9.18, 0.064, dark);
  for (let i = -11; i <= 11; i++) f.box(i * 0.475, 0.13, 0.25, 0.19, 0.12, 6.76, 0x171f28);
  f.box(0, 0, 4.54, 13.34, 0.41, 0.19, tin);
  f.flush();
  sign(lid, 'FLUX    /    HG-8', 4.8, 0.31, [0, 0.046, 4.65], 0, '#162732');
  return {
    root,
    frame(s, m, k) {
      lid.position.set(0, 2.45 + k * 9.3, -k * 5.42);
      lid.visible = k < 0.992;
      for (const rotor of blades) rotor.rotation.z = -s.t * (2.2 + 0.09 * m.used);
      inlet.seek(s.t * s.flow * 0.00123);
      outlet.seek(s.t * s.flow * 0.00111);
      tray.position.z = k * 1.89;
    },
  };
}
function silicon() {
  const rng = seed(319);
  return canvasMap(1024, 1024, (c, w, h) => {
    c.fillStyle = '#293856';
    c.fillRect(0, 0, w, h);
    const colors = [
      '#886dad',
      '#ba9460',
      '#638bb1',
      '#658c99',
      '#62acbd',
      '#81649d',
      '#6c82b8',
      '#958c65',
    ];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 128,
          y = j * 128;
        c.fillStyle = colors[Math.floor(rng() * 8)];
        c.fillRect(x + 6, y + 6, 116, 116);
        c.fillStyle = '#171e36';
        c.fillRect(x + 4, y + 3, 119, 8);
        c.fillRect(x + 4, y + 72, 119, 6);
        for (let k = 0; k < 56; k++) {
          c.fillStyle = rng() < 0.46 ? '#bea3cd' : '#17284a';
          c.fillRect(x + 8 + k * 2, y + 13, 1, 52);
        }
        for (let k = 0; k < 11; k++)
          for (let f = 0; f < 4; f++) {
            c.fillStyle = rng() < 0.32 ? '#ca99a7' : '#274472';
            c.fillRect(x + 11 + k * 10, y + 80 + f * 9, 8, 7);
          }
      }
    const grad = c.createLinearGradient(0, 0, 1024, 677);
    for (const [s, col] of [
      [0, '#f085bf61'],
      [0.26, '#6adff965'],
      [0.56, '#6039ec43'],
      [0.77, '#ffe47f8a'],
      [1, '#30ffb24d'],
    ])
      grad.addColorStop(s, col);
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
  });
}
export function chip(ctx) {
  const root = mount(ctx.scene),
    core = mount(root),
    cover = mount(root);
  const { fabric } = ctx;
  const b = fabric.batch(root),
    c = fabric.batch(core),
    d = fabric.batch(cover);
  const pcb = metal(0xffffff, 0.35, 0.38, { map: copperBoard(true) });
  b.round(0, -0.47, 0, 15.4, 0.49, 14.2, 0.18, 0x1a2729);
  b.box(0, -0.19, 0, 15.29, 0.13, 14.11, pcb);
  const luminous = lit(0xbaff57, 1.75);
  const traces = [];
  for (const side of [-1, 1]) {
    b.box(0, 0.13, side * 4.51, 9.45, 0.42, 0.36, tin);
    b.box(side * 4.56, 0.13, 0, 0.37, 0.42, 8.92, tin);
    for (const sk of [-1, 1]) {
      const x = side * 4.36,
        z = sk * 4.36;
      b.disc(x, 0.25, z, 0.42, 0.36, dark);
      b.disc(x, 0.43, z, 0.29, 0.17, tin);
      b.box(x, 0.52, z, 0.43, 0.018, 0.077, graphite, 0, side * 0.73);
    }
    for (let k = 0; k < 13; k++) {
      const z = (k - 6) * 0.92;
      b.box(side * 6.13, 0.13, z, 1.68, 0.54, 0.76, dark);
      b.box(side * 6.13, 0.43, z, 1.52, 0.085, 0.64, 0x121c29);
      for (let j = 0; j < 8; j++)
        b.box(side * 6.15, 0.49, z - 0.28 + j * 0.078, 1.5, 0.067, 0.028, 0x43515a);
    }
    for (let j = -19; j <= 19; j++) {
      b.box(j * 0.245, 0.02, side * 5.58, 0.169, 0.29, 0.52, pin);
      b.box(j * 0.245, 0.03, side * 6.32, 0.194, 0.31, 0.81, dark);
      if (j % 2 === 0)
        traces.push([
          [j * 0.25, 0.235, side * 7.04],
          [j * 0.245, 0.235, side * 5.61],
          [j * 0.224, 0.237, side * 5.19],
          [j * 0.224, 0.237, side * 4.47],
        ]);
    }
  }
  b.round(0, 0.09, 0, 8.22, 0.46, 8.22, 0.085, 0x3b4247);
  for (let j = -12; j <= 12; j++)
    for (let i = -12; i <= 12; i++) {
      b.ball(i * 0.299, 0.41, j * 0.298, 0.095, 0.113, 0.095, pin, 6);
    }
  b.flush();
  c.round(0, 0.64, 0, 7.93, 0.31, 7.93, 0.098, 0x123e35);
  c.box(0, 0.813, 0, 7.81, 0.046, 7.81, pcb);
  c.round(0, 0.908, 0, 4.52, 0.221, 4.52, 0.056, copper);
  const die = metal(0xffffff, 0.32, 0.22, {
    map: silicon(),
    emissive: 0x625c6c,
    emissiveIntensity: 0.22,
  });
  c.box(0, 1.13, 0, 4.26, 0.216, 4.26, die);
  for (const side of [-1, 1]) {
    for (let k = -1; k < 2; k++) {
      c.box(k * 1.47, 1.016, side * 2.98, 1.32, 0.31, 1.03, 0x172033);
      c.box(side * 2.98, 1.016, k * 1.47, 1.03, 0.31, 1.32, 0x162435);
      for (let i = -3; i <= 3; i++)
        c.box(k * 1.47 + i * 0.15, 1.177, side * 2.98, 0.048, 0.011, 0.92, 0x48546c);
      c.box(side * 2.98, 1.187, k * 1.47 - 0.45, 0.72, 0.065, 0.096, luminous);
    }
    for (let j = 0; j < 27; j++) {
      const x = (j - 13) * 0.274;
      c.box(x, 0.91, side * 3.68, 0.138, 0.17, 0.24, pin);
      c.box(side * 3.68, 0.91, x, 0.24, 0.17, 0.14, pin);
    }
  }
  c.flush();
  d.round(0, 0, 0, 8.09, 0.58, 8.09, 0.21, tin);
  for (let i = -13; i <= 13; i++) d.box(i * 0.25, 0.49, 0, 0.136, 0.66, 7.6, copper);
  d.box(0, 0.3, 3.9, 5.17, 0.46, 0.19, graphite);
  d.flush();
  sign(cover, 'F L U X    /    A  8', 4.38, 0.4, [0, 0.31, 4.07], 0, '#d4fe97', 0, true);
  const net = stream(root, traces, { r: 0.018, loops: 1, color: 0x88e7ff, steps: 16 });
  return {
    root,
    frame(s, m, k) {
      core.position.y = k * 1.29;
      cover.position.set(0, 1.6 + k * 10.7, -k * 3.79);
      cover.visible = k < 0.993;
      net.seek(0.00346 * s.t * m.used);
      die.emissiveIntensity = 0.21 + 0.22 * Math.sin(s.t * 2.35) + m.used * 0.0031;
    },
  };
}

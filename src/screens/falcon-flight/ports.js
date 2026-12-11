import * as T from 'three';
import {
  batch,
  beam,
  box,
  cylinder,
  finish,
  group,
  mesh,
  paint,
  seeded,
  tau,
  luminous,
} from './geometry.js';
import { smooth } from './mission.js';
import { footHeight } from './vehicle.js';

function tower(parent, m, height, width, levels) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = (i * width) / 2,
        z = (j * width) / 2;
      box(parent, m.bright, x, height / 2, z, 0.3, height, 0.3);
      for (let n = 0; n < levels; n++) {
        const a = (n * height) / levels,
          b = a + height / levels;
        const cross = i === j ? [-x, b, z] : [x, b, -z];
        beam(parent, m.iron, [x, a, z], cross, 0.2);
        beam(parent, m.iron, [x, b, z], [cross[0], a, cross[2]], 0.15);
      }
    }
  for (let n = 0; n <= levels; n++)
    box(parent, m.bright, 0, (n * height) / levels, 0, width + 0.87, 0.32, width + 0.87);
}
function makeLights(parent, points) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      points.flatMap((p) => p.slice(0, 3)),
      3,
    ),
  );
  geometry.setAttribute(
    'shade',
    new T.Float32BufferAttribute(
      points.flatMap((p) => p.slice(3)),
      3,
    ),
  );
  const lights = new T.Points(
    geometry,
    new T.ShaderMaterial({
      vertexShader: `
      attribute vec3 shade;
      varying vec3 tint;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(4200./max(-v.z,1.),4.,38.);
        tint=shade;
      }`,
      fragmentShader: `
      varying vec3 tint;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float e=1.2*exp(-8.*r)+.33*exp(-3.*r)+1.-smoothstep(.054,.15,r);
        gl_FragColor=vec4(tint,e*(1.-smoothstep(.7,1.,r)));
      }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  parent.add(lights);
}
function createLaunchSite(parent, m) {
  const base = group(parent);
  const lights = [];
  const warn = [1, 0.067, 0.027],
    lit = [1, 0.72, 0.42],
    cool = [0.65, 0.84, 1];
  const random = seeded(2971);
  // Fixed service structure, access stairs, elevator shaft and lightning mast.
  const mast = group(base, -22, -9, -12);
  tower(mast, m, 79, 8, 13);
  box(mast, m.iron, -1, 39, 0, 3.8, 78, 4.3);
  for (let n = 0; n < 14; n++) {
    const y = n * 6.05;
    const end = n % 2 === 0 ? 1 : -1;
    box(mast, m.dark, 0, y, 0, 10, 0.5, 9.75);
    if (n < 13) {
      beam(mast, m.bright, [3.6 * end, y, 4.81], [-3.6 * end, y + 6.05, 4.81], 0.36);
      beam(mast, m.iron, [3.6 * end, y + 0.97, 4.81], [-3.6 * end, y + 7.02, 4.81], 0.095);
    }
    for (let k = 0; k < 5; k++)
      box(mast, m.iron, -4.7 + k * 2.35, y + 0.59, 4.87, 0.06, 1.12, 0.06);
    box(mast, m.bright, 0, y + 1.15, 4.87, 9.6, 0.073, 0.068);
    box(mast, m.panel, 1.6, y + 1.44, 2.9, 3.4, 2.63, 1.63);
    for (let k = 0; k < 4; k++)
      box(mast, m.iron, 3.37 - k * 1.12, y + 1.48, 3.86, 0.42, 2.01, 0.21);
    for (let k = 0; k < 10; k++) box(mast, m.bright, -4.4, y + 0.61 * k, 5.11, 0.63, 0.06, 0.09);
    box(mast, m.bright, -4.07, y + 3.02, 5.11, 0.09, 6.1, 0.09);
    if (n % 2 === 0) {
      box(mast, m.lamp, 1.72, y + 1.93, 4.24, 3.43, 0.12, 0.12);
      lights.push([-18.2, y - 7.06, -6.73, ...cool], [-22.4, y - 7.06, -6.73, ...cool]);
    }
    if (n % 3 === 1) lights.push([-26.7, y - 7.6, -6.56, ...warn]);
  }
  for (const [x, r] of [
    [-4.56, 0.23],
    [-4.04, 0.16],
    [-3.58, 0.19],
    [3.5, 0.13],
  ]) {
    cylinder(mast, m.bright, 0, 78, r, r, x, 4.53, 10);
  }
  box(mast, m.iron, 0, 80, 0, 10.8, 3.35, 9);
  cylinder(mast, m.bright, 81.5, 95, 0.81, 0.51);
  cylinder(mast, m.dark, 95, 98, 0.2, 0.11);
  lights.push([-22, 89, -12, ...warn]);
  for (const x of [-155, -95, 2]) {
    beam(mast, m.iron, [0, 97, 0], [x, 0, -123], 0.048);
  }
  for (let k = 0; k < 6; k++) {
    box(mast, m.iron, -3.5 + k * 1.43, 83.22, 4.32, 0.14, 3.45, 0.14);
    box(mast, m.chalk, -3.5 + k * 1.43, 83.22, 4.43, 0.68, 0.35, 0.43);
    lights.push([-25.5 + k * 1.43, 74.2, -7.28, ...lit]);
  }
  for (let n = 0; n < 8; n++) {
    const x = -5.3 - n * 0.19;
    beam(mast, m.panel, [x, 8, 1.2], [x, 61 - n * 0.62, 1.2], 0.16, true);
    beam(mast, m.panel, [x, 61 - n * 0.62, 1.2], [0.02, 71 - n * 0.58, 1.2], 0.16, true);
  }
  const gantry = group(parent, -4.4, -9, -2);
  const serviceLights = [];
  tower(gantry, m, 58, 3, 11);
  for (let j = 0; j < 6; j++)
    cylinder(gantry, j < 2 ? m.bright : m.dark, 2, 55, 0.21, 0.21, -1.3 + j * 0.48, 1.78, 8);
  for (let j = 0; j < 17; j++) box(gantry, m.bright, 0, 2.5 + j * 3.12, 2.01, 3.31, 0.13, 0.08);
  for (const h of [7, 15.4, 37.5, 48, 55]) {
    box(gantry, m.iron, 2.18, h, 0.2, 4.55, 0.66, 3.9);
    beam(gantry, m.bright, [1.51, h - 3, 1.7], [4.27, h, 1.7], 0.13);
    serviceLights.push([-0.8, h + 0.9, 2.33, ...lit]);
  }
  for (const i of [-1, 1]) {
    box(base, m.dark, i * 4, -4.65, 0, 4.8, 9.3, 15);
    box(base, m.bright, i * 3.7, -0.15, 0, 4, 0.5, 15.1);
    for (let j = 0; j < 7; j++) box(base, m.panel, i * 4, -3.5, -6 + j * 2, 5.13, 6.3, 0.22);
    for (const end of [-1, 1]) {
      const z = end * 7.56;
      for (const x of [1.6, 4, 6.4]) box(base, m.panel, i * x, -4.6, z, 0.26, 9.2, 0.32);
      for (let j = 0; j < 3; j++) {
        const y = -0.42 - j * 3;
        box(base, m.bright, i * 4, y, z, 5.06, 0.21, 0.37);
        for (const x of [1.7, 4])
          beam(base, m.iron, [i * x, y, z], [i * (x + 2.26), y - 2.96, z], 0.23);
        box(base, m.lamp, i * 5.66, y - 0.26, z + end * 0.2, 0.84, 0.09, 0.15);
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = -1.4 - j * 0.43;
      beam(base, m.iron, [i * 6, y, 6], [i * 15, y - 6, 6], 0.28, true);
    }
    box(base, m.dark, i * 13, -8.3, 0, 16, 2, 18);
    box(base, m.iron, i * 13, -7.23, 0, 16.5, 0.18, 18.2);
    for (let j = 0; j < 14; j++) {
      box(base, m.bright, i * (6.2 + j * 1.11), -6.68, 9.05, 0.081, 1, 0.09);
    }
    box(base, m.bright, i * 13.4, -6.18, 9.05, 14.54, 0.08, 0.09);
  }
  box(base, m.dark, 0, -10.8, 0, 121, 3, 102);
  box(base, m.dark, 0, -14, 0, 960, 3, 570);
  // Detail the service apron for the view looking down from the first stage.
  const concrete = finish(0x737a82, 0.07, 0.91);
  for (const k of [-1, 1]) {
    box(base, concrete, k * 28, -9.31, 0, 52, 0.16, 94);
    box(base, m.dark, 0, -9.22, k * 28, 103, 0.22, 7);
    box(base, m.chalk, 0, -9.085, k * 31.21, 103, 0.04, 0.13);
    box(base, m.chalk, 0, -9.085, k * 24.79, 103, 0.04, 0.13);
    for (let n = 0; n < 25; n++) {
      box(base, m.chalk, -48 + n * 4, -9.08, k * 28, 1.9, 0.055, 0.15);
      if (n % 3 === 0) lights.push([-48 + n * 4, -8.995, 31 * k, ...lit]);
    }
    for (let n = 0; n < 3; n++) {
      const x = k * (27 + 5.5 * n);
      cylinder(base, m.bright, -9.23, 0, 2.2, 2.2, x, 9, 24);
      cylinder(base, m.panel, 0, 0.66, 2.17, 0.91, x, 9, 24);
      for (const y of [-6, -3, -0.32]) cylinder(base, m.iron, y, y + 0.17, 2.31, 2.31, x, 9, 24);
      beam(base, m.bright, [x, -8.33, 7], [x, -8.33, -9], 0.34, true);
      beam(base, m.bright, [x, -8.33, -9], [8 * k, -8.33, -9], 0.34, true);
    }
    for (let n = 0; n < 19; n++) {
      box(base, m.panel, k * 13, -7.11, -8 + n * 0.87, 14.4, 0.05, 0.054);
    }
    for (let n = 0; n < 15; n++) {
      box(base, m.chalk, k * 19, -7.095, -7 + n, 1.3, 0.055, 0.51).rotation.y = k * 0.49;
    }
  }
  for (let n = 0; n < 135; n++) {
    const x = (random() - 0.5) * 840,
      z = -random() * 235 - 45;
    const h = 1.1 + random() ** 3 * 11;
    box(base, m.iron, x, -12.5 + h * 0.5, z, 7 + random() * 21, h, 12 + random() * 20);
    lights.push([x, h - 12.23, z, ...(n % 5 ? lit : cool)]);
    if (n % 16 === 0) {
      cylinder(base, m.bright, -12.4, 14, 3.6, 3.6, x, z, 20);
      cylinder(base, m.panel, 14, 14.7, 3.7, 1.2, x, z, 20);
      lights.push([x, 15, z, ...warn]);
    }
  }
  for (const x of [-54, 55]) {
    const z = x * 0.28 - 26;
    const pole = group(base, x, -12.5, z);
    tower(pole, m, 39, 1.8, 9);
    cylinder(pole, m.bright, 39, 53, 0.25, 0.11);
    lights.push([x, 40.5, z, ...warn]);
    for (let k = 0; k < 4; k++) lights.push([x - 1 + k * 0.67, 26.7, z + 1.48, ...cool]);
  }
  for (let i = 0; i < 165; i++)
    lights.push([(random() - 0.5) * 900, -11, -25 - random() * 200, ...lit]);
  batch(base);
  makeLights(parent, lights);
  batch(gantry);
  makeLights(gantry, serviceLights);
  return gantry;
}
function drawDeck(ctx, w, h) {
  const random = seeded(56);
  ctx.fillStyle = '#30383d';
  ctx.fillRect(0, 0, w, h);
  for (let j = 0; j < 120000; j++) {
    ctx.fillStyle = random() > 0.5 ? '#00000019' : '#b9cdd017';
    ctx.fillRect(random() * w, random() * h, random() * 6, random() * 5);
  }
  ctx.lineWidth = 1;
  for (let j = 0; j < 32; j++) {
    ctx.strokeStyle = '#181f26';
    ctx.strokeRect(0, j * 64, w, 64);
  }
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 52, h / 88);
  for (const r of [3, 11.8, 20.8, 22.3]) {
    ctx.strokeStyle = r === 20.8 ? '#e8b05a' : '#e8e7db';
    ctx.lineWidth = r === 11.8 ? 0.18 : 0.34;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#e7e5d9';
    ctx.fillRect(-0.18, 12, 0.36, 11.8);
    for (let j = 0; j < 15; j++) {
      ctx.fillRect(-0.075, 20.05, 0.15, 0.6);
      ctx.rotate(tau / 60);
    }
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#f5ba50';
    ctx.beginPath();
    ctx.moveTo(0, 17.14);
    ctx.lineTo(-0.74, 19.01);
    ctx.lineTo(0.74, 19.01);
    ctx.fill();
    ctx.rotate(tau * 0.25);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 24.58, 0);
    ctx.fillStyle = '#202a30';
    ctx.fillRect(-0.6, -34, 1.2, 68);
    for (let i = -33; i < 34; i += 1.66) {
      ctx.fillStyle = '#f0ae38';
      ctx.beginPath();
      ctx.moveTo(-0.6, i);
      ctx.lineTo(0.6, i - 0.61);
      ctx.lineTo(0.6, i + 0.13);
      ctx.lineTo(-0.6, i + 0.74);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = '#fbf9eb';
  ctx.textAlign = 'center';
  ctx.font = 'bold 3.5px Arial';
  ctx.fillText('A S D S', 0, 30.7);
  ctx.font = 'bold 1.75px Arial';
  ctx.fillText('JUST READ THE INSTRUCTIONS', 0, -28.1);
  ctx.restore();
}
function makeShip(parent, m) {
  const base = group(parent);
  box(base, m.dark, 0, -2.44, 0, 44, 4.45, 87.6);
  box(base, m.rust, 0, -4.06, 0, 44.3, 0.74, 87.7);
  box(base, m.iron, 0, -0.65, 0, 52, 1.2, 88);
  const top = finish(0xffffff, 0.05, 0.89);
  top.map = paint(1024, 2048, drawDeck);
  mesh(base, new T.PlaneGeometry(52, 88), top).rotation.x = -Math.PI / 2;
  const points = [];
  for (let n = 0; n < 36; n++) {
    const theta = (n * tau) / 36;
    const x = 22.27 * Math.cos(theta),
      z = 22.27 * Math.sin(theta);
    box(base, m.lamp, x, 0.025, z, 0.15, 0.04, 0.46).rotation.y = -theta;
    if (n % 3 === 0) points.push([x, 0.09, z, 1, 0.51, 0.14]);
  }
  for (const i of [-1, 1]) {
    for (let j = 0; j < 30; j++) {
      const z = -43 + j * 2.97;
      box(base, m.iron, i * 23.4, -1.7, z, 0.6, 2.16, 0.38).rotation.z = -i * 0.84;
      box(base, m.bright, i * 25.88, 0.43, z, 0.052, 0.91, 0.066);
      if (j % 3 === 0) points.push([i * 25.9, 0.93, z, 0.54, 0.83, 1]);
    }
    box(base, m.bright, i * 25.88, 0.89, 0, 0.072, 0.075, 87.93);
    box(base, m.iron, i * 25.88, 0.52, 0, 0.05, 0.05, 87.93);
    for (let j = -3; j <= 3; j++) {
      const x = j * 5.1;
      const high = 2.87 + Math.cos(j * 2.3) * 0.66;
      box(base, j % 2 ? m.iron : m.panel, x, high / 2, i * 39, 4.72, high, 8.75);
      for (const side of [-1, 1]) {
        for (let k = -5; k <= 5; k++)
          box(base, m.iron, x + k * 0.39, high / 2, i * 39 + side * 4.39, 0.092, high - 0.24, 0.09);
        for (const dx of [-2.24, 2.24])
          box(base, m.bright, x + dx, high / 2, i * 39 + side * 4.4, 0.11, high, 0.12);
        box(base, m.dark, x, high + 0.08, i * 39 + side * 4.4, 4.82, 0.18, 0.25);
        if (j % 2) box(base, m.chalk, x, high - 0.6, i * 39 + side * 4.48, 1.4, 0.28, 0.08);
      }
      for (let k = 0; k < 2; k++)
        cylinder(base, m.iron, high, high + 0.48, 0.87, 0.81, x, i * (37.1 + k * 3.65), 18);
      if (j === -1 || j === 2) {
        box(base, m.panel, x, high + 0.84, i * 39.1, 3.9, 1.75, 4.6);
        for (const side of [-1, 1])
          box(base, m.lamp, x, high + 1.03, i * 39.1 + side * 2.31, 3.4, 0.38, 0.15);
      }
      points.push([x, high + 0.12, i * 43.75, 1, 0.68, 0.38]);
    }
    for (const j of [-1, 1]) {
      const x = 21 * j,
        z = i * 39;
      cylinder(base, m.dark, 0, 4.6, 3, 3, x, z, 16);
      for (const yy of [1.2, 2.85, 4.28])
        cylinder(base, m.iron, yy, yy + 0.16, 3.05, 3.05, x, z, 16);
      cylinder(base, m.iron, 4.6, 5.1, 2.6, 2.6, x, z, 16);
      cylinder(base, m.bright, 5.1, 12, 0.2, 0.11, x, z, 8);
      box(base, m.bright, x, 9, z, 2.8, 0.18, 0.21);
      box(base, m.bright, x, 7, z, 1.65, 0.15, 0.21);
      for (const dx of [-0.64, 0.64]) beam(base, m.panel, [x + dx, 4.65, z], [x, 8.3, z], 0.12);
      points.push([x, 12.1, z, 1, 0.09, 0.035], [x, 9.18, z, 1, 0.76, 0.5]);
    }
  }
  batch(base);
  makeLights(parent, points);
}
export function makePorts(scene) {
  const materials = {
    bright: finish(0xa9b2b8, 0.49, 0.53),
    iron: finish(0x485567, 0.57, 0.6),
    panel: finish(0x85919c, 0.37, 0.72),
    dark: finish(0x212937, 0.42, 0.65),
    rust: finish(0x8f3827, 0.1, 0.81),
    lamp: luminous(0xffe9b9),
    chalk: finish(0xe2d2a1, 0.23, 0.66),
  };
  const pad = group(scene),
    ship = group(scene);
  const gantry = createLaunchSite(pad, materials);
  makeShip(ship, materials);
  const shadowMaterial = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    map: paint(128, 128, (ctx) => {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 63);
      grad.addColorStop(0, '#000');
      grad.addColorStop(1, '#0000');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  const shadow = mesh(ship, new T.PlaneGeometry(19, 15), shadowMaterial, 0, 0.05, 0);
  shadow.rotation.x = -Math.PI / 2;
  return function update(state) {
    pad.visible = state.t < 23;
    gantry.rotation.z = 0.039 + 0.235 * smooth(1.35, 5.6, state.t);
    pad.position.set(-state.range, -state.height, 0);
    ship.visible = state.t > 76;
    const wave = 0.17 * Math.sin(state.t * 1.18);
    const settle = smooth(100, 102, state.t);
    ship.position.set(491475.4 - state.range, -state.height - footHeight + wave * (1 - settle), 0);
    ship.rotation.z = 0.004 * Math.sin(state.t * 0.85) * (1 - settle);
    shadowMaterial.opacity = 0.84 * (1 - smooth(0, 35, state.height));
    return -state.height - (state.t < 49 ? 13.4 : footHeight + 3.9);
  };
}

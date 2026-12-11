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
  profile,
  seeded,
  tau,
} from './geometry.js';
import { smooth, stagingPitch } from './mission.js';

export const splitHeight = 44.7;
export const footHeight = 1.4;
const radius = 1.85;
function hullMap() {
  return paint(1024, 3072, (ctx, w, h) => {
    const random = seeded(924);
    const paint = ctx.createLinearGradient(0, 0, 0, h);
    paint.addColorStop(0, '#b5babf');
    paint.addColorStop(0.035, '#e9e8e5');
    paint.addColorStop(0.46, '#eeede9');
    paint.addColorStop(0.85, '#c6c6c4');
    paint.addColorStop(1, '#6a6765');
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9300; i++) {
      const y = random() * h;
      ctx.fillStyle = 'rgba(39,33,29,' + (0.007 + random() * 0.022) + ')';
      ctx.fillRect(random() * w, y, 0.5 + random() * 2, 15 + random() * 190);
    }
    for (let i = 0; i < 22; i++) {
      const y = (h * i) / 22;
      ctx.fillStyle = 'rgba(57,59,56,.32)';
      ctx.fillRect(0, y, w, 1.1);
      ctx.fillStyle = '#fffbf7aa';
      ctx.fillRect(0, y + 2, w, 2);
      for (let x = 6; x < w; x += 11) {
        ctx.fillStyle = '#20232670';
        ctx.fillRect(x, y - 3, 1.6, 1.6);
      }
    }
    for (const cx of [208, 720]) {
      ctx.save();
      ctx.translate(cx, 1230);
      ctx.rotate(-Math.PI / 2);
      ctx.scale(1.32, 1);
      ctx.fillStyle = '#183856';
      ctx.font = 'bold 158px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('SPACEX', 0, 56);
      ctx.restore();
      const fx = cx - 85;
      for (let r = 0; r < 13; r++) {
        ctx.fillStyle = r % 2 ? '#fff' : '#b1343f';
        ctx.fillRect(fx, 389 + r * 7, 170, 7);
      }
      ctx.fillStyle = '#172c49';
      ctx.fillRect(fx, 389, 78, 49);
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 6; x++) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(fx + 4 + x * 12 + (y % 2) * 4, 392 + 5 * y, 2.5, 2.5);
        }
      ctx.fillStyle = '#3e454c';
      ctx.font = 'bold 38px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('B 10 68', cx, 2002);
    }
    for (let i = 0; i < 380; i++) {
      const x = random() * w,
        y = random() * h;
      ctx.fillStyle = '#30343955';
      ctx.fillRect(x, y, 2 + random() * 4, 1 + random() * 5);
    }
  });
}
function paintUpper() {
  return paint(768, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#ebedec';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    for (const x of [153, 537]) {
      ctx.save();
      ctx.translate(x, 500);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#133d68';
      ctx.font = 'bold italic 77px Arial';
      ctx.fillText('FALCON', -46, 32);
      ctx.fillStyle = '#ae3036';
      ctx.fillText('9', 161, 32);
      ctx.restore();
    }
    for (let y = 44; y < h; y += 204) {
      ctx.fillStyle = '#394e6344';
      ctx.fillRect(0, y, w, 1);
    }
  });
}
function engines(core, steel, black) {
  const bell = finish(0x55565a, 0.62, 0.38),
    rim = finish(0xd5c3a9, 0.57, 0.39),
    inner = finish(0x352e30, 0.28, 0.74);
  inner.side = T.BackSide;
  inner.map = paint(256, 256, (ctx, w, h) => {
    const soot = ctx.createLinearGradient(0, 0, 0, h);
    soot.addColorStop(0, '#17100e');
    soot.addColorStop(0.64, '#b9a89d');
    soot.addColorStop(0.91, '#f0dfcf');
    soot.addColorStop(0.98, '#a38564');
    ctx.fillStyle = soot;
    ctx.fillRect(0, 0, w, h);
    const random = seeded(615);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 4 ? '#220d093c' : '#fff8e723';
      ctx.fillRect(random() * w, 0, 0.5 + random(), h);
    }
    for (let j = 0; j < 47; j++) {
      ctx.fillStyle = j % 5 ? '#0000004a' : '#ffdbaf49';
      ctx.fillRect(0, j * 5.45, w, 1.66);
    }
  });
  const locations = [[0, 0]];
  for (let i = 0; i < 8; i++)
    locations.push([1.22 * Math.sin((i * tau) / 8), 1.22 * Math.cos((i * tau) / 8)]);
  for (const [x, z] of locations) {
    const mount = group(core, x, 0, z);
    profile(
      mount,
      bell,
      [
        [0.03, 0.45],
        [0.28, 0.41],
        [0.63, 0.305],
        [0.89, 0.17],
        [1.06, 0.23],
        [1.48, 0.26],
      ],
      24,
    );
    // Recessed, blackened interiors read as openings even on a backlit pass.
    profile(
      mount,
      inner,
      [
        [0.024, 0.426],
        [0.26, 0.387],
        [0.59, 0.297],
        [0.89, 0.155],
      ],
      24,
    );
    cylinder(mount, black, 0.821, 0.86, 0.208, 0.205, 0, 0, 24);
    profile(
      mount,
      rim,
      [
        [0.046, 0.421],
        [0.012, 0.421],
        [0.007, 0.436],
        [0.016, 0.458],
        [0.044, 0.458],
      ],
      24,
    );
    for (const [y, r] of [
      [0.35, 0.403],
      [0.13, 0.445],
      [0.66, 0.305],
      [1.1, 0.279],
    ])
      cylinder(mount, rim, y - 0.015, y + 0.016, r, r, 0, 0, 24, true);
    cylinder(mount, steel, 0.94, 1.56, 0.085, 0.085, 0.26, 0, 10);
    profile(
      mount,
      steel,
      [
        [1.25, 0.31],
        [1.226, 0.39],
        [1.24, 0.46],
        [1.33, 0.46],
      ],
      24,
    );
    for (let i = 0; i < 3; i++) {
      const a = (tau * i) / 3,
        dx = Math.cos(a),
        dz = Math.sin(a);
      beam(mount, steel, [dx * 0.321, 0.62, dz * 0.321], [dx * 0.37, 1.25, dz * 0.37], 0.041, true);
    }
    beam(mount, steel, [0.32, 0.65, 0], [0.32, 1.5, 0.24], 0.055, true);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const r = 1.59;
    cylinder(core, black, 1.186, 1.31, 0.163, 0.163, dx * r, dz * r, 12);
    cylinder(core, steel, 1.17, 1.22, 0.096, 0.096, dx * r, dz * r, 12);
    beam(core, rim, [dx * 0.47, 1.24, dz * 0.47], [dx * 1.45, 1.24, dz * 1.45], 0.032);
  }
  return locations;
}
function makeFin(booster, i, steel, dark) {
  const frame = group(booster, 0, 39.5, 0);
  frame.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
  const hinge = group(frame, 0, 0, 1.92);
  box(hinge, dark, 0, 0, 0.24, 0.58, 0.38, 0.64);
  for (const x of [-1.12, 1.12]) box(hinge, steel, x, 0, 1.25, 0.09, 0.27, 1.98);
  for (const z of [0.31, 2.18]) box(hinge, steel, 0, 0, z, 2.26, 0.27, 0.1);
  for (let j = -5; j <= 5; j++) box(hinge, steel, j * 0.2, 0, 1.21, 0.045, 0.24, 1.84);
  for (let j = 0; j < 9; j++) box(hinge, steel, 0, 0, 0.47 + j * 0.2, 2.19, 0.25, 0.04);
  batch(hinge);
  return hinge;
}
function makeLeg(booster, i, steel, black, carbon) {
  const frame = group(booster, 0, 0, 0);
  frame.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
  const mount = group(frame, 0, 2.3, 1.76);
  const span = 9.2;
  const leg = box(mount, carbon, 0, span / 2, 0, 1.9, span, 0.29);
  const pos = leg.geometry.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    if (pos.getY(j) > 0) pos.setX(j, pos.getX(j) * 0.18);
  }
  leg.geometry.computeVertexNormals();
  for (const side of [-1, 1]) {
    beam(mount, black, [side * 0.92, 0.06, 0.035], [side * 0.16, span, 0.035], 0.135, true);
    beam(mount, steel, [side * 0.72, 0, 0.1], [side * 0.54, 1.1, 0.1], 0.115, true);
  }
  box(mount, black, 0, span, 0, 0.58, 0.22, 0.42);
  batch(mount);
  const hydraulic = cylinder(frame, steel, 0, 1, 0.125, 0.125, 0, 0, 10);
  const sleeve = cylinder(frame, black, 0, 1, 0.175, 0.175, 0, 0, 10);
  const anchor = new T.Vector3(0, 11.94, 1.93);
  const localUp = new T.Vector3(0, 1, 0),
    direction = new T.Vector3();
  const angle = Math.acos(-(2.3 + footHeight - 0.16) / span);
  return (deployed) => {
    mount.rotation.x = deployed * angle + 0.019 * (1 - deployed);
    direction
      .set(0, 2.3 + span * Math.cos(mount.rotation.x), 1.76 + span * Math.sin(mount.rotation.x))
      .sub(anchor);
    const length = direction.length();
    direction.normalize();
    hydraulic.scale.y = length;
    sleeve.scale.y = length * 0.48;
    for (const rod of [hydraulic, sleeve]) {
      rod.position.copy(anchor).addScaledVector(direction, rod.scale.y / 2);
      rod.quaternion.setFromUnitVectors(localUp, direction);
    }
  };
}
export function makeVehicle(scene) {
  const body = group(scene),
    upper = group(scene);
  const core = group(body);
  const white = finish(0xf7f6f1, 0.09, 0.43),
    black = finish(0x111923, 0.45, 0.41);
  const carbon = finish(0x26282b, 0.17, 0.53),
    steel = finish(0x99a4aa, 0.68, 0.29);
  const paint = finish(0xffffff, 0.13, 0.48);
  paint.map = hullMap();
  const hull = cylinder(core, paint, 3.13, 38.2, radius, radius, 0, 0, 80);
  hull.rotation.y = -1.29;
  cylinder(core, carbon, 1.28, 3.2, 1.83, 1.85);
  cylinder(core, black, 38.18, splitHeight, 1.858, 1.858, 0, 0, 64, true);
  cylinder(core, black, 38.23, 38.3, 1.85);
  carbon.side = T.DoubleSide;
  cylinder(core, carbon, 38.23, splitHeight, 1.78, 1.78, 0, 0, 48, true);
  cylinder(core, steel, splitHeight - 0.12, splitHeight, 1.87, 1.87, 0, 0, 64, true);
  for (const y of [1.48, 2.9, 3.2, 13.78, 14.21, 21.7, 38.15, 40.6, 43.8]) {
    cylinder(core, y < 4 || y >= 38 ? steel : white, y - 0.055, y + 0.055, 1.875, 1.875, 0, 0, 64);
  }
  for (let j = 0; j < 4; j++) {
    const panel = group(core);
    panel.rotation.y = (j * Math.PI) / 2 + 0.86;
    box(panel, white, 0, 20.42, 1.854, 0.158, 33.66, 0.11);
    box(panel, steel, 0.084, 20.4, 1.865, 0.029, 33.9, 0.092);
    box(panel, carbon, 0, 41.43, 1.855, 0.27, 5.17, 0.14);
    box(panel, black, 0, 2.45, 1.86, 0.26, 1.34, 0.26);
    for (let k = 0; k < 22; k++) box(panel, steel, 0, 3.7 + k * 1.52, 1.92, 0.21, 0.05, 0.045);
    for (const y of [39.2, 43.2]) box(panel, steel, 0, y, 1.942, 0.26, 0.2, 0.13);
  }
  const positions = engines(core, steel, black);
  batch(core);
  const fins = [],
    legs = [];
  for (let i = 0; i < 4; i++) {
    fins.push(makeFin(body, i, steel, black));
    legs.push(makeLeg(body, i, steel, black, carbon));
  }
  const upperSkin = finish(0xffffff, 0.12, 0.48);
  upperSkin.map = paintUpper();
  cylinder(upper, upperSkin, 0, 12.15, 1.85, 1.85, 0, 0, 72).rotation.y = -1.29;
  profile(upper, white, [
    [12.1, 1.85],
    [13.85, 2.6],
    [14.01, 2.6],
    [20.64, 2.6],
    [21.35, 2.51],
    [22.21, 2.25],
    [23.04, 1.86],
    [23.85, 1.34],
    [24.6, 0.78],
    [25, 0.4],
    [25.28, 0.15],
    [25.3, 0],
  ]);
  cylinder(upper, steel, 13.77, 13.9, 2.6);
  cylinder(upper, steel, 0.025, 0.13, 1.872);
  profile(
    upper,
    steel,
    [
      [-3.43, 1.36],
      [-2.96, 1.28],
      [-2.06, 1.08],
      [-1.21, 0.66],
      [-0.72, 0.3],
      [0, 0.4],
    ],
    48,
  );
  const lining = finish(0x1a171a, 0.31, 0.68);
  lining.side = T.BackSide;
  profile(
    upper,
    lining,
    [
      [-3.426, 1.326],
      [-2.95, 1.251],
      [-2.05, 1.056],
      [-1.21, 0.631],
      [-0.74, 0.28],
    ],
    48,
  );
  profile(
    upper,
    steel,
    [
      [-3.41, 1.32],
      [-3.44, 1.335],
      [-3.44, 1.36],
      [-3.42, 1.37],
    ],
    48,
  );
  cylinder(upper, black, -0.93, -0.89, 0.47, 0.45);
  for (const side of [-1, 1]) {
    box(upper, steel, side * 2.594, 17.29, 0, 0.034, 6.73, 0.058);
    for (let i = 0; i < 9; i++)
      box(upper, carbon, side * 2.614, 14.35 + i * 0.72, 0, 0.045, 0.19, 0.12);
  }
  for (let i = 0; i < 24; i++) {
    const cap = group(upper);
    cap.rotation.y = (i * tau) / 24;
    box(cap, carbon, 0, 20.02, 2.594, 0.065, 0.083, 0.032);
    box(cap, steel, 0, 14.1, 2.6, 0.075, 0.18, 0.04);
  }
  // Reflected sky along grazing angles. Keep the carbon, paint and metal
  // response separate and retain Three's directional and point lights.
  for (const material of [white, black, carbon, steel, paint, upperSkin]) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.1);
        vec3 rimColor=mix(vec3(.10,.36,.79),vec3(1.,.59,.29),smoothstep(-.7,.84,normal.x));
        outgoingLight+=rimColor*fresnel*.77;
        #include <opaque_fragment>`,
      );
    };
  }
  batch(upper);
  const forward = new T.Vector3(),
    axis = new T.Vector3(),
    middle = new T.Vector3(0, 22, 0);
  const paintClean = new T.Color(0xffffff),
    soot = new T.Color(0xa59d94);
  function update(state) {
    const { separation, t, pitch } = state;
    body.rotation.z = -pitch;
    axis.set(Math.sin(pitch), Math.cos(pitch), 0);
    body.position.copy(middle).addScaledVector(axis, -22);
    for (const fin of fins) fin.rotation.x = Math.PI * 0.48 * (1 - state.fins);
    for (const move of legs) move(state.legs);
    paint.color.copy(paintClean).lerp(soot, smooth(66, 75, t));
    upper.visible = separation < 14;
    if (upper.visible) {
      const angle = separation ? stagingPitch : pitch;
      forward.set(Math.sin(angle), Math.cos(angle), 0);
      const offset = 2.65 * separation + 1.85 * Math.max(0, separation - 2.25) ** 2;
      upper.position.copy(middle).addScaledVector(forward, splitHeight - 22 + offset);
      upper.rotation.z = -angle;
    }
  }
  return { body, upper, update, positions, axis };
}

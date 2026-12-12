/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  mount,
  batchMotion,
  glints,
  lit,
  metal,
  sign,
  canvasMap,
  tiled,
  mesh,
} from '../../shared/voyage/fabric.js';
import { seed, mix } from '../../shared/voyage/math.js';
import { table, yardZ, cranes, crane, wheelAngle } from './voyage.js';
const oxide = 0xc63821,
  orange = 0xf05a2b,
  pale = 0xfbdcb1,
  white = 0xece3d4,
  cable = 0x2c313a,
  carbon = 0x2b3946,
  yellow = 0xffb433;
const half = Math.PI / 2;
// Selectively fade foreground steel only in the tracked cameras. Ground,
// neighbouring cargo and the target itself always keep their depth and edges.
function structure(ctx, b) {
  if (!ctx.girder) {
    const paint = ctx.fabric.paint.clone();
    ctx.girder = paint;
    ctx.clearance = { value: 0 };
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.clearance = ctx.clearance;
      shader.fragmentShader =
        'uniform float clearance;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      if(clearance>0. && vViewPosition.z<clearance){
        float x=length(vViewPosition.xy)/max(.01,vViewPosition.z);
        float f=1.-smoothstep(.245,.50,x);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(grain<f*.967)discard;
      }
    `,
        );
    };
  }
  for (const obj of b.flush()) if (obj.material === ctx.fabric.paint) obj.material = ctx.girder;
}
function bogie(b, x, z, yaw = 0) {
  const cx = Math.cos(yaw),
    cz = -Math.sin(yaw);
  b.box(x, 4.9, z, 8.1, 1.7, 1.59, oxide, 0, yaw);
  for (let j = -3; j <= 3; j += 1.5)
    b.disc(x + cx * j, 4.14, z + cz * j, 0.61, 1.84, carbon, 10, half, yaw);
  for (const side of [-1, 1])
    b.box(x + side * 4.06 * cx, 5.16, z + side * 4.06 * cz, 0.24, 0.9, 1.65, yellow, 0, yaw);
}
function spreader(ctx, parent, top, across = false) {
  const root = mount(parent),
    head = mount(root),
    box = mount(root);
  const b = ctx.fabric.batch(head),
    f = ctx.fabric.batch(box);
  const lamps = [];
  b.box(0, 0, 0, 12.6, 1.2, 4.1, carbon);
  b.box(0, 0.6, 0, 11.5, 0.9, 4.6, orange);
  for (const x of [-5, 5])
    for (const z of [-1.9, 1.9]) b.disc(x, 0.32, z, 0.67, 0.7, 0x1a2631, 12, half);
  b.box(0, 1.48, 0, 5.9, 1.25, 3.45, pale);
  if (!across) {
    b.box(5.18, -2.17, 0, 2.7, 3.37, 3.57, white);
    b.box(5.21, -2.16, 0, 2.85, 2.27, 3.85, metal(0x17344f, 0.44, 0.13));
    b.box(5.14, -1.02, 0, 3.1, 0.24, 4.2, orange);
  }
  b.flush();
  f.box(0, 0.36, 0, 12.3, 0.64, 2.33, yellow);
  f.box(0, 0.86, 0, 9.67, 0.46, 1.8, carbon);
  const wires = mount(root),
    w = ctx.fabric.batch(wires, false);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = i * 4.4,
        z = j * 0.84;
      f.box(i * 5.87, 0.51, j * 1.03, 0.7, 1.09, 0.37, carbon);
      f.disc(x, 0.93, z, 0.34, 0.22, oxide, 12, half);
      for (const s of [-1, 1]) w.box(x + s * 0.27, 0.5, z, 0.061, 1, 0.061, cable);
      lamps.push([x, -0.57, z, 4.15, 0xffde9c]);
    }
  f.flush();
  w.flush();
  glints(head, lamps, ctx.pixels, 0.88);
  return (p, y) => {
    root.position.z = p;
    head.position.y = top;
    box.position.y = y;
    wires.position.y = y + 1;
    wires.scale.y = Math.max(0.01, top - y - 1);
  };
}
function quayCrane(ctx, bank, index) {
  const root = mount(bank, cranes[index]);
  const b = ctx.fabric.batch(root),
    lamps = [];
  const steel = index === 1 ? orange : 0xdf4527;
  const hot = lit(0xff4829, 3.2),
    lumen = lit(0xffdaa2, 2.4);
  for (const side of [-1, 1]) {
    const x = 10.1 * side,
      k = 3.47 * side;
    for (const edge of [-4.2, -34.2]) {
      bogie(b, x, edge);
      const seat = edge > -10 ? -4.2 : -27;
      b.beam([x, 5.4, edge], [x * 0.83, 29, seat], 2.3, steel);
      b.beam([x * 0.83, 29, seat], [k, 52, -11.8], 2.22, steel);
      b.beam([x * 0.83, 29, seat], [x * 0.83, 31, -17], 1.26, oxide);
      b.beam([x, 16.86, edge], [x * 0.82, 27, -18], 0.82, oxide);
      b.box(0, 28.1, edge > -10 ? -4.2 : -29.5, 19.3, 1.5, 1.81, oxide);
    }
    b.beam([x * 0.77, 27.98, -29], [x * 0.77, 27.98, -3], 2.88, oxide);
    b.box(x, 26.62, -19.21, 1.34, 1.1, 31.62, steel);
    b.box(x, 27.29, -19.21, 1.67, 0.27, 30.65, carbon);
    b.box(x * 0.81, 29, -16.9, 0.83, 0.86, 28.9, white);
    b.beam([x * 0.85, 28, -29.6], [k, 55, -46], 1.48, steel);
    b.beam([x * 0.85, 28, -4.22], [k, 54, -3.5], 1.8, oxide);
    // Backstays, hinged outreach and A-frame.
    b.beam([k, 55, -26], [k, 87, -6], 1.71, oxide);
    b.beam([k, 54, 1.12], [k, 87, -6], 1.66, steel);
    b.beam([k, 66, -2], [k, 66, -19], 1, steel);
    b.beam([k, 76, -3.44], [k, 76, -12.3], 0.73, steel);
    b.beam([k, 53, -23], [k, 69, -5.2], 0.61, steel);
    for (const z of [-55, -45, 23, 38, 57.7]) {
      b.beam([k, 86.35, -5.84], [k, 55, z], 0.19, 0x363f45);
      b.beam([k, 85.85, -5.84], [k, 55, z + 0.84], 0.13, 0xe4c3a5);
    }
    b.box(k, 52, -25, 1.25, 3.3, 62.3, steel);
    for (let i = 0; i < 10; i++) {
      b.box(k, 52, 8.68 + i * 5.4, 1.2, 2.83, 5.41, i > 6 && i % 2 === 0 ? white : steel);
      b.beam([k, 53.46, 5.94 + i * 5.4], [k, 55.52, 8.65 + i * 5.4], 0.33, oxide);
      b.beam([k, 53.46, 11.33 + i * 5.4], [k, 55.52, 8.65 + i * 5.4], 0.33, oxide);
    }
    b.box(k, 55.54, 3, 1.23, 0.46, 115, steel);
    b.box(k * 1.15, 56.71, 3, 0.063, 0.082, 115, white);
    b.box(k, 55.96, 3, 1.28, 0.18, 115, carbon);
    for (let i = -55; i <= 60; i += 2) b.box(k * 1.15, 56.3, i, 0.08, 0.92, 0.07, white);
    for (let i = -50; i <= 57; i += 8) {
      b.box(0, 55.4, i, 6.8, 0.45, 0.43, oxide);
      b.beam([k, 55.4, i], [0, 55.4, i + 4], 0.21, steel);
      if (i % 16 === -2 || i % 16 === 14) {
        b.box(k, 50.11, i, 0.6, 0.18, 1.6, lumen);
        lamps.push([k, 49.87, i, 6.28, 0xffdab0]);
      }
    }
    for (const z of [-51, -13, 30, 59]) lamps.push([k, 56.83, z, 6.26, 0xfb5134]);
    b.box(k, 86.83, -6, 2.26, 1.73, 3.01, white);
    b.box(k, 88, -6, 0.51, 0.54, 0.51, hot);
    lamps.push([k, 88.21, -6, 12.8, 0xff3217]);
    // Stair tower, land side.
    for (let i = 0; i < 10; i++) {
      const h = 6.3 + i * 4.53;
      b.box(x, h, -34, 2.56, 0.35, 4.19, carbon);
      b.beam(
        [x, h, -34 + 1.73 * (i % 2 ? -1 : 1)],
        [x, h + 4.53, -34 - 1.73 * (i % 2 ? -1 : 1)],
        0.91,
        white,
      );
    }
    for (const delta of [-1, 1]) b.box(x, 28.3, -34 + delta * 2, 0.19, 45, 0.23, oxide);
  }
  b.box(0, 86, -6, 9, 2.27, 2.69, steel);
  b.box(0, 66, -2, 7.7, 0.82, 0.82, oxide);
  b.box(0, 53, -54, 11.7, 5.12, 6.44, white);
  b.box(0, 58.61, -39, 11.1, 6.82, 17.9, white);
  b.box(0, 62.1, -39, 11.7, 0.54, 18.2, steel);
  for (let i = 0; i < 5; i++) b.box(0, 57.62 + i * 0.54, -29.93, 9, 0.28, 0.42, 0x354859);
  for (const side of [-1, 1])
    sign(root, 'TC / 0' + (index + 1), 13.45, 4.43, [side * 5.58, 59, -39], half * side, '#12293c');
  structure(ctx, b);
  const beacons = glints(root, lamps, ctx.pixels);
  const lift = spreader(ctx, root, 51);
  return {
    root,
    frame(m, night, t) {
      const pos = index === 1 ? m : crane((m.t + (index === 0 ? 36 : 81)) % 116);
      lift(pos.z, pos.y);
      beacons.material.uniforms.power.value =
        (0.35 + night * 0.72) * (0.88 + 0.14 * Math.sin(3.2 * t + index));
    },
  };
}
function railCrane(ctx, bank, x, z, powered = false) {
  const root = mount(bank, x, 0, z),
    b = ctx.fabric.batch(root);
  const paint = powered ? 0x209dac : 0x367e9b;
  for (const dx of [-17.1, 17.1]) {
    for (const dz of [-5.41, 5.41]) {
      bogie(b, dx, dz, half);
      b.beam([dx, 5.2, dz], [dx, 27, dz * 0.58], 1.25, paint);
      b.beam([dx, 18.2, dz * 0.74], [dx, 25.1, dz * 0.46], 0.45, paint);
      b.beam([dx, 17.4, dz * 0.77], [0.68 * dx, 26.5, dz * 0.64], 0.84, paint);
      b.box(dx * 0.43, 26.74, dz * 0.64, 17.3, 1.74, 1.25, white);
    }
    b.box(dx, 6.4, 0, 1.6, 1.68, 14.7, paint);
    b.box(dx, 26, 0, 1.58, 2.13, 9, paint);
  }
  for (const sign of [-1, 1]) b.box(0, 28.6, sign * 3.5, 38, 2.55, 1.61, paint);
  b.box(0, 28, 0, 38, 0.44, 7.8, carbon);
  b.box(10, 30.2, 0, 7.7, 3.6, 6.56, white);
  structure(ctx, b);
  const trolley = mount(root);
  trolley.rotation.y = half;
  const lift = spreader(ctx, trolley, 27.6, true);
  return (m) => lift(powered ? m.rx - x : 10 * Math.cos(m.t * 0.09 + x), powered ? m.ry : 24);
}
function agv(ctx, parent) {
  const b = ctx.fabric.batch(parent),
    light = lit(0xffc360, 2.7);
  b.round(0, 0.95, 0, 14.42, 1.06, 3.15, 0.22, yellow);
  b.box(0, 0.41, 0, 13.92, 0.42, 2.98, 0x18222b);
  b.box(7.12, 0.89, 0, 0.3, 0.65, 2.86, carbon);
  b.box(7.34, 0.62, 0, 0.16, 0.21, 2.9, 0xf59b0c);
  b.box(7.24, 1.38, 0, 0.1, 0.18, 2.9, 0xe0ad25);
  b.box(7.36, 0.925, 0, 0.26, 0.32, 1.13, 0x1f3548);
  b.disc(6.4, 1.74, 0, 0.27, 0.44, 0x345668);
  const tail = lit(0xff2521, 2);
  b.box(0, 1.49, 0, 12.68, 0.18, 2.67, carbon);
  for (const side of [-1, 1]) {
    for (const x of [-5.4, -3.76, 3.76, 5.4]) {
      b.disc(x, 0.63, side * 1.44, 0.63, 0.61, 0x121b23, 16, half);
      b.disc(x, 0.63, side * 1.78, 0.34, 0.17, 0x5d6468, 12, half);
      b.disc(x, 0.63, side * 1.86, 0.19, 0.13, 0xcfad56, 12, half);
    }
    for (let k = -3; k <= 3; k++)
      b.box(k * 0.69, 1, 1.59 * side, 0.16, 0.73, 0.08, carbon, 0, 0, -0.36);
    b.box(side * 6.84, 1.6, 0, 0.6, 0.35, 3.03, 0xffb323);
    b.box(7.25, 1.11, side * 1.06, 0.18, 0.28, 0.72, light);
    b.box(-7.2, 1.11, side * 1.06, 0.18, 0.28, 0.72, tail);
  }
  b.flush();
}
function hubDetails(ctx, truck) {
  const wheels = [],
    pieces = [];
  for (const side of [-1, 1]) {
    const axles = [];
    for (const x of [-5.4, -3.76, 3.76, 5.4]) {
      const pivot = mount(truck, x, 0.63, side * 1.784);
      const b = ctx.fabric.batch(pivot, false);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        b.disc(
          0.265 * Math.cos(a),
          0.265 * Math.sin(a),
          0.095 * side,
          0.031,
          0.043,
          0x38414a,
          6,
          half,
        );
        b.box(
          0.447 * Math.cos(a),
          0.447 * Math.sin(a),
          -0.033 * side,
          0.091,
          0.038,
          0.027,
          i === 0 ? 0xd0ad58 : 0x32373b,
          0,
          0,
          a,
        );
      }
      pieces.push(...b.flush());
      axles.push(pivot);
    }
    wheels.push({ side, axles });
  }
  const sync = batchMotion(truck, pieces, 1.1);
  return (t) => {
    for (const { side, axles } of wheels) {
      const spin = wheelAngle(t, side);
      for (const axle of axles) axle.rotation.z = spin;
    }
    sync();
  };
}
export function terminal(ctx, boxes) {
  const { scene, fabric } = ctx;
  const quay = mount(scene),
    rails = mount(scene);
  const lifts = cranes.map((_, i) => quayCrane(ctx, quay, i));
  const railLift = railCrane(ctx, rails, 92, yardZ, true);
  const other = [
    [-165, -76],
    [-36, -98],
    [222, -77],
    [-208, -192],
    [42, -233],
  ].map(([x, z]) => railCrane(ctx, rails, x, z));
  // The frames are fixed. Only the bridge trolleys, cables and spreaders
  // need a transform update. The quay stays separately pickable.
  function assemble(bank) {
    const moving = [],
      fixed = [];
    bank.traverse((part) => {
      if (part.isInstancedMesh) (part.parent.parent === bank ? fixed : moving).push(part);
    });
    batchMotion(bank, fixed, 0);
    return batchMotion(bank, moving, 96);
  }
  const moveQuay = assemble(quay),
    moveRails = assemble(rails);
  const cargo = mount(scene),
    body = fabric.batch(cargo);
  boxes.put(body, 0, 0, 0, 0xff9621);
  for (const side of [-1, 1]) {
    body.box(0, 2.64, 1.21 * side, 12.17, 0.095, 0.1, lit(0xffaf31, 2.36));
    body.box(6.07 * side, 2.64, 0, 0.11, 0.095, 2.47, lit(0xffaf31, 2.36));
  }
  body.flush();
  sign(cargo, 'TC • 9018', 6.68, 1.68, [0, 2.714, 0], 0, '#3a210d', -half);
  const truck = mount(scene);
  agv(ctx, truck);
  const signal = glints(
    truck,
    [
      [7.46, 1.1, 1.05, 1.96, 0xffebc3],
      [7.46, 1.1, -1.05, 1.96, 0xffecbf],
      [-7.46, 1.1, -1.05, 3.7, 0xff4433],
      [-7.46, 1.1, 1.05, 3.7, 0xff4433],
    ],
    ctx.pixels,
  );
  const motorcade = Array.from({ length: 9 }, (_, i) => {
    const o = truck.clone();
    scene.add(o);
    if (i % 3 !== 0) {
      const deck = fabric.batch(o);
      boxes.put(deck, 0, 1.58, 0, [0x197c95, 0xc03f24, 0x357273][i % 3]);
      deck.flush();
    }
    return o;
  });
  const spin = hubDetails(ctx, truck);
  const moveFleet = batchMotion(
    scene,
    motorcade.flatMap((o) => o.children),
    386,
  );
  return {
    quay,
    truck,
    cargo,
    frame(m, t, n) {
      lifts.forEach((l) => l.frame(m, n, t));
      railLift(m);
      other.forEach((f) => f(m));
      moveQuay();
      moveRails();
      cargo.position.set(m.cargo.x, m.cargo.y, m.cargo.z);
      cargo.rotation.y = m.cargo.yaw;
      truck.position.set(m.agv.x, table, m.agv.z);
      truck.rotation.y = m.agv.yaw;
      spin(t);
      signal.material.uniforms.power.value = 1 + n;
      motorcade.forEach((o, i) => {
        const sign = i < 5 ? 1 : -1;
        o.position.set(
          sign * (((t * (i < 5 ? 4.5 : 5.6) + i * 132 + 114) % 680) - 340),
          table,
          i < 5 ? -13.9 : -151,
        );
        o.rotation.y = sign > 0 ? 0 : Math.PI;
      });
      moveFleet();
    },
  };
}
export function pier(ctx) {
  const { scene, fabric, pixels } = ctx,
    b = fabric.batch(scene, false),
    rng = seed(11);
  const lamps = [];
  const asphalt = canvasMap(512, 512, (c, w, h) => {
    const colors = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const n = (rng() - 0.5) * 23;
      colors.data.set([92 + n, 100 + n, 102 + n, 255], i * 4);
    }
    c.putImageData(colors, 0, 0);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#0b172457';
      c.fillRect(i * 128, 0, 1.6, 512);
      c.fillRect(0, i * 128, 512, 1.6);
    }
    c.fillStyle = '#d5d1c4';
    c.fillRect(0, 12, w, 1.9);
    c.fillStyle = '#fcc058';
    c.fillRect(0, 495, w, 2.48);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#fcecc8';
      c.fillRect(i * 128, 257, 54, 2);
    }
  });
  tiled(asphalt, 25, 12);
  const apron = mesh(
    scene,
    new T.PlaneGeometry(820, 390),
    metal(0xdedede, 0.15, 0.89, { map: asphalt }),
    0,
    table,
    -195,
    false,
  );
  apron.rotation.x = -half;
  b.box(0, 1.18, -195, 821, 4.58, 390, 0x5a6464);
  for (const z of [-4, -34]) {
    b.box(0, table + 0.02, z, 790, 0.09, 0.36, 0x333b44);
    b.box(0, table + 0.09, z, 790, 0.16, 0.16, 0x8a9c9f);
  }
  for (let i = -395; i < 395; i += 6) {
    b.box(i, table, -0.22, 3, 0.63, 0.64, yellow);
    b.box(i + 3, table, -0.22, 3, 0.63, 0.64, carbon);
    b.box(i, 1.44, 0.3, 2.34, 3, 0.91, 0x27313c);
    if (i % 2) b.disc(i, 4.23, -1.09, 0.29, 1.21, 0x373b42);
  }
  for (let i = -335; i < 365; i += 42)
    for (const z of [-43, -158, -303]) {
      b.disc(i, 17.9, z, 0.171, 28.4, 0x898d8b);
      b.disc(i, 32.1, z, 1.75, 0.44, 0x464752);
      for (const dx of [-1, 1]) lamps.push([i + dx, 32.1, z, 10.2, 0xffcd83]);
    }
  for (let i = -7; i <= 7; i++) {
    b.box(i * 49, 12, -324, 44, 18, 43, 0x838a90);
    b.box(i * 49, 21.48, -324, 45, 1.44, 44, 0x4e626c);
    for (let j = 0; j < 4; j++) b.box(i * 49 - 17 + j * 11, 9, -302, 6.8, 10.5, 1, 0x36434e);
  }
  // Distant breakwater with staggered towers and a long cable-stayed bridge.
  b.box(-494, 2, -102, 186, 10, 936, 0x364654);
  const facade = metal(0xffffff, 0.56, 0.34);
  const city = { value: 0 };
  facade.onBeforeCompile = (shader) => {
    shader.uniforms.cityDark = city;
    shader.vertexShader =
      'varying vec3 wall;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    wall=(instanceMatrix*vec4(position,1.)).xyz;
   `,
      );
    shader.fragmentShader =
      'uniform float cityDark;varying vec3 wall;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
     vec2 uv=vec2(wall.x-wall.z,wall.y)*vec2(.42,.34);
     vec2 tile=fract(uv);
     float window=(1.-smoothstep(.27,.40,abs(tile.x-.5)))*(1.-smoothstep(.23,.41,abs(tile.y-.5)));
     float id=fract(sin(dot(floor(uv),vec2(.813,4.67)))*425.42);
     float sky=step(.8,abs(normal.y));
     diffuseColor.rgb*=1.-.48*window*(1.-sky);
     totalEmissiveRadiance+=window*step(.72,id)*(.06+.58*cityDark)*mix(vec3(.26,.52,.9),vec3(1.,.65,.23),step(.86,id))*(1.-sky);
   `,
      );
  };
  for (let i = 0; i < 240; i++) {
    const h = 8 + rng() ** 3 * 69,
      x = i % 2 ? -405 - rng() * 134 : rng() * 975 - 482,
      z = i % 2 ? rng() * 550 - 301 : -371 - rng() * 123,
      w = 9 + rng() * 23;
    b.box(x, h / 2, z, w, h, w, [facade, 0x4f6278]);
    if (i % 4 === 0) b.disc(x, h + 7, z, 0.62, 14, 0x596973);
    for (let j = 0; j < h / 7; j++)
      lamps.push([x + (rng() - 0.5) * w, h * rng(), z + w * 0.505, 3, 0xffd6a3]);
  }
  b.box(-5, 27.25, 512, 1386, 3.25, 17.25, 0x454e57);
  for (let i = -550; i <= 550; i += 55) b.box(i, 12, 512, 4, 28, 9, 0x58626e);
  for (const tx of [-185, 185]) {
    b.box(tx, 59, 510, 6, 118, 6.86, 0x65717b);
    for (let j = 1; j <= 14; j++)
      for (const dir of [-1, 1])
        b.beam([tx, 117 - j * 2.8, 510], [tx + j * dir * 12, 28, 510], 0.43, 0x6e7383);
  }
  b.flush();
  const lights = glints(scene, lamps, pixels, 1.2);
  lights.userData.city = city;
  return lights;
}

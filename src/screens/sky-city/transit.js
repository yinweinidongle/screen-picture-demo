/* SPDX-License-Identifier: MIT */
import {
  T,
  V,
  mount,
  mesh,
  metal,
  lit,
  canvasMap,
  plate,
  shade,
  shape,
  pass,
  coords,
  mod,
  cos,
  sin,
  tau,
  generate,
  glints,
  currents,
} from '../../shared/frontier/world.js';
import { hubs } from './flow.js';
const blue = 0x293d54,
  white = 0xbfcbd6,
  coal = 0x111a27,
  rail = 0x597184;
const windowGlass = () => metal(0x152739, 0.71, 0.152, { envMapIntensity: 1.8 });
const cyan = () => lit(0x63e0ff, 2.8);
function platform(ctx, group) {
  const b = ctx.fabric.batch(group, false),
    ivory = lit(0xffe3b4, 2.28),
    ice = cyan(),
    amber = lit(0xff912c, 2.57);
  const glass = windowGlass(),
    line = metal(0x8092a7, 0.69, 0.298);
  const lamp = [];
  b.box(0, -0.59, 0, 176, 0.52, 19, coal);
  for (const side of [-1, 1]) {
    b.box(0, 0.098, side * 5.65, 175, 0.942, 5.7, rail);
    b.box(0, 0.58, side * 2.91, 159, 0.031, 0.257, amber);
    b.box(0, 0.51, side * 2.8, 163, 0.081, 0.05, ivory);
    b.box(0, 1.8, side * 8.42, 175, 4.9, 0.32, blue);
    b.box(0, 2, side * 8.22, 142, 1.92, 0.12, glass);
    for (let i of [-1, 1]) {
      const z = side * 1.347 + i * 0.517;
      b.box(0, -0.12, z, 162, 0.216, 0.149, line);
      b.box(0, 0.002, z, 162, 0.039, 0.204, line);
    }
    for (let k = -62; k <= 62; k++) b.box(k * 0.729, -0.236, side * 1.347, 0.21, 0.146, 1.72, blue);
    b.box(0, 0.18, side * 2.76, 166, 0.14, 0.119, ice);
    for (let y of [1.04, 2.98, 3.75])
      b.box(0, y, side * 8.14, 141, 0.086, 0.114, y === 2.98 ? ice : rail);
    for (let q = 0; q < 4; q++) b.box(0, 0.572, side * (3.58 + q * 1.19), 144, 0.012, 0.014, blue);
    for (let k = -36; k <= 36; k++) {
      const x = k * 1.84;
      b.box(x, 0.573, side * 5.64, 0.018, 0.016, 5.61, blue);
      for (let j = 0; j < 4; j++)
        b.box(x + j * 0.46, 0.601, side * 3.319, 0.22, 0.015, 0.059, ivory);
      if (k % 2 === 0) {
        b.box(x, 2.44, side * 5.74, 0.242, 3.88, 0.41, white);
        b.box(x + 0.129, 2.77, side * 5.74, 0.03, 1.2, 0.28, ice);
        b.box(x, 1.27, side * 5.74, 0.261, 0.41, 0.429, blue);
        b.box(x, 1.49, side * 5.74, 0.269, 0.043, 0.43, ivory);
      }
    }
    for (let j = -4; j <= 4; j++)
      b.box(
        0,
        4.84 - Math.abs(j) * 0.138,
        side * (4.28 + j * 0.89),
        149,
        0.038,
        0.077,
        j % 2 ? rail : ivory,
      );
  }
  // Continuous tunnel liner under the ribs, with a soft range fade.
  const tunnel = shape(52, 2, (u, v) => [
    (v - 0.5) * 160,
    3 + 2.04 * sin(u * Math.PI),
    8.52 * cos(u * Math.PI),
  ]);
  const pat = shade(
    {},
    pass,
    coords +
      `void main(){float d=abs(fract(worldPoint.x*.89)-.5);
 vec3 shade=vec3(.016,.031,.061)*(.72+.5*sin(worldPoint.z*4.)+.14*cos(worldPoint.x*6.));
 gl_FragColor=vec4(shade*(.82+smoothstep(.03,.12,d)),1.);}`,
    { side: T.DoubleSide },
  );
  mesh(group, tunnel, pat, 0, 0, 0, false);
  for (let i = -13; i <= 13; i++) {
    const x = i * 3.68;
    for (let k = 0; k < 18; k++) {
      const point = (t) => [
        x,
        3.19 + 1.5 * sin((t * Math.PI) / 18),
        7.98 * cos((t * Math.PI) / 18),
      ];
      b.beam(point(k), point(k + 1), 0.15, line, 0.22);
    }
    for (const s of [-1, 1]) {
      lamp.push([x, 4.27, s * 3.24, 0.69, 0x84ebff]);
      b.box(x, 3.1, s * 7.95, 0.223, 2.04, 0.121, rail);
      b.box(x, 3.45, s * 4.634, 1.848, 0.48, 0.129, coal);
      b.box(x, 3.72, s * 4.634, 1.871, 0.037, 0.156, ice);
      b.box(x - 0.67, 3.43, s * 4.557, 0.34, 0.305, 0.026, amber);
    }
  }
  b.flush();
  glints(group, lamp, ctx.pixels, 3.71);
  const branding = hubs.map((h) => {
    const g = mount(group);
    const label = canvasMap(1024, 192, (c, w, h2) => {
      c.fillStyle = '#0a1529';
      c.fillRect(0, 0, w, h2);
      c.fillStyle = '#56ddfb';
      c.fillRect(0, 0, 157, h2);
      c.fillStyle = '#0a1529';
      c.font = 'bold 93px Arial';
      c.fillText('M', 37, 127);
      c.fillStyle = '#fbfcff';
      c.font = 'bold 79px system-ui,sans-serif';
      c.fillText(h.name + '站', 211, 120);
      c.font = 'bold 56px Arial';
      c.fillText(h.code + '   /   01     →', 574, 116);
    });
    for (let x of [-14.7, -3.68, 7.36, 18.4])
      plate(g, label, 3.64, 0.68, [x, 3.43, -4.418], 0, 0, true);
    return g;
  });
  return (i) => branding.forEach((g, k) => (g.visible = i === k));
}
function train(ctx, group, side) {
  const car = mount(group),
    b = ctx.fabric.batch(car, false),
    glass = windowGlass(),
    lamp = cyan(),
    shell = metal(0xcde1e9, 0.497, 0.239),
    gold = lit(0xff9a38, 2.9);
  const bulbs = [];
  for (let k = 0; k < 6; k++) {
    const x = -k * 5.54;
    b.round(x, 1.144, 0, 5.33, 1.555, 1.894, 0.254, shell);
    b.box(x, 0.57, 0, 5.3, 0.174, 1.912, blue);
    b.box(x, 0.68, 0, 5.29, 0.059, 1.916, lamp);
    b.round(x, 1.948, 0, 3.92, 0.181, 1.358, 0.063, rail);
    b.box(x, 0.301, 0, 4.474, 0.28, 1.412, coal);
    for (const d of [-1, 1]) {
      b.box(x, 1.32, d * 0.945, 5.052, 0.596, 0.039, glass);
      b.box(x, 1.625, d * 0.949, 4.92, 0.034, 0.042, gold);
      for (let l = -5; l <= 5; l++) {
        b.box(x + 0.44 * l, 1.32, d * 0.968, 0.032, 0.61, 0.019, shell);
        b.box(x + 0.44 * l, 1.539, d * 0.975, 0.338, 0.036, 0.026, l % 3 === 0 ? gold : lamp);
      }
      for (let l of [-1, 1]) {
        b.box(x + l * 1.683, 1.083, d * 0.973, 0.649, 1.183, 0.046, rail);
        b.box(x + l * 1.683, 1.242, d * 0.999, 0.51, 0.693, 0.025, glass);
        b.box(x + l * 1.683, 1.051, d * 1.017, 0.025, 1.119, 0.024, blue);
        b.disc(x + 0.45 * l, 0.238, d * 0.497, 0.221, 0.145, coal, 12, Math.PI * 0.5);
      }
    }
    if (k < 5) b.box(x - 2.741, 1.078, 0, 0.524, 1.173, 1.579, coal);
  }
  b.ball(2.22, 0.962, 0, 1.58, 0.66, 0.914, shell, 22);
  b.ball(2.648, 1.371, 0, 0.943, 0.488, 0.885, glass, 24, 0, 0, -0.31);
  b.box(3.59, 0.72, 0, 0.149, 0.078, 0.99, lamp);
  for (let k of [-1, 1]) {
    b.ball(3.53, 0.945, k * 0.443, 0.126, 0.072, 0.166, lit(0xc2f8ff, 4), 12);
    bulbs.push([3.67, 0.944, k * 0.452, 0.983, 0x91eaff]);
  }
  b.flush();
  glints(car, bulbs, ctx.pixels, 5.3);
  car.rotation.y = side === 1 ? 0 : Math.PI;
  return (time) => {
    const t = mod(time + (side === 1 ? 0 : 6.34), 21);
    const travel =
      t < 6.8 ? 1.65 - 0.73 * (t - 6.8) ** 2 : t < 10.6 ? 1.65 : 1.65 + 0.67 * (t - 10.6) ** 2;
    car.position.set(side * travel, 0, side * 1.347);
  };
}
export function metro(ctx, group) {
  const name = platform(ctx, group),
    east = train(ctx, group, 1),
    west = train(ctx, group, -1);
  return (s) => {
    name(s.hub);
    east(s.t + 5.76);
    west(s.t + 5.76);
  };
}
function shuttle(ctx) {
  const g = new T.Group(),
    b = ctx.fabric.batch(g, false),
    shell = metal(0xcde7f4, 0.58, 0.26),
    glass = windowGlass(),
    turquoise = cyan();
  b.ball(0, 0, 0, 0.43, 0.29, 1.09, shell, 20);
  b.ball(0, 0.087, 0.105, 0.417, 0.271, 0.871, glass, 20);
  b.box(0, -0.065, 0, 0.817, 0.127, 1.005, 0x222e46);
  for (let i = -2; i < 3; i++) b.hoop(0, 0.014, i * 0.181, 0.413, 0.011, shell, 0, 0, 0, 22);
  for (let s of [-1, 1]) {
    b.box(s * 0.39, 0.011, -0.235, 0.098, 0.082, 0.66, turquoise);
    b.box(s * 0.19, -0.044, 0.929, 0.169, 0.058, 0.096, lit(0xffdbad, 3.3));
    b.box(s * 0.219, -0.054, -0.91, 0.134, 0.061, 0.135, lit(0xff4e1e, 3.46));
    for (const d of [-1, 1]) {
      b.pipe([0, -0.1, d * 0.33], [s * 0.91, 0.012, d * 0.604], 0.061, shell, 7);
      b.hoop(s * 0.902, 0.017, d * 0.612, 0.311, 0.038, blue, Math.PI * 0.5, 0, 0, 22);
      b.hoop(s * 0.902, 0.045, d * 0.612, 0.314, 0.014, turquoise, Math.PI * 0.5, 0, 0, 22);
      b.disc(s * 0.902, 0.027, d * 0.612, 0.284, 0.027, rail, 18);
      b.disc(s * 0.902, 0.06, d * 0.612, 0.064, 0.06, white, 10);
    }
  }
  b.flush();
  return g;
}
export function airways(ctx, world) {
  const routes = [
    [
      [6.1, 16.81, -7],
      [6.73, 17.34, 4.73],
      [6.39, 17.45, 12],
      [4.83, 18.72, 18.64],
      [-0.81, 19.66, 20.918],
      [-7.23, 18.61, 14.07],
      [-7.43, 17.33, 6.61],
      [-6.74, 19.2, -6.9],
      [-4.6, 20.53, -15.16],
      [3.124, 19.144, -15.3],
    ],
    [
      [-22, 23, 12],
      [-12, 21.2, 16],
      [-5, 20.44, 15.03],
      [7, 20.48, 4.24],
      [18, 22.98, -3],
      [25, 26.18, -16],
      [11, 25.08, -22],
      [-22, 23.97, -15],
      [-29, 24.33, 4],
    ],
  ].map((pts) => new T.CatmullRomCurve3(pts.map(V), true));
  const visible = mount(world),
    ship = shuttle(ctx);
  // Bake the small repeated subassemblies into instanced world batches.
  // Airframes share one geometry for each finish across all flights.
  const frames = generate(8, (i) => new T.Object3D());
  const craft = ship.children.map((part) => {
    const mesh = new T.InstancedMesh(part.geometry, part.material, part.count * frames.length);
    mesh.frustumCulled = false;
    visible.add(mesh);
    const local = generate(part.count, (i) => {
      const m = new T.Matrix4();
      part.getMatrixAt(i, m);
      return m;
    });
    part.dispose();
    return { mesh, local };
  });
  const trails = currents(visible, routes, {
    tint: 0x85edfb,
    speed: 0.47,
    width: 8,
    glow: 2.63,
    base: 0.24,
    segments: 142,
    radius: 0.031,
  });
  const matrix = new T.Matrix4();
  const point = new T.Vector3();
  function position(i, t) {
    const route = routes[i % 2];
    const f = mod((i % 2 ? 0.012 : 0.017) * t + 0.291 + Math.floor(i / 2) * 0.25);
    const g = frames[i];
    route.getPointAt(f, g.position);
    route.getPointAt(mod(f + 0.002), point);
    g.lookAt(point);
    g.rotateZ(0.14 * sin(f * tau * 3));
    g.scale.setScalar(i === 0 ? 1.07 : 0.619);
    g.updateMatrix();
    return g;
  }
  return {
    visible,
    position,
    update(s) {
      for (let i = 0; i < frames.length; i++) position(i, s.t);
      for (const { mesh, local } of craft) {
        frames.forEach((g, i) =>
          local.forEach((mat, k) =>
            mesh.setMatrixAt(i * local.length + k, matrix.multiplyMatrices(g.matrix, mat)),
          ),
        );
        mesh.instanceMatrix.needsUpdate = true;
      }
      trails.tick(s.t);
      trails.obj.visible = s.paths;
    },
  };
}

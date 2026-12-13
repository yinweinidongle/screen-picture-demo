/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  cos,
  sin,
  generate,
  samples,
  studio,
  gradient,
  mount,
  mesh,
  spine,
  metal,
  lit,
  orbit,
  canvasMap,
  plate,
  currents,
} from '../../shared/frontier/world.js';
import raw from '../../../assets/models/calibre.glb';
import { parts } from '../../shared/dimensions/parts.js';
export function create(ctx) {
  const { scene, fabric } = ctx,
    library = parts(raw);
  studio(ctx, { rim: 0xffc283, key: 0xffe1c2, intensity: 2.4, edge: 3.5, env: 1.24 });
  gradient(scene, 0x09090e, 0x633c29, [0.43, 0.58], [1.55, 1.35]);
  Object.assign(ctx.settings, { exposure: 0.97, bloom: 0.14, ao: 1.4 });
  const gold = metal(0xffac77, 0.87, 0.23),
    pale = metal(0xffd789, 0.81, 0.29),
    steel = metal(0xa0a6ae, 0.93, 0.23),
    navy = metal(0x16232e, 0.55, 0.34),
    ink = metal(0x0d1118, 0.47, 0.41),
    ruby = metal(0xc40f36, 0.44, 0.17),
    white = lit(0xffecd0, 1.21);
  const root = mount(scene),
    layers = generate(5, () => mount(root));
  const [base, train, bridge, dial, top] = layers;
  const b = fabric.batch(base),
    d = fabric.batch(dial),
    q = fabric.batch(bridge),
    h = fabric.batch(top);
  const disk = (b, x, y, z, r, depth, c, n = 64) => b.disc(x, y, z, r, depth, c, n, Math.PI / 2);
  const hoop = (b, r, z, w, c) => b.hoop(0, 0, z, r, w, c, 0, 0, 0, 144);
  disk(b, 0, 0, -0.47, 3, 0.24, ink, 144);
  for (let i = 0; i < 58; i++) hoop(b, 0.11 + 0.046 * i, -0.349, 0.005, steel);
  for (let i = 0; i < 5; i++) hoop(b, 2.94, -0.44 + i * 0.16, 0.15, i === 2 ? navy : gold);
  for (let i = 0; i < 4; i++) hoop(d, 2.62 + i * 0.124, 0.36, 0.096, [gold, navy, navy, gold][i]);
  hoop(h, 2.94, 0.52, 0.077, gold);
  hoop(h, 2.54, 0.49, 0.029, pale);
  for (let i = 0; i < 120; i++) {
    const a = (i * tau) / 120;
    d.box(
      sin(a) * 2.76,
      cos(a) * 2.76,
      0.476,
      i % 10 ? 0.012 : 0.082,
      i % 10 ? (i % 2 ? 0.064 : 0.155) : 0.37,
      0.046,
      i % 10 ? pale : white,
      0,
      0,
      -a,
    );
    b.box(sin(a) * 3.065, cos(a) * 3.065, -0.12, 0.064, 0.073, 0.24, gold, 0, 0, -a);
  }
  for (const f of [-1, 1]) {
    for (const k of [-1, 1]) {
      let lug = mesh(base, library.lug, gold, k * 1.39, f * 2.34, -0.08);
      lug.scale.set(k, f, 1);
    }
    for (let i = 0; i < 9; i++) {
      const y = f * (3.35 + i * 0.58),
        z = -0.06 - i * i * 0.047;
      b.round(0, y, z, 2.81, 0.59, 0.37, 0.09, navy, -f * i * 0.136);
      for (const k of [-1, 1])
        b.round(k * 1.09, y, z + 0.034, 0.57, 0.57, 0.39, 0.085, gold, -f * i * 0.136);
      b.round(0, y, z + 0.055, 1.43, 0.565, 0.415, 0.09, steel, -f * i * 0.136);
    }
  }
  b.pipe([3, 0, -0.13], [3.56, 0, -0.13], 0.316, gold, 48);
  for (let i = 0; i < 30; i++)
    b.pipe(
      [3.18, 0.316 * sin((i * tau) / 30), -0.13 + 0.316 * cos((i * tau) / 30)],
      [3.49, 0.316 * sin((i * tau) / 30), -0.13 + 0.316 * cos((i * tau) / 30)],
      0.025,
      pale,
    );
  const wheels = [
    [-1.22, 0.96, 0.99, 48],
    [0.23, 1.28, 0.49, 24],
    [1.43, 0.73, 0.83, 40],
    [0.37, -0.1, 0.52, 25],
    [-0.79, -0.53, 0.72, 35],
    [1.61, -0.67, 0.58, 28],
    [-1.82, -0.11, 0.24, 12],
    [0.32, -1.55, 0.79, 40],
  ];
  const gears = wheels.map(([x, y, r, n], j) => {
    const g = mount(train, x, y, -0.16 + (j % 3) * 0.09),
      f = fabric.batch(g),
      c = j % 3 === 1 ? steel : pale;
    hoop(f, r - 0.065, 0, 0.065, c);
    hoop(f, r - 0.122, 0, 0.027, gold);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      f.box(r * sin(a), r * cos(a), 0, 0.055, 0.132, 0.092, c, 0, 0, -a);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      f.box(0.46 * r * sin(a), 0.46 * r * cos(a), 0, 0.078, 0.83 * r, 0.09, c, 0, 0, -a);
    }
    disk(f, 0, 0, 0, 0.146, 0.162, gold, 24);
    disk(q, x, y, 0.023, 0.066, 0.51, steel, 16);
    disk(q, x, y, 0.268, 0.161, 0.074, gold, 28);
    disk(q, x, y, 0.32, 0.091, 0.05, ruby, 24);
    q.hoop(x, y, 0.346, 0.095, 0.014, pale);
    f.flush();
    return g;
  });
  for (const [x, y, a] of [
    [-0.44, 1.18, 0.22],
    [1.33, -0.11, 1.42],
    [-1.32, -0.53, -0.14],
    [0.33, -1.54, 0.23],
  ]) {
    const br = mesh(bridge, library.bridge, steel, x, y, 0.169);
    br.rotation.z = a;
    br.scale.x = 0.69;
    for (const j of [-1, 1]) {
      const X = x + j * 0.84 * cos(a),
        Y = y + j * 0.84 * sin(a);
      disk(q, X, Y, 0.232, 0.1, 0.042, navy, 24);
      q.box(X, Y, 0.256, 0.14, 0.02, 0.01, pale, 0, 0, 0.7);
    }
  }
  const spiral = mesh(
    train,
    spine(
      samples(216, (t) => [
        (0.107 + 0.55 * t) * sin(14 * Math.PI * t),
        (0.107 + 0.55 * t) * cos(14 * Math.PI * t),
        0.12,
      ]),
      216,
      5,
      0.014,
    ),
    pale,
    0.32,
    -1.55,
    0,
  );
  const print = canvasMap(1024, 1024, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffe4b7';
    c.font = 'bold 40px Georgia';
    for (let i = 1; i <= 12; i++)
      c.fillText(
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i % 12],
        512 + 381 * sin((tau * i) / 12),
        512 - 381 * cos((tau * i) / 12),
      );
    c.font = '27px Georgia';
    c.fillText('C A L I B R E', 512, 371);
    c.font = '18px Georgia';
    c.fillText('—  0 5 5  —', 512, 401);
  });
  plate(dial, print, 6, 6, 0, 0, 0.414, 0, 0, true);
  const hands = [1, 0.76].map((v, i) => {
    const o = mesh(top, library.hand, i ? gold : steel, 0, 0, 0.545 + 0.084 * i);
    o.scale.y = v;
    const l = fabric.batch(o);
    l.box(0, 0.92, 0.036, 0.042, 1.32, 0.012, white);
    l.flush();
    return o;
  });
  const second = mount(top, 0, 0, 0.73),
    sec = fabric.batch(second);
  sec.box(0, 0.85, 0, 0.023, 3.09, 0.022, gold);
  sec.hoop(0, -0.68, 0, 0.084, 0.02, gold);
  sec.flush();
  disk(h, 0, 0, 0.643, 0.146, 0.28, gold);
  disk(h, 0, 0, 0.81, 0.072, 0.05, navy);
  const glass = mesh(
    top,
    new T.SphereGeometry(1, 96, 16, 0, tau, 0, 1.56),
    metal(0xbfdcff, 0.44, 0.08, { transparent: true, opacity: 0.105, depthWrite: false }),
    0,
    0,
    0.83,
  );
  glass.scale.set(2.97, 0.13, 2.97);
  glass.rotation.x = Math.PI / 2;
  for (const batch of [b, d, q, h]) batch.flush();
  const path = currents(
    train,
    [
      wheels
        .slice(0, 5)
        .concat([wheels[7]])
        .map(([x, y]) => [x, y, 0.4]),
    ],
    { tint: 0xff8331, radius: 0.035, glow: 6 },
  );
  return {
    camera(s) {
      return orbit(
        [
          [0, 0, 0, 0.29, 0.27, 11.65, 38],
          [-0.42, 1, 0.06, -0.3, 0.55, 5.7, 38],
          [0.32, -1.46, 0.08, 0.2, -0.31, 4, 37],
          [0, 0, 0, 1.02, 0.33, 15.9, 39],
          [0, 0, 0, 3.34, 0.33, 11.9, 39],
        ],
        s,
        { yaw: 0.17 },
      );
    },
    frame(s, m, dt) {
      const a = s.split * 0.015;
      layers.forEach(
        (g, i) =>
          (g.position.z += (a * (i - 2) - g.position.z) * (s.paused ? 1 : 1 - Math.exp(-dt * 7))),
      );
      base.visible = s.view !== 4;
      top.visible = ![1, 2].includes(s.view);
      dial.visible = s.view !== 4 && top.visible;
      gears.forEach(
        (g, i) =>
          (g.rotation.z =
            i === 7
              ? Math.sin(5 * Math.PI * s.t) * 4.538
              : ((i % 2 ? -1 : 1) * s.t * 7.2) / wheels[i][3]),
      );
      spiral.scale.setScalar(1 + 0.095 * sin(5 * Math.PI * s.t));
      path.obj.visible = s.trace;
      path.tick(s.t);
      hands[0].rotation.z = -1.05 - (s.t * tau) / 3600;
      hands[1].rotation.z = 0.98 - (s.t * tau) / 43200;
      second.rotation.z = (-Math.floor((s.t + 26) * 5) * tau) / 300;
    },
  };
}

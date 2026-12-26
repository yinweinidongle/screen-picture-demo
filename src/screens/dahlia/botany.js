/* SPDX-License-Identifier: MIT */
import {
  T,
  metal,
  canvasMap,
  mesh,
  shape,
  rail,
  mount,
  sin,
  cos,
  seed,
  tau,
  spine,
} from '../../shared/frontier/world.js';

function venation() {
  const rnd = seed(57);
  return canvasMap(384, 768, (g, w, h) => {
    g.fillStyle = '#365324';
    g.fillRect(0, 0, w, h);
    const gl = g.createLinearGradient(0, 0, w, 0);
    for (const [p, v] of [
      [0, '#768345'],
      [0.36, '#324321'],
      [0.5, '#637440'],
      [0.52, '#354e20'],
      [0.77, '#5e7130'],
      [1, '#96a649'],
    ])
      gl.addColorStop(p, v);
    g.fillStyle = gl;
    g.fillRect(0, 0, w, h);
    for (const d of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const y = h - (i * h) / 13 + (-0.5 + rnd()) * 18;
        g.lineWidth = 2.71;
        g.beginPath();
        g.moveTo(w / 2, y);
        g.bezierCurveTo(w / 2 + 49 * d, y - 10, w / 2 + 118 * d, y - 101, w / 2 + 204 * d, y - 134);
        g.strokeStyle = '#b9c06a94';
        g.stroke();
        for (let j = 0; j < 21; j++) {
          const t = rnd();
          g.lineWidth = 0.83;
          g.beginPath();
          const x = w * 0.5 + d * t * w * 0.5;
          const v = y - t * 118;
          g.moveTo(x, v);
          g.quadraticCurveTo(x + d * 24, v - 4, x + 48 * d, v - 36);
          g.strokeStyle = '#cada8267';
          g.stroke();
        }
      }
    }
    for (let j = 0; j < 36000; j++) {
      g.fillStyle = j % 2 ? '#17320d24' : '#f4ffbb24';
      g.fillRect(rnd() * w, rnd() * h, 1.5, 2);
    }
    g.fillStyle = '#bcc36a';
    g.fillRect(w / 2 - 2.05, 0, 4.1, h);
  });
}
export function foliage(ctx, plant, head) {
  const main = metal(0x52632d, 0, 0.56),
    vein = metal(0x869244, 0, 0.74);
  const leafMat = metal(0xf8ffee, 0, 0.645, { map: venation(), side: T.DoubleSide });
  const stem = [
    [0.319, -8.31, -0.39],
    [0.036, -5.62, -0.49],
    [-0.48, -3.16, -0.44],
    [-0.18, -1.32, -0.586],
    [0.067, -0.45, -0.517],
    [0, 0, 0],
  ];
  mesh(
    plant,
    spine(stem, 80, 14, (t) => 0.116 - 0.053 * t),
    main,
  );
  for (let i = 0; i < 10; i++) {
    const t = (tau * i) / 10;
    rail(
      plant,
      stem.map(([x, y, z], j) => [
        x + (0.111 - 0.01 * j) * cos(t),
        y,
        z + (0.111 - 0.01 * j) * sin(t),
      ]),
      0.0051,
      vein,
      56,
    );
  }
  const leafGeo = shape(14, 94, (u, v) => {
    const q = u * 2 - 1,
      l = Math.sin(v * Math.PI) ** 0.911;
    const tooth = ((v * 25) % 1) ** 1.9;
    const w = l * (0.381 - 0.154 * v + 0.036 * tooth);
    return [
      v,
      0.164 * sin(v * 3.18) + 0.068 * l * q * q + 0.034 * q * sin(v * 10.4) - 0.095 * v * v,
      l * 0.023 * sin(7.2 * v) + q * w,
    ];
  });
  const roots = [];
  for (const [p, yaw, roll, len] of [
    [[-0.271, -2.16, -0.532], -0.26, 0.021, 4.33],
    [[-0.451, -3.06, -0.508], 3.31, 0.172, 3.286],
    [[0.016, -4.88, -0.478], -0.63, -0.26, 3.171],
  ]) {
    const node = mount(plant, ...p);
    node.rotation.set(0.33, yaw, roll, 'YXZ');
    const a = [
      [0, 0, 0],
      [len * 0.23, len * 0.058, 0],
      [len * 0.43, len * 0.097, 0],
    ];
    mesh(
      node,
      spine(a, 24, 8, (v) => 0.049 - 0.027 * v),
      main,
    );
    for (const [k, r, l] of [
      [0.41, 0, 0.694],
      [0.217, -0.829, 0.474],
      [0.258, 0.875, 0.392],
    ]) {
      const leaf = mesh(node, leafGeo, leafMat, len * k, 0.061 * len, 0);
      leaf.rotation.set(0.11, r, 0.017);
      leaf.scale.setScalar(len * l);
    }
    roots.push(node);
  }
  // Green involucre surrounds the underside of the capitulum.
  const bud = mesh(head, new T.SphereGeometry(0.585, 44, 20), main, 0, -0.287, 0);
  bud.scale.y = 0.68;
  for (let i = 0; i < 18; i++) {
    const t = (i * tau) / 18;
    const h = mount(head);
    h.rotation.y = t;
    const leaf = mesh(h, leafGeo, leafMat, 0.107, -0.564, 0);
    leaf.scale.set(0.716, 0.69, 0.545);
    leaf.rotation.z = 0.033;
  }
  return roots;
}

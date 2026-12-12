/* SPDX-License-Identifier: MIT */
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { T, V, spine, seed, join, mesh, clamp } from '../../shared/prism/objects.js';

// Frontal view. The anatomical right is on the viewer's left.
// The ventricular walls and cavities are sampled from the same local frame.
const chambers = [
  [0.507, -0.61, -0.06, 0.8, 1.262, 0.815, 0.467],
  [-0.364, -0.399, 0.143, 0.824, 1.087, 0.744, 0.606],
  [-0.921, 0.465, -0.054, 0.506, 0.731, 0.527, 0.193],
  [0.454, 0.686, -0.29, 0.68, 0.523, 0.571, -0.188],
  [-0.695, 0.684, 0.315, 0.518, 0.29, 0.317, 0.356],
  [0.928, 0.536, 0.047, 0.41, 0.402, 0.398, -0.258],
  [-0.16, 0.362, 0.024, 0.737, 0.656, 0.641, 0.24],
];
const cavities = [
  [0.564, -0.624, -0.019, 0.462, 0.896, 0.594, 0.38],
  [-0.414, -0.32, 0.161, 0.445, 0.785, 0.511, 0.55],
  [-0.91, 0.58, -0.04, 0.399, 0.489, 0.457, 0.185],
  [0.46, 0.692, -0.263, 0.52, 0.355, 0.434, -0.24],
  [-0.654, 0.17, 0.112, 0.245, 0.35, 0.297, 0.466],
  [0.391, 0.219, -0.06, 0.245, 0.341, 0.308, -0.2],
];
function describe([x, y, z, a, b, c, r]) {
  const sn = Math.sin(r),
    cs = Math.cos(r);
  return (u, v, w) => {
    const dx = u - x,
      dy = v - y;
    return (
      (Math.sqrt(
        ((cs * dx + sn * dy) / a) ** 2 + ((cs * dy - sn * dx) / b) ** 2 + ((w - z) / c) ** 2,
      ) -
        1) *
      Math.min(a, b, c)
    );
  };
}
const flesh = chambers.map(describe),
  voids = cavities.map(describe);
function merge(x, y, k) {
  const r = Math.max(0, k - Math.abs(x - y));
  return Math.min(x, y) - (r * r * 0.25) / k;
}
function field(ell, x, y, z, falloff) {
  let d = 9;
  for (let j = 0; j < ell.length; j++) d = merge(d, ell[j](x, y, z), falloff);
  return d;
}
function distance(x, y, z) {
  const outer = field(flesh, x, y, z, 0.152);
  if (outer > 0.09) return outer;
  const groove = 0.048 * Math.exp(-((y - 0.26 + 0.18 * x) ** 2) / 0.004) * clamp(z * 2);
  const line = x + 0.41 * y - 0.16;
  return (
    outer +
    groove +
    0.043 * Math.exp((-line * line) / 0.018) * clamp(z * 2) +
    0.019 * Math.sin(8 * x + 2 * y) * Math.sin(10 * y + 5 * z) +
    0.006 * Math.cos(24 * x + 6 * y) * Math.cos(19 * y - 11 * z)
  );
}
function surface(x, y) {
  let z = 1.1;
  for (; z > -0.35; z -= 0.042) if (distance(x, y, z) < 0) break;
  if (z <= -0.35) return -2;
  let lo = z,
    hi = z + 0.042;
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) * 0.5;
    if (distance(x, y, mid) > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) * 0.5;
}
export function walls(n) {
  const mc = new MarchingCubes(n, new T.MeshBasicMaterial(), false, false, Math.ceil(n * n * 18));
  mc.isolation = 0;
  const size = 2.04;
  const extract = () => {
    mc.update();
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(mc.positionArray.slice(0, mc.count * 3), 3));
    out.setAttribute('normal', new T.BufferAttribute(mc.normalArray.slice(0, mc.count * 3), 3));
    out.scale(size, size, size);
    return out;
  };
  for (let k = 0, i = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let l = 0; l < n; l++, i++) {
        const x = ((2 * l) / n - 1) * size,
          y = ((2 * j) / n - 1) * size,
          z = ((2 * k) / n - 1) * size;
        let d = distance(x, y, z);
        if (d < 0.055) d = Math.max(d, -field(voids, x, y, z, 0.051));
        mc.field[i] = -d;
      }
  const whole = extract();
  mc.normal_cache.fill(0);
  for (let k = 0, i = 0; k < n; k++) {
    const z = ((2 * k) / n - 1) * size;
    for (let j = 0; j < n * n; j++, i++) mc.field[i] = Math.min(mc.field[i], 0.076 - z);
  }
  const open = extract();
  mc.geometry.dispose();
  mc.material.dispose();
  return [whole, open];
}
export const arteries = [
  [
    0,
    0.229,
    [
      [-0.24, 0.41, -0.04],
      [-0.32, 0.92, 0.063],
      [-0.28, 1.44, 0.072],
      [-0.123, 1.716, 0.013],
      [0.258, 1.719, -0.239],
      [0.557, 1.386, -0.569],
      [0.606, 0.778, -0.806],
      [0.59, -0.655, -0.82],
    ],
  ],
  [
    0,
    0.105,
    [
      [-0.211, 1.544, 0.004],
      [-0.257, 1.871, 0.061],
      [-0.46, 2.13, 0.145],
    ],
  ],
  [
    0,
    0.081,
    [
      [0.032, 1.651, -0.057],
      [0.027, 1.934, -0.06],
      [-0.005, 2.216, -0.112],
    ],
  ],
  [
    0,
    0.097,
    [
      [0.307, 1.61, -0.267],
      [0.378, 1.897, -0.244],
      [0.533, 2.11, -0.273],
    ],
  ],
  [
    1,
    0.203,
    [
      [-0.327, 0.12, 0.55],
      [-0.1, 0.477, 0.628],
      [0.107, 0.802, 0.49],
      [0.28, 1.182, 0.238],
      [0.803, 1.232, -0.021],
      [1.25, 1.108, 0.163],
    ],
  ],
  [
    1,
    0.152,
    [
      [0.287, 1.19, 0.185],
      [0.11, 1.271, -0.352],
      [-0.728, 1.197, -0.425],
      [-1.396, 0.986, -0.131],
    ],
  ],
  [
    1,
    0.188,
    [
      [-0.875, 0.719, -0.025],
      [-0.911, 1.043, 0.063],
      [-0.838, 1.41, 0.093],
      [-0.978, 1.819, 0.274],
    ],
  ],
  [
    1,
    0.18,
    [
      [-0.991, 0.373, -0.186],
      [-0.937, -0.15, -0.307],
      [-0.841, -0.82, -0.561],
    ],
  ],
  ...[-1, 1].flatMap((sign) =>
    [0.488, 0.75].map((y, i) => [
      0,
      0.115,
      [
        [0.326, 0.675, -0.491],
        [sign * 0.859, y - 0.06, -0.324],
        [sign * (1.372 + i * 0.063), y + 0.115, sign * 0.196],
      ],
    ]),
  ),
];
export function greatVessels(root, mats) {
  const bank = [[], [], []];
  for (const [idx, r, path] of arteries) {
    const curve = new T.CatmullRomCurve3(path.map(V));
    const outer = spine(
      curve,
      40,
      24,
      (v) => r * (1 + 0.061 * Math.sin(v * 5.5) - 0.072 * v + 0.008 * Math.sin(12.3 * v)),
    );
    bank[idx].push(outer);
    const last = curve.getPoint(1),
      heading = curve.getTangent(1);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), heading);
    const rim = new T.TorusGeometry(r * 0.852, r * 0.073, 8, 28);
    rim.applyQuaternion(q).translate(...last.toArray());
    bank[idx].push(rim);
    const lining = spine(curve, 32, 24, r * 0.787);
    bank[2].push(lining);
    const stop = new T.CircleGeometry(r * 0.788, 24);
    const pc = last.clone().addScaledVector(heading, -r * 0.54);
    stop.applyQuaternion(q).translate(...pc.toArray());
    bank[2].push(stop);
  }
  return bank.map((list, i) => mesh(root, join(list), mats[i]));
}
// Project branching coronary paths onto the same implicit wall used for geometry.
export function coronary(parent, mats, quality) {
  const rnd = seed(321),
    bank = [[], [], []];
  function strand(points, r, tint, level) {
    const path = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)));
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const v = i / 22,
        p = path.getPoint(v);
      const z = surface(p.x, p.y);
      if (z < -1 || (pts.length > 1 && Math.abs(z - pts.at(-1).z) > 0.24)) break;
      p.z = z + 0.59 * r * (1 - v * 0.8);
      pts.push(p);
    }
    if (pts.length < 4) return;
    const curve = new T.CatmullRomCurve3(pts);
    const steps = level === 2 ? 42 : level ? 22 : 10;
    bank[tint].push(spine(curve, steps, level ? 9 : 5, (t) => r * (1 - 0.91 * t)));
    if (level === 2) {
      const outer = new T.CatmullRomCurve3(
        pts.map((v, i) => v.clone().add(new T.Vector3(0, 0, -r * 1.319 * (1 - i / pts.length)))),
      );
      bank[2].push(
        spine(
          outer,
          steps,
          9,
          (t) =>
            1.8 * r * (1 - 0.91 * t) * (0.97 + 0.092 * Math.sin(42 * t) + 0.048 * Math.sin(26 * t)),
        ),
      );
    }
    if (!level) return;
    for (let j = 1; j < (level === 2 ? 11 : quality ? 6 : 4); j++) {
      const v = 0.075 + (0.78 * (j - 0.45 + rnd() * 0.56)) / (level === 2 ? 10 : 5);
      const o = curve.getPoint(v),
        tan = curve.getTangent(v),
        a = Math.atan2(tan.y, tan.x) + (j % 2 ? 1 : -1) * (0.74 + rnd() * 0.73);
      const l = (level === 2 ? 0.39 : 0.136) * (0.7 + rnd()) * (1 - v * 0.4);
      const branch = [[o.x, o.y]];
      for (let i = 1; i <= 5; i++) {
        const ang = a + 0.3 * Math.sin(i * 1.83 + 27 * v) + 0.3 * rnd();
        branch.push([
          branch.at(-1)[0] + (l * Math.cos(ang)) / 5,
          branch.at(-1)[1] + (l * Math.sin(ang)) / 5,
        ]);
      }
      strand(branch, r * (0.53 - 0.224 * v), tint, level - 1);
    }
  }
  for (const [r, id, p] of [
    [
      0.051,
      0,
      [
        [0.23, 0.56],
        [0.078, 0.301],
        [0.101, 0.071],
        [0.218, -0.095],
        [0.24, -0.198],
        [0.315, -0.356],
        [0.491, -0.562],
        [0.521, -0.752],
        [0.681, -0.935],
        [0.726, -1.15],
        [0.824, -1.388],
        [0.89, -1.58],
      ],
    ],
    [
      0.035,
      1,
      [
        [0.391, 0.612],
        [0.208, 0.315],
        [0.279, 0.103],
        [0.36, -0.244],
        [0.476, -0.46],
        [0.702, -0.997],
        [0.985, -1.42],
      ],
    ],
    [
      0.045,
      0,
      [
        [-0.16, 0.51],
        [-0.438, 0.25],
        [-0.879, 0.251],
        [-1.128, 0.239],
        [-1.215, -0.048],
        [-0.962, -0.344],
        [-0.817, -0.8],
      ],
    ],
    [
      0.042,
      0,
      [
        [0.178, 0.493],
        [0.45, 0.239],
        [0.878, 0.194],
        [1.051, 0.199],
        [1.24, 0.016],
        [1.255, -0.428],
      ],
    ],
    [
      0.029,
      1,
      [
        [-0.2, 0.213],
        [-0.574, 0.147],
        [-0.781, 0.025],
        [-0.76, -0.426],
        [-0.414, -0.9],
        [0.094, -1.219],
      ],
    ],
    [
      0.036,
      0,
      [
        [-0.55, 0.24],
        [-0.663, -0.114],
        [-0.506, -0.485],
        [-0.277, -0.934],
        [0.203, -1.213],
        [0.501, -1.296],
      ],
    ],
    [
      0.038,
      0,
      [
        [0.54, 0.194],
        [0.698, -0.087],
        [0.898, -0.382],
        [0.994, -0.736],
        [1.023, -1.199],
      ],
    ],
  ])
    strand(p, r, id, 2);
  return bank.map((list, i) => mesh(parent, join(list), mats[i]));
}

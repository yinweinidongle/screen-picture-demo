/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  cos,
  sin,
  shape,
  attr,
  studio,
  gradient,
  mesh,
  mount,
  metal,
  shade,
  cloud,
  uniforms,
  generate,
  segments3,
  orbit,
  trace,
  lit,
  seed,
} from '../../shared/frontier/world.js';
import { recover } from './solve.js';
function shell(u, v) {
  const a = tau * 2.65 * u,
    b = tau * v,
    r = 0.06 + 1.62 * u ** 2.4;
  const flute =
    0.74 + 0.034 * cos(37 * b) + 0.021 * sin(170 * u) + 0.046 * Math.pow(Math.abs(cos(9 * b)), 12);
  const w = r * (1 + flute * cos(b));
  return [w * cos(a), w * sin(a) + 0.5, flute * r * sin(b) + 1.45 - 2.8 * u];
}
const cameras = generate(12, (i) => {
  const a = (i * tau) / 12;
  return new T.Vector3(4.85 * sin(a), 1.85 * cos(a * 2), 4.85 * cos(a));
});
function shellColor(i) {
  const t = (i % 330) / 329,
    v = Math.floor(i / 330) / 129;
  return new T.Color().setHSL(
    0.07 + 0.49 * Math.pow(0.5 + 0.5 * cos(17 * v + 5 * t), 3),
    0.84,
    0.38 + 0.26 * Math.pow(sin(129 * t + 2 * cos(v * tau)), 2),
  );
}
// Build the twelve contact prints with the same sample grid even in static mode.
export function contactPrints(ui) {
  const origin = new T.Vector3();
  const p = new T.Vector3();
  const samples = generate(14300, (n) => {
    const i = n * 3;
    return [
      new T.Vector3(...shell((i % 330) / 329, Math.floor(i / 330) / 129)),
      shellColor(i).getStyle(),
    ];
  });
  cameras.forEach((c, i) => {
    const cam = new T.PerspectiveCamera(64, 1.44, 0.1, 30);
    cam.position.copy(c);
    cam.lookAt(origin);
    cam.updateMatrixWorld();
    const g = ui.root.querySelector('#pic' + i).getContext('2d');
    g.fillStyle = '#0e1d2a';
    g.fillRect(0, 0, 144, 100);
    for (const [point, color] of samples) {
      p.copy(point).project(cam);
      g.fillStyle = color;
      g.fillRect((1 + p.x) * 72, (1 - p.y) * 50, 1.45, 1.45);
    }
  });
}
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx);
  gradient(scene, 0x0a121f, 0x1b3c56);
  const origin = new T.Vector3();
  const solid = shape(329, 129, shell);
  const tint = generate(42900, shellColor);
  attr(
    solid,
    'color',
    tint.flatMap((c) => c.toArray()),
    3,
  );
  const body = mesh(
    scene,
    solid,
    metal(0xffffff, 0.3, 0.33, { vertexColors: true, side: T.DoubleSide }),
  );
  body.rotation.z = 0.0;
  const position = solid.attributes.position,
    points = new Float32Array(42900 * 3),
    rgb = new Float32Array(points.length),
    p = new T.Vector3(),
    rng = seed(747);
  // A fixed permutation gives progressively denser subsets without stripe aliasing.
  for (let i = 0; i < 42900; i++) {
    const index = (i * 3191) % 42900;
    p.fromBufferAttribute(position, index);
    const a = Math.floor(rng() * 12),
      c = cameras[a],
      d = cameras[(a + 1) % 12];
    recover(c, d, p.clone().sub(c).normalize(), p.clone().sub(d).normalize()).toArray(
      points,
      i * 3,
    );
    tint[index].toArray(rgb, i * 3);
  }
  const u = uniforms({ soft: 1 });
  u.pixels = ctx.pixels;
  const pts = cloud(
    scene,
    shade(
      u,
      `attribute vec3 tint;uniform float pixels,soft;varying vec3 v;
 void main(){v=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.019+.097*soft)*pixels/max(.3,-mv.z),1.5,42.);}`,
      `varying vec3 v;uniform float soft;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;gl_FragColor=vec4(v*1.54+.02,mix(1.,exp(-13.*r),soft));}`,
      { transparent: true },
    ),
    points,
    { tint: [rgb, 3] },
  );
  const rig = mount(scene),
    target = new T.Vector3(...shell(0.91, 0.22));
  const eyes = cameras.map((c, i) => {
    const o = mount(rig, ...c.toArray());
    o.lookAt(origin);
    const corners = [
      [-0.42, -0.29, 0.52],
      [0.42, -0.29, 0.52],
      [0.42, 0.29, 0.52],
      [-0.42, 0.29, 0.52],
    ];
    const border = segments3(
      o,
      corners.flatMap((pt, j) => [
        [[0, 0, 0], pt],
        [pt, corners[(j + 1) % 4]],
      ]),
      0x78cbfc,
      0.74,
    );
    const marker = mesh(o, new T.BoxGeometry(0.32, 0.23, 0.19), lit(0x9fd0ff));
    marker.name = String(i);
    const beam = trace(rig, [c.toArray(), target.toArray()], 0xffc56e, 1);
    return { border, beam, marker };
  });
  const dot = mesh(rig, new T.SphereGeometry(0.067), lit(0xff6622, 4), ...target.toArray());
  const grid = new T.GridHelper(18, 36, 0x3385a1, 0x2f5366);
  grid.position.y = -3.14;
  scene.add(grid);
  return {
    pick(ray) {
      const hit = ray.intersectObjects(eyes.map((e) => e.marker))[0];
      if (hit) return 'photo:' + hit.object.name;
    },
    camera(s) {
      return orbit(
        [
          [0, 0, 0, 0.18, 0.38, 15, 40],
          [0, 0, 0, (s.photo * tau) / 12 + 0.24, 0.31, 11.7, 42],
          [0, 0, 0, 0.64, 0.18, 10, 42],
          [0, 0, 0, -0.36, 0.16, 10, 40],
          [...target.toArray(), 0.07, 0.23, 3.8, 36],
        ],
        s,
        { yaw: 0.2 },
      );
    },
    frame(s) {
      rig.visible = s.frustum;
      body.visible = s.step === 3;
      pts.visible = !body.visible;
      pts.geometry.setDrawRange(0, Math.ceil(42900 / (s.stride * (s.step === 0 ? 24 : 1))));
      u.soft.value = +(s.step === 2);
      eyes.forEach(({ border, marker, beam }, i) => {
        beam.visible = i === s.photo || i === (s.photo + 1) % 12;
        border.material.color.set(beam.visible ? 0xffaa38 : 0x5fa6de);
        marker.material.color.copy(border.material.color);
      });
    },
  };
}

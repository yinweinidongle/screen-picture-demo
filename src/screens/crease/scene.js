/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  studio,
  gradient,
  metal,
  orbit,
  segments3,
  mount,
  generate,
  keyLight,
} from '../../shared/frontier/world.js';
import { corner } from './paper.js';
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx, {
    sky: 0xf9ffff,
    ground: 0xcaced9,
    power: 1.2,
    key: 0xffffff,
    intensity: 0.84,
    edge: 0.72,
    env: 0.58,
  });
  gradient(scene, 0xa8bcd6, 0xfaffff);
  keyLight(ctx, { radius: 9, strength: 2, pos: [-7, 11, -4], normalBias: 0.015, resolution: 1024 });
  Object.assign(ctx.settings, { ao: 1.75, vignette: 0.14, bloom: 0.01, exposure: 1.17 });
  const table = mesh(scene, new T.PlaneGeometry(90, 90), metal(0xe0e7f2, 0.065, 0.8), 0, -0.7, 0);
  table.rotation.x = -Math.PI / 2;
  const grid = new T.GridHelper(42, 42, 0x5e7392, 0x9bb3cb);
  grid.position.y = -0.695;
  grid.material.opacity = 0.31;
  grid.material.transparent = true;
  scene.add(grid);
  const groups = [
    [10, 8],
    [14, 5],
    [8, 5],
  ].map(([cols, rows]) => {
    const geo = new T.BufferGeometry(),
      node = mount(scene),
      size = cols * rows * 6,
      attr = new T.BufferAttribute(new Float32Array(size * 3), 3),
      c = new T.BufferAttribute(new Float32Array(size * 3), 3);
    geo.setAttribute('position', attr);
    geo.setAttribute('color', c);
    const surface = mesh(
      node,
      geo,
      metal(0xffffff, 0.19, 0.39, { vertexColors: true, side: T.DoubleSide }),
    );
    surface.frustumCulled = false;
    const lines = segments3(
      node,
      generate(cols * rows * 4, () => [
        [0, 0, 0],
        [0, 0, 0],
      ]),
      0x1e396a,
      0.72,
    );
    lines.frustumCulled = false;
    const wire = lines.geometry.attributes.position;
    for (let i = 0; i < cols * rows; i++) {
      let x = i % cols,
        y = Math.floor(i / cols),
        color = new T.Color(
          x === cols - 1 && y % 4 === 1 ? 0xf87723 : (x + y) % 2 === 0 ? 0x3169dc : 0xf0f4fc,
        );
      for (let j = 0; j < 6; j++) c.setXYZ(i * 6 + j, ...color.toArray());
    }
    return {
      node,
      run(m) {
        let a = 0,
          b = 0;
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++) {
            const q = [
              corner(m, x, y),
              corner(m, x + 1, y),
              corner(m, x + 1, y + 1),
              corner(m, x, y + 1),
            ];
            for (const k of [0, 3, 2, 2, 1, 0]) attr.setXYZ(a++, ...q[k]);
            for (const k of [0, 1, 1, 2, 2, 3, 3, 0]) wire.setXYZ(b++, ...q[k]);
          }
        attr.needsUpdate = wire.needsUpdate = true;
        geo.computeVertexNormals();
        geo.computeBoundingSphere();
      },
    };
  });
  const box = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry()),
    new T.LineBasicMaterial({ color: 0xf1520a }),
  );
  scene.add(box);
  let last = '';
  return {
    limits: () => [0.04, 1.57],
    camera(s, m) {
      return orbit(
        [
          [0, 0, 0, 0.55, 0.62, 18.6, 40],
          [0, 0, 0, 0, 1.55, 19, 39],
          [0, 0, 0, -0.38, 0.28, 5.3, 43],
          [0, 0, 0, 0.01, 0.052, 14, 36],
          [0, 0, 0, 1.13, 0.48, 18, 40],
        ],
        s,
        { yaw: 0.085 },
      );
    },
    frame(s, m) {
      box.visible = s.outline;
      const id = s.shape + ':' + s.theta;
      if (last === id) return;
      last = id;
      groups.forEach(({ node, run }, i) => {
        node.visible = i === s.shape;
        if (node.visible) run(m);
      });
      box.scale.set(m.width + 0.025, m.h + 0.03, m.length + 0.02);
    },
  };
}

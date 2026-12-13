import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { frame } from '../src/screens/hyperspace/poly.js';
import { dimensions, corner } from '../src/screens/crease/paper.js';
import { recover } from '../src/screens/photogram/solve.js';
import { show, point } from '../src/screens/drone-ballet/score.js';
import { catalog, position } from '../src/screens/parallax/stars.js';
import { motion } from '../src/screens/kinetic/motion.js';
import { flock } from '../src/screens/murmuration/flock.js';
import { flaws, indexAt, volume } from '../src/screens/tomogram/volume.js';
import { parts } from '../src/shared/dimensions/parts.js';
import { readFileSync } from 'node:fs';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} differs from ${b}`);
test('Each Miura face is rigid at both limits and intermediate folds', () => {
  for (const shape of [0, 1, 2])
    for (const angle of [0, 1, 34, 52, 59]) {
      const m = dimensions(angle, shape);
      assert(m.ratio > 0 && m.ratio <= 1);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const a = new Vector3(...corner(m, i, j)),
            u = new Vector3(...corner(m, i + 1, j)).sub(a),
            v = new Vector3(...corner(m, i, j + 1)).sub(a);
          near(u.length(), 1);
          near(v.length(), 1);
          near(Math.abs(u.dot(v)), 0.5);
        }
    }
});
test('4D projections retain topology and the axis-aligned section is a cube', () => {
  for (const [form, n, e, f] of [
    [0, 16, 32, 24],
    [1, 8, 24, 32],
    [2, 792, 1584, 792],
  ]) {
    for (const turn of [0, 35, 92, 270]) {
      const m = frame({ turn, beta: 0, form, cut: 0, view: 0 });
      assert.equal(m.edges.length, e);
      assert.equal(m.points.length, n);
      assert.equal(m.faces.length, f);
      assert(m.p.flat().every(Number.isFinite));
      if (!form && !turn) assert.equal(m.cross.length, 12);
      for (const p of m.points) near(Math.hypot(...p), [2, 1.7, Math.SQRT2][form]);
    }
  }
});
test('Synthetic view rays meet at the expected feature', () => {
  const a = new Vector3(1, 2, 4),
    b = new Vector3(2, -1, 3),
    p = new Vector3(0.2, 0.8, -0.4);
  const u = p.clone().sub(a).normalize(),
    v = p.clone().sub(b).normalize();
  near(recover(a, b, u, v).distanceTo(p), 0);
  assert.throws(() => recover(a, b, v, v), /Parallel/);
});
test('CT sample selection maps to a labelled voxel and central bore is empty', () => {
  const data = volume();
  assert.equal(data[indexAt(64, 64, 64)], 0);
  for (const [x, y, z] of flaws) assert.equal(data[indexAt(x, y, z)], 255);
});
test('The seven star distances and perspective ratios agree at the reference epoch', () => {
  catalog.forEach((set, k) =>
    set.forEach(([, , d, x, y], i) => {
      const [X, Y, Z] = position(k, i, 0);
      near((X * 12) / (12 - Z), x);
      near((Y * 12) / (12 - Z), y);
      near((Math.hypot(X, Y, Z - 12) * (k ? 930 : 94)) / 12, d);
    }),
  );
});
test('The light show wraps continuously, including the tracking light', () => {
  const dest = [0, 1, 2, 3].map((i) => [i, i + 2, -i]);
  for (const offset of [10, 20, 30, 40]) {
    const at = (t) => point(dest, show({ t, offset }), 0);
    at(-1e-8).forEach((x, i) => near(x, at(0)[i]));
  }
});
test('Flock integration leaves a paused scene fixed; flight and skeleton stay finite', () => {
  const f = flock(),
    start = f.p.slice(),
    s = { close: 62, apart: 44, align: 66, t: 0 };
  f.step(s, 0);
  assert.deepEqual(f.p, start);
  for (let i = 0; i < 15; i++) {
    s.t += 1 / 60;
    f.step(s, 1 / 60);
  }
  assert(f.p.every(Number.isFinite));
  assert.notDeepEqual(f.p, start);
  near(motion(0).y, motion(1).y);
  near(motion(1).spin, 360);
  assert(motion(0.5).knee > motion(0.5, 1).knee);
});
test('Blender mesh libraries have indexed geometry with valid vertices', () => {
  for (const id of ['calibre', 'dougong', 'kinetic']) {
    const library = parts(readFileSync('assets/models/' + id + '.glb'));
    for (const g of Object.values(library)) {
      assert(g.index.count >= 3);
      assert(g.attributes.position.array.every(Number.isFinite));
      assert(g.index.array.every((i) => i < g.attributes.position.count));
    }
  }
});

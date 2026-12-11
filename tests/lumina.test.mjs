import assert from 'node:assert/strict';
import test from 'node:test';
import { circuit, floorPlan, towers, carParks } from '../src/screens/lumina/plan.js';
import { Kit, outline } from '../src/screens/lumina/kit.js';

test('all Lumina rooms have unique keys and population is conserved', () => {
  const keys = new Set();
  for (const tower of towers) {
    let count = 0;
    for (let level = 1; level <= tower.n; level++) {
      const { rooms, total } = floorPlan(tower, level);
      assert.equal(rooms.length, 4);
      assert.ok(rooms.reduce((sum, r) => sum + r.area, 0) < total);
      for (const room of rooms) {
        assert.ok(!keys.has(room.id));
        keys.add(room.id);
        count += room.people;
      }
    }
    assert.equal(count, tower.pop);
  }
  assert.equal(keys.size, 168);
  assert.equal(
    carParks.reduce((sum, p) => sum + p.max - p.used, 0),
    132,
  );
});

test('both traffic lanes wrap continuously and point along the local tangent', () => {
  for (const offset of [-2.5, 2.5]) {
    const { at, length } = circuit(84, 54, 14, offset);
    for (let i = -100; i <= 100; i++) {
      const s = (length * i) / 100;
      const [x, z, yaw] = at(s);
      const step = 0.002,
        [a, b] = at(s + step);
      assert.ok(Math.abs((a - x) / step - Math.cos(yaw)) < 0.0001);
      assert.ok(Math.abs((b - z) / step + Math.sin(yaw)) < 0.0001);
      assert.ok(Math.hypot(at(s + length)[0] - x, at(s + length)[1] - z) < 1e-8);
    }
  }
});

test('the batched facade trim has continuous surface attributes and finite normals', () => {
  const k = new Kit();
  for (const { w, d, r } of towers) {
    for (const [x, z, nx, nz] of outline(w, d, r)) {
      assert.ok(Math.abs(x) <= w / 2 && Math.abs(z) <= d / 2);
      assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 1e-8);
    }
    k.ring(0, 4, 0, w, d, r, 0.21, 0.34, 0xabcdef);
  }
  k.circle(0, 0.4, 0, 8, 0.1, 0.45, 0xeeeedd);
  const geom = k.build();
  const { position, normal, paint } = geom.attributes;
  assert.equal(normal.count, position.count);
  assert.equal(paint.count, position.count);
  assert.ok(normal.array.every(Number.isFinite));
  assert.ok(geom.index.array.every((i) => i < position.count));
  geom.dispose();
});

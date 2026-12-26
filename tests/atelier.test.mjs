// SPDX-License-Identifier: MIT
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contraction, swim } from '../src/screens/medusa/pulse.js';
import { cycle } from '../src/screens/turbofan/cycle.js';
import {
  orbitPeriod,
  zone,
  distance,
  density,
  bands,
  inner,
  outer,
} from '../src/screens/saturn/orbit.js';
import { sail, sheetAngle } from '../src/screens/foiling/sail.js';
import { blueprint, disposition, rays, golden } from '../src/screens/dahlia/garden.js';
import { track, ride } from '../src/screens/coaster/track.js';

const near = (a, b, epsilon = 1e-7) => assert(Math.abs(a - b) < epsilon, `${a} differs from ${b}`);
test('A pulse closes and reopens the bell without skipping at the phase boundary', () => {
  near(contraction(0), 0);
  near(contraction(0.31), 1);
  near(contraction(0.93), 0);
  for (let i = -100; i <= 100; i++) {
    const v = i / 100,
      m = swim({ turn: v });
    near(m.width, swim({ turn: v + 1 }).width);
    near(m.flex, 100 * (1 - m.width / 32));
    assert(m.width >= 24.64 && m.width <= 32);
  }
});

test('Independent spool speeds and station temperatures respond to the throttle', () => {
  let previous = -1;
  for (let throttle = 0; throttle <= 100; throttle++) {
    const m = cycle({ layout: 2, throttle, spread: 18 });
    assert(m.thrust > previous && m.hp > m.lp);
    assert(m.temps.every(Number.isFinite));
    assert(m.temps[3] === Math.max(...m.temps));
    assert(m.temps[5] < m.temps[4]);
    near(m.gap, 0.18);
    previous = m.thrust;
  }
  near(cycle({ layout: 1, throttle: 80, spread: 62 }).gap, 0);
});
test('The Saturn ruler identifies gaps, preserves the radius and gives Kepler periods', () => {
  near(distance(0), inner);
  near(distance(1), outer);
  for (const [i, b] of bands.entries()) assert.equal(zone(b[3]), i);
  assert.equal(zone(133550), '恩克缝');
  assert.equal(zone(136500), '基勒缝');
  assert(density(133550) < 0.01 && density(106050) > 0.12);
  near(orbitPeriod(107610), 10, 0.006);
  near(orbitPeriod(120000) / orbitPeriod(80000), 1.5 ** 1.5);
  for (let i = inner; i <= outer; i += 20) assert(density(i) >= 0 && density(i) <= 1);
});
test('The helm controls trim efficiency, lift and apparent wind', () => {
  for (let course = 28; course <= 168; course += 2) {
    const a = { course, trim: 4, wind: 19, auto: true, t: 0 };
    const base = sail(a);
    assert(Math.abs(base.trim - sheetAngle(course)) < 0.51);
    assert(base.speed >= sail({ ...a, auto: false }).speed);
    const slow = sail({ ...a, wind: 4 });
    assert(slow.lift <= base.lift);
    assert(base.awe > 0 && base.awa > 0 && base.awa <= 180);
    assert(base.lift <= 1 && base.lift >= 0);
  }
});
test('Flower layers spread in opposite directions and every ray opens', () => {
  const petals = blueprint();
  assert.equal(petals.length, rays);
  near((golden * 180) / Math.PI, 137.50776, 0.00001);
  for (const item of petals) {
    const pose = (b, c) => disposition(item, item.k, b, c);
    assert(pose(1, 0).incline < pose(0, 0).incline);
    assert(pose(1, 1).base > pose(1, 0).base);
    assert(Object.values(pose(0.5, 0.5)).every(Number.isFinite));
  }
});
test('Camera transforms are continuous through the complete inversion and lap seam', () => {
  assert(track.length > 800 && track.length < 825);
  assert(track.position(track.crown).normal.y < -0.98);
  const count = track.frames.length;
  for (let i = 0; i < count; i++) {
    const u = i / count;
    const { v, normal, forward, lateral, gForce } = track.position(u);
    near(track.advance(track.timeAt(u)), u);
    near(forward.dot(normal), 0);
    near(normal.dot(lateral), 0);
    assert(normal.dot(track.frames[(i + 1) % count].normal) > 0.995);
    assert(v > 0 && gForce < 5.1 && gForce > -1.1);
    assert(ride({ seconds: track.timeAt(u) }).location);
  }
  near(track.advance(track.duration), 0);
});

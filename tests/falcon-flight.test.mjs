import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chapters,
  duration,
  flightAt,
  missionClock,
} from '../src/screens/falcon-flight/mission.js';

test('the cinematic clock is continuous and flight data replay deterministically', () => {
  assert.deepEqual(flightAt(-1), flightAt(0));
  assert.deepEqual(flightAt(duration + 1), flightAt(duration));
  assert.equal(missionClock(flightAt(0).met), 'T−00:00:03');
  assert.equal(missionClock(flightAt(2.95).met), 'T−00:00:01');
  assert.equal(missionClock(flightAt(3).met), 'T+00:00:00');
  assert.equal(missionClock(flightAt(duration).met), 'T+00:08:24');
  let previous = flightAt(0);
  const samples = [];
  for (let frame = 1; frame <= duration * 60; frame++) {
    const s = flightAt(frame / 60);
    assert.ok(s.met > previous.met);
    assert.ok(s.height >= 0 && s.range >= previous.range);
    assert.ok(s.fuel <= previous.fuel && s.fuel >= 0 && s.fuel <= 100);
    assert.ok(Math.abs(s.pitch - previous.pitch) < 0.01);
    assert.ok(s.throttle >= 0 && s.throttle <= 1);
    assert.equal(s.engines > 0, s.throttle > 0);
    assert.ok(s.legs >= previous.legs && s.legs <= 1 && s.fins >= previous.fins && s.fins <= 1);
    if (frame % 90 === 0) samples.push(s);
    previous = s;
  }
  for (const state of samples.reverse()) assert.deepEqual(flightAt(state.t), state);
});

test('speed is the derivative of position in mission time, including descent and contact', () => {
  for (let frame = 1; frame < duration * 10; frame++) {
    const t = frame / 10,
      s = flightAt(t),
      before = flightAt(t - 0.0001),
      after = flightAt(t + 0.0001);
    const dt = after.met - before.met;
    const dx = (after.range - before.range) / dt,
      dy = (after.height - before.height) / dt;
    assert.ok(Math.abs(s.climb - dy) < 0.01);
    assert.ok(Math.abs(s.speed - Math.hypot(dx, dy)) < 0.01);
  }
  assert.ok(flightAt(54).climb > 0);
  assert.equal(flightAt(55).climb, 0);
  assert.ok(flightAt(56).climb < 0);
  assert.ok(flightAt(101.99).height > 0);
  for (const t of [102, 104, duration]) {
    const s = flightAt(t);
    assert.ok(s.contact);
    assert.equal(s.legs, 1);
    assert.equal(s.height, 0);
    assert.ok(s.speed < 1e-8);
    assert.equal(s.engines, 0);
  }
});

test('the timeline selects distinct stages and follows the first stage after separation', () => {
  const landmarks = chapters.map(([start, , , preview = start], i) => {
    assert.equal(flightAt(start).phase, i);
    const state = flightAt(preview);
    assert.equal(state.phase, i);
    return state;
  });
  assert.deepEqual(
    landmarks.map((s) => s.engines),
    [0, 9, 0, 0, 3, 1, 0],
  );
  assert.ok(landmarks[2].separation > 0);
  assert.equal(landmarks[2].upperBurn, 0);
  assert.equal(flightAt(41).upperBurn, 1);
  assert.equal(flightAt(41).engines, 0);
  assert.ok(flightAt(51).pitch < 0);
  assert.equal(landmarks[4].fins, 1);
  assert.equal(landmarks[5].legs, 0);
  assert.ok(flightAt(96).legs > 0 && flightAt(96).legs < 1);
});

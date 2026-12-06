import { test } from 'node:test';
import {
  impactLoad,
  impactPressure,
  gateLoad,
  sectionSample,
} from '../src/screens/hydro-works/loads.js';
import assert from 'node:assert/strict';
import { createBasinFlow } from '../src/screens/hydro-works/basin-flow.js';
import { createDischargeHistory } from '../src/screens/hydro-works/water-fields.js';
import { createHydrology } from '../src/screens/hydro-works/hydrology.js';
import {
  SITE_DATUM,
  SILL_Y,
  CREST_Y,
  BAY_WIDTH,
  FULL_LIFT,
} from '../src/screens/hydro-works/site.js';

test('a gate setpoint waits for simulation time; the hoist accelerates and reaches its target', () => {
  const sim = createHydrology('normal'),
    start = sim.read();
  sim.setGate(1, 0);
  sim.advance(0);
  assert.equal(sim.read().gateTargets[1], 0);
  assert.deepEqual(sim.read().gateFlows, start.gateFlows);
  sim.advance(1);
  const first = sim.read();
  assert.ok(first.gateOpenings[1] < start.gateOpenings[1] && first.gateOpenings[1] > 0);
  assert.ok(Math.abs(first.gateSpeeds[1]) < FULL_LIFT / 480);
  sim.advance(21);
  const working = sim.read();
  assert.equal(working.gateSpeeds[1], -FULL_LIFT / 480);
  assert.equal(working.gateOpenings[0], start.gateOpenings[0]);
  assert.equal(working.gateOpenings[2], start.gateOpenings[2]);
  assert.equal(working.gateLifts[1], FULL_LIFT * working.gateOpenings[1]);
  const a = working.gateLifts[1],
    h = working.head;
  assert.ok(
    Math.abs(working.gateFlows[1] - 0.62 * BAY_WIDTH * a * Math.sqrt(2 * 9.81 * (h - a / 2))) <
      1e-8,
  );
  sim.advance(480);
  assert.equal(sim.read().gateOpenings[1], 0);
  assert.equal(sim.read().gateFlows[1], 0);
  assert.equal(sim.read().gateSpeeds[1], 0);
});

test('reversing a travelling gate decelerates the hoist before changing direction', () => {
  const sim = createHydrology('normal');
  sim.setGate(0, 0);
  sim.advance(20);
  const closing = sim.read();
  sim.setGate(0, 1);
  sim.advance(1);
  const braking = sim.read();
  assert.ok(braking.gateSpeeds[0] < 0 && braking.gateSpeeds[0] > closing.gateSpeeds[0]);
  sim.advance(16);
  assert.ok(sim.read().gateSpeeds[0] > 0);
  sim.advance(480);
  assert.equal(sim.read().gateOpenings[0], 1);
  sim.setGate(-1, 0);
  sim.advance(600);
  assert.deepEqual(sim.read().gateOpenings, [0, 0, 0]);
  assert.ok(sim.read().discharge > 0, 'turbine discharge continues with all gates closed');
});

test('reservoir mass balance and history follow actual running gates', () => {
  const opened = createHydrology('flood'),
    closed = createHydrology('flood');
  opened.setGate(-1, 1);
  closed.setGate(-1, 0);
  for (const sim of [opened, closed]) {
    sim.advance(2.5 * 3600);
    const levels = sim.series('level');
    assert.equal(levels.length, 25);
    assert.equal(levels.at(-1), sim.read().level);
    assert.ok(levels.every(Number.isFinite));
  }
  assert.ok(opened.read().level < closed.read().level);
  assert.deepEqual(opened.series('rain'), closed.series('rain'));
});

test('the sill, crest, downstream channel and power calculation use the scene elevation datum', () => {
  const states = ['dry', 'normal', 'flood'].map((key) => createHydrology(key).read());
  let lastDischarge = 0,
    lastTail = -Infinity;
  for (const s of states) {
    assert.equal(s.head, Math.max(0, s.level - SITE_DATUM - SILL_Y));
    assert.equal(s.overflow, 0);
    assert.ok(s.discharge > lastDischarge && s.tail > lastTail);
    assert.ok(s.tail - SITE_DATUM >= 0.5 && s.tail - SITE_DATUM < 1.8);
    assert.ok(Math.abs(s.power - (s.turbine * 9.81 * (s.level - s.tail) * 0.87) / 1000) < 1e-9);
    lastDischarge = s.discharge;
    lastTail = s.tail;
  }
  assert.ok(Math.abs(states[1].tail - SITE_DATUM - 1) < 0.05);
  const storm = createHydrology('flood');
  storm.setGate(-1, 0);
  storm.advance(6 * 3600);
  const s = storm.read();
  assert.ok(s.level > SITE_DATUM + CREST_Y && s.overflow > 0);
  assert.ok(Math.abs(s.overflow - 280 * (s.level - (SITE_DATUM + CREST_Y)) ** 1.5) < 1e-8);
  assert.equal(s.discharge, s.overflow + s.turbine);
});

test('a pulse of gate discharge is retained independently in each bay as it travels downstream', () => {
  const history = createDischargeHistory();
  const closed = [0, 0, 5, 0, 0, 5, 0, 0, 5];
  const pulse = closed.slice();
  pulse.splice(3, 3, 256, 0.5, 8);
  const out = new Float64Array(3);
  const flow = (bay, age) => history.sample(bay, age, out)[0];
  history.update(0, closed);
  for (let i = 1; i <= 96; i++) history.update(i / 8, i <= 32 ? pulse : closed);
  assert.equal(flow(1, 0), 0);
  assert.ok(flow(1, 10) > 250);
  assert.equal(flow(0, 10), 0);
  assert.equal(flow(2, 10), 0);
  const stopped = history.data.slice();
  assert.equal(history.update(12, closed), false);
  assert.deepEqual(history.data, stopped);
  history.update(80, closed);
  assert.equal(flow(1, 60), 0);
  history.update(0, pulse, true);
  assert.ok(flow(1, 60) > 250);
});

test('stilling basin transports foam around solid baffles and retains it briefly after cutoff', () => {
  const field = createBasinFlow();
  const impacts = [
    { x: -19.5, z: 57.5, width: 14.6, flow: 298, velocity: 12.6 },
    { x: -4.5, z: 54.4, width: 14.2, flow: 177, velocity: 11.7 },
    { x: 10.5, z: 51.5, width: 13.9, flow: 80, velocity: 11.2 },
  ];
  const dry = impacts.map((jet) => ({ ...jet, flow: 0 }));
  const { data, width } = field.texture.image;
  const sample = (x, z) => {
    const i = (Math.floor(z - 44) * width + Math.floor(x + 38)) * 4;
    return Array.from(data.subarray(i, i + 4));
  };
  function total(channel) {
    let mass = 0;
    for (let i = channel; i < data.length; i += 4) mass += data[i];
    return mass;
  }
  field.update(0, impacts, true);
  for (let i = 1; i <= 120; i++) field.update(i / 12, impacts);
  for (const x of [-24, -17, -10, -3, 4, 11, 18]) assert.deepEqual(sample(x, 67), [128, 128, 0, 0]);
  assert.ok(sample(-19.5, 61)[1] > 156 && sample(-17, 72)[3] > 15);
  const present = total(3),
    version = field.texture.version;
  field.update(10, dry);
  assert.equal(field.texture.version, version);
  field.update(10 + 1 / 12, dry);
  assert.ok(total(3) > present * 0.8);
  for (let i = 2; i <= 900; i++) field.update(10 + i / 12, dry);
  assert.equal(total(2), 0);
  assert.equal(total(3), 0);
  field.update(0, impacts, true);
  assert.ok(total(3) > 0);
  field.update(0, dry, true);
  assert.equal(total(3), 0);
  field.dispose();
});

test('the plunge footprint integrates to arriving vertical momentum in kN', () => {
  const jet = { x: -4.5, z: 61, width: 13.2, flow: 400, fallSpeed: 5.5 };
  const load = impactLoad(jet);
  assert.equal(load.force, 2200);
  assert.equal(impactPressure(load, jet.x, jet.z), load.peak);
  assert.equal(impactPressure(load, jet.x + load.a + 0.01, jet.z), 0);
  const dx = (2 * load.a) / 40,
    dz = (2 * load.b) / 48;
  let total = 0;
  for (let i = 0; i < 40; i++)
    for (let j = 0; j < 48; j++)
      total +=
        dx *
        dz *
        impactPressure(load, jet.x - load.a + (i + 0.5) * dx, jet.z - load.b + (j + 0.5) * dz);
  assert.ok(Math.abs(load.force - total) < 1e-7);
  assert.equal(impactLoad({ ...jet, flow: 0 }).peak, 0);
  assert.equal(sectionSample('impact', load, (jet.z - 48) / 30).pressure, load.peak);
});

test('gate pressure and horizontal thrust use only the submerged projected panel', () => {
  const closed = gateLoad(0, SILL_Y + 5);
  assert.ok(Math.abs(closed.peak - 49.05) < 1e-9);
  assert.ok(Math.abs(closed.force - 0.5 * BAY_WIDTH * 9.81 * 25) < 1e-9);
  assert.ok(Math.abs(closed.pressureHeight - (SILL_Y + 5 / 3)) < 1e-9);
  assert.equal(sectionSample('pressure', closed, 1).pressure, 0);
  assert.equal(gateLoad(1, SILL_Y + 2).force, 0);
  const submerged = gateLoad(0.25, 67);
  const expected =
    BAY_WIDTH *
    (submerged.top - submerged.bottom) *
    9.81 *
    (67 - (submerged.top + submerged.bottom) * 0.5);
  assert.ok(Math.abs(submerged.force - expected) < 1e-8);
});

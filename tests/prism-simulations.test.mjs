/* SPDX-License-Identifier: MIT */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cycle, bounds, sample as cardiac } from '../src/screens/pulse/cycle.js';
import { checkpoints, length, sample as eruption } from '../src/screens/caldera/eruption.js';
import { orbit } from '../src/screens/singularity/geodesic.js';
import { thickness, core, shiftIce, sample as glacier } from '../src/screens/floe/drift.js';
import {
  rowCount,
  colCount,
  source,
  distance,
  sample as sound,
} from '../src/screens/resonance/acoustics.js';
import { sample as lens, stops, traceRay } from '../src/screens/optica/tracer.js';
import {
  rider,
  pace,
  duration as raceTime,
  sample as ski,
  times,
  gates,
  run,
} from '../src/screens/descent/race.js';
import {
  towers,
  cable,
  sample as bridge,
  vehicles,
  locate,
  wave,
} from '../src/screens/span/loads.js';
import { pieces, size, sample as ceramic } from '../src/screens/relic/ceramic.js';
import { sample as forest } from '../src/screens/canopy/climate.js';
import { Cloth, over } from '../src/screens/selvedge/cloth.js';
import { exchange, replay, history, duration, hz, levels } from '../src/screens/orderflow/book.js';

function near(a, b, tolerance = 1e-8) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b} within ${tolerance}`);
}

test('Pulse marks each phase on its exact boundary and keeps the two isovolumetric intervals flat', () => {
  for (const turns of [-3, 0, 12]) {
    assert.deepEqual(
      bounds.map((k) => cycle(k + turns).phase),
      [0, 1, 2, 3, 4, 0],
    );
  }
  const state = { t: 0, bpm: 72, stroke: 70, offset: 0 };
  const volume = (offset) => cardiac({ ...state, offset }).volume;
  near(volume(0.17), volume(0.235));
  near(volume(0.54), volume(0.63));
  near(volume(0.235) - volume(0.54), 70);
  near(cardiac(state).output, 5.04);
  for (let i = 0; i < 600; i++) {
    const v = volume(i / 600);
    assert.ok(v >= 52 - 1e-9 && v <= 122 + 1e-9);
  }
});

test('Caldera replay jumps, sensor channels and the periodic envelope agree', () => {
  const at = (t) => eruption({ shift: -13, t: t + 13, wind: 6 });
  const stages = checkpoints.map(at);
  assert.deepEqual(
    stages.map((m) => m.interval),
    [0, 1, 2, 3, 4],
  );
  assert.ok(stages[2].temp > stages[0].temp && stages[2].height > stages[3].height);
  for (const m of stages) {
    assert.deepEqual(m, at(m.t + length));
    assert.ok(m.channels.every((q) => Number.isFinite(q) && q >= 0));
  }
});

test('Singularity integrates both sides of the capture threshold and a straight control path', () => {
  const critical = 1.5 * Math.sqrt(3);
  const below = orbit(critical - 0.01),
    above = orbit(critical + 0.01);
  assert.equal(below.captured, true);
  assert.equal(above.captured, false);
  assert.ok(above.min > 1.5 && above.angle > orbit(6).angle);
  const line = orbit(2, 0);
  assert.equal(line.captured, false);
  near(line.min, 2, 0.001);
  assert.ok([...below.points, ...above.points, ...line.points].flat().every(Number.isFinite));
});

test('Floe interpolates every sampling site, then separates ice collapse, impact and drift', () => {
  for (let probe = 0; probe < thickness.length; probe++) {
    const x = probe * 2 - 18;
    near(core(x), thickness[probe]);
    if (probe) near(core(x - 1), (thickness[probe - 1] + thickness[probe]) / 2);
    near(glacier({ probe, t: 0, shift: 0 }).depth, thickness[probe] * 0.84);
  }
  assert.deepEqual(
    [3, 10, 13, 22].map((t) => glacier({ t, probe: 6, shift: 0 }).status),
    ['冰缘稳定', '冰缘剥落', '触水涌浪', '浮冰漂移'],
  );
  near(shiftIce(0).y, 0);
  assert.ok(shiftIce(0.18).y < shiftIce(0.7).y);
  assert.ok(shiftIce(0.7).away > shiftIce(0.18).away);
});

test('Resonance mirror paths meet the walls at the correct delay in all 224 seats', () => {
  const positions = new Set();
  for (let row = 0; row < rowCount; row++)
    for (let column = 0; column < colCount; column++) {
      const at = (finish) => sound({ row, column, finish });
      const m = at(0);
      positions.add(m.ear.join(','));
      assert.ok(m.first > 0 && m.rays.length === 5);
      assert.ok(at(1).tail < m.tail && m.tail < at(2).tail);
      for (const r of m.rays) {
        near(distance(m.ear, r.point) + distance(source, r.point), r.dist);
        near(r.delay * 343, r.dist);
        assert.ok(r.delay > m.delay && Math.abs(r.pan) <= 1);
      }
    }
  assert.equal(positions.size, 224);
});

test('Optica stops down without losing the centre ray, with symmetric ray intercepts', () => {
  let previous = Infinity;
  for (const [fstop, stop] of stops.entries()) {
    const m = lens({ focus: 15, tilt: 0, fstop });
    assert.ok(m.passing > 0 && m.passing <= previous);
    previous = m.passing;
    near(m.hole * stop, 50);
    near(m.blur(1.5), 0);
    assert.ok(m.blur(3) > 0);
    assert.ok(!m.rays[12].blocked && m.rays[12].pts.every((p) => p[1] === 0));
    for (let i = 0; i < 12; i++) assert.equal(m.rays[i].blocked, m.rays[24 - i].blocked);
  }
  assert.ok(previous < 10);
  near(traceRay(0.7, 1).intercept, traceRay(-0.7, 1).intercept);
  for (const tilt of [-6, 6]) {
    for (const ray of lens({ focus: 13, tilt, fstop: 0 }).rays)
      assert.ok(ray.pts.flat().every(Number.isFinite));
  }
});
test('Descent passes all gates, preserves the chosen split and finishes at the comparison time', () => {
  for (const run of [rider, pace]) {
    assert.ok(run.every((p, i) => p.v > 0 && (!i || p.t > run[i - 1].t)));
  }
  for (const [i, d] of times.entries()) {
    const t = rider[d * 4].t,
      m = ski({ t: 54.63, shift: t - 54.63 });
    near(m.lead.d, d);
    near(m.time, t);
    near(m.delta, t - pace[d * 4].t);
    assert.equal(m.gate, gates.filter((k) => k <= d).length);
    assert.equal(m.split, d === run ? -1 : i);
  }
  const finish = ski({ t: raceTime + 0.63, shift: 0 });
  near(finish.time, raceTime);
  assert.equal(finish.gate, 17);
  assert.ok(finish.delta < 0);
});

test('Span keeps the bridge anchored in each mode and counts traffic in both directions', () => {
  const state = { t: 17, wind: 18, traffic: vehicles.length, measure: 6 };
  near(cable(towers), cable(towers - 1e-7), 1e-6);
  near(cable(-32), cable(32));
  for (let mode = 0; mode < 3; mode++) {
    const input = { ...state, mode },
      model = bridge(input);
    near(wave(-towers, 2, input), 0);
    near(wave(towers, 2, input), 0);
    const traffic = vehicles.filter((v) => Math.abs(locate(v, input.t)) < towers);
    assert.equal(model.count, traffic.length);
    assert.equal(model.heavy, traffic.filter((v) => v.heavy).length);
    near(wave(13, 2, input), wave(13, 2 + 1 / model.rate, input));
    assert.ok(bridge({ ...input, traffic: 0 }).stress < model.stress);
  }
});

test('Relic partitions one full circumference into closed shards with aligned surface attributes', () => {
  const parts = pieces();
  assert.equal(parts.length, 31);
  near(
    parts.reduce((sum, p) => sum + p.area, 0),
    size[0] * size[1],
  );
  for (const p of parts) {
    assert.ok(p.area > 0 && p.poly.length >= 3);
    assert.equal(p.coords.length % 9, 0);
    assert.equal(p.coords.length, p.normals.length);
    assert.equal(p.uv.length * 3, p.coords.length * 2);
    assert.equal(p.mask.length, p.uv.length);
    assert.ok(p.coords.every(Number.isFinite) && p.normals.every(Number.isFinite));
  }
  assert.equal(ceramic({ spread: 30, index: 4, gaps: [0, 5, 6] }).shown, 28);
});

test('Canopy time, precipitation and seasons change related field readings', () => {
  const at = (hour, season = 1, weather = 0) => forest({ season, hour, wind: 1, weather });
  assert.equal(at(205).night, 1);
  near(at(205).lux, 0);
  for (let season = 0; season < 4; season++) {
    const sun = at(127, season),
      rain = at(127, season, 1);
    assert.ok(sun.lux > rain.lux && rain.lux > 0 && rain.rh > sun.rh && rain.air < sun.air);
  }
  assert.ok(at(122, 1).air > at(122, 3).air);
});

test('Selvedge preserves fixed points through drag, gusts and a long frame in every pin mode', () => {
  const c = new Cloth(14, 12),
    force = { wind: 54, weight: 46, kick: 0.2 };
  for (let mode = 0; mode < 3; mode++) {
    c.reset(mode);
    const start = c.pos.slice();
    assert.equal(
      c.fixed.reduce((n, x) => n + x, 0),
      [2, 15, 3][mode],
    );
    c.grab = 120;
    c.target = [-0.8, 0.28, 2.5];
    for (let i = 0; i < 20; i++) c.advance(1 / 60, i / 60, force);
    near(c.pos[c.grab * 3 + 2], 2.5, 0.0001);
    c.grab = -1;
    assert.equal(c.advance(3, 3.4, force), 6);
    assert.ok(c.pos.every(Number.isFinite) && Number.isFinite(c.mean));
    for (let k = 0; k < c.total; k++)
      if (c.fixed[k]) {
        assert.deepEqual(c.pos.slice(k * 3, k * 3 + 3), start.slice(k * 3, k * 3 + 3));
      }
  }
  for (const [style, pattern] of ['10101010', '11001100', '01111011'].entries()) {
    assert.equal(Array.from(pattern, (_, i) => +over(i, 0, style)).join(''), pattern);
  }
});

test('Orderflow matches at resting prices by price then FIFO, retaining immutable earlier queues', () => {
  const { asks, bids, cancel, send } = exchange();
  send(-1, 101, 6);
  send(-1, 100, 5);
  send(-1, 100, 2);
  const past = asks.slice();
  assert.deepEqual(
    send(1, 100, 6).map((f) => [f.price, f.qty, f.maker]),
    [
      [100, 5, 2],
      [100, 1, 3],
    ],
  );
  assert.equal(asks[0].qty, 1);
  assert.equal(past[0].qty, 7);
  assert.deepEqual(
    send(1, 102, 10).map((f) => f.qty),
    [1, 6],
  );
  assert.equal(asks.length, 0);
  assert.equal(bids[0].qty, 3);
  send(1, 102, 9);
  cancel(1, 0, 0);
  assert.equal(bids[0].qty, 9);
  assert.equal(bids[0].orders.length, 1);
  cancel(1, 0, 0);
  assert.equal(bids.length, 0);
});

test('Orderflow replay conserves volume and depth at each frame and never reports pre-roll trades', () => {
  const { frames, trades, opening } = replay();
  assert.equal(frames.length, history + duration * hz);
  assert.ok(trades.length > 100 && trades.every((f, i) => f.step >= 0 && f.index === i));
  let volume = 0,
    last = opening,
    done = 0;
  for (const frame of frames.slice(history)) {
    for (const f of frame.fills) {
      last = f.price;
      volume += f.qty;
      assert.equal(trades[done++].step, frame.step);
    }
    assert.equal(frame.last, last);
    assert.equal(frame.done, done);
    assert.equal(frame.volume, volume);
    assert.ok(frame.high >= last && frame.low <= last);
    assert.ok(frame.asks[0].price > frame.bids[0].price);
    for (const side of [1, -1]) {
      const set = side > 0 ? frame.bids : frame.asks;
      assert.equal(set.length, levels);
      for (const [k, l] of set.entries()) {
        if (k) assert.ok((set[k - 1].price - l.price) * side > 0);
        assert.equal(
          l.qty,
          l.orders.reduce((n, o) => n + o.qty, 0),
        );
      }
    }
  }
  assert.equal(done, trades.length);
});

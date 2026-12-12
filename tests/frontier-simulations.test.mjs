/* SPDX-License-Identifier: MIT */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectors, geometry, records, sample as detect } from '../src/screens/ice-array/events.js';
import { period, sample as lattice } from '../src/screens/moire/lattice.js';
import { bands, lightcurve, spectrum, sample as transit } from '../src/screens/transit/spectrum.js';
import { links, paths, zones, sample as trace } from '../src/screens/connectome/network.js';
import { pulse, widths, sample as probe } from '../src/screens/attosecond/wave.js';
import {
  field,
  hotCapacity,
  dispatch,
  sample as tower,
} from '../src/screens/heliostat/dispatch.js';
import { parts, sample as cell } from '../src/screens/electrolyzer/cell.js';
import { wells, sample as storage } from '../src/screens/carbon-vault/strata.js';
import { cuts, shares, sample as column } from '../src/screens/refinery/column.js';
import { advance, sample as charge } from '../src/screens/ion-cell/charge.js';
import { designs, rank, sample as review } from '../src/screens/research-engine/design.js';
import { hubs, layers, series, sample as city } from '../src/screens/sky-city/flow.js';

const sum = (a) => a.reduce((n, x) => n + x, 0);
function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`);
}

test('Ice Array replays the same geometry and integrates the time histogram exactly', () => {
  assert.deepEqual(detectors(), geometry);
  assert.equal(geometry.length, 86 * 60);
  assert.equal(new Set(geometry.map(([x, y, z]) => [x, y, z].join())).size, geometry.length);
  assert.equal(records.length, 3);
  for (const [event, data] of records.entries()) {
    near(Math.hypot(...data.axis), 1);
    assert.equal(sum(data.bins), data.sum);
    assert.ok(
      data.hits.every(
        ({ time }, i, arr) => time >= 0 && time <= 1 && (!i || time >= arr[i - 1].time),
      ),
    );
    for (const t of [0, 2.3, 5, 9.8, 12, 13.5]) {
      const r = detect({ event, t });
      const hits = data.hits.filter((h) => h.time <= r.progress);
      assert.equal(r.count, hits.length);
      assert.equal(r.charge, sum(hits.map((h) => h.charge)));
    }
    assert.equal(detect({ event, t: 10 }).charge, data.sum);
    assert.equal(detect({ event, t: 13.5 }).count, 0);
  }
});

test('Moiré period scales with twist, independent of the visual gap', () => {
  near(period(60), 0.246);
  assert.ok(period(1.1) > 12.8 && period(1.1) < 12.9);
  for (let i = 50; i < 600; i++) assert.ok(period(i / 100) > period((i + 1) / 100));
  const a = lattice({ theta: 2.3, gap: 0 }),
    b = lattice({ theta: 2.3, gap: 80 });
  near(a.area, b.area);
  near(a.area, (a.cycle ** 2 * Math.sqrt(3)) / 2);
  assert.ok(a.spread < b.spread);
});

test('Transit dip is symmetric and the absorption feature weakens with haze', () => {
  const [blue, center, red] = bands,
    depth = spectrum(center);
  assert.ok(depth > Math.max(spectrum(blue), spectrum(red), spectrum(center, 100)));
  assert.equal(lightcurve(0, depth), 100);
  near(lightcurve(0.5, depth), 100 - depth);
  for (let n = 0; n <= 100; n++) near(lightcurve(n / 100, depth), lightcurve(1 - n / 100, depth));
  const state = { haze: 0, lambda: 4300 };
  for (const t of [0, 11, 33, 42, 84]) {
    const a = transit({ ...state, t }),
      b = transit({ ...state, t: 168 - t });
    near(a.light, b.light);
    a.planet.forEach((v, i) => near(v, b.planet[i]));
  }
});

test('Connectome hop masks contain only reachable nodes and their shared edges', () => {
  for (const start of zones.keys()) {
    const { tiers, order } = paths(start);
    assert.equal(new Set(order).size, zones.length);
    assert.equal(tiers[start], 0);
    assert.ok(links.every(([a, b]) => Math.abs(tiers[a] - tiers[b]) <= 1));
    const seen = new Set([start]);
    for (let steps = 0; steps <= Math.max(...tiers); steps++) {
      const active = trace({ focus: start, steps });
      assert.equal(active.count, seen.size);
      assert.equal(active.active, links.filter(([a, b]) => seen.has(a) && seen.has(b)).length);
      const frontier = new Set(seen);
      for (const [a, b] of links) {
        if (frontier.has(a)) seen.add(b);
        if (frontier.has(b)) seen.add(a);
      }
    }
  }
});

test('Attosecond pulse uses the selected FWHM and separates the two pulses under delay', () => {
  for (const [width, w] of widths.entries()) {
    near(pulse(0, w), 1);
    near(pulse(w / 2, w), 0.5);
    near(pulse(-w / 2, w), 0.5);
    const a = probe({ t: 4, width, delay: 0 }),
      b = probe({ t: 4, width, delay: 750 });
    near(a.position, a.probe);
    assert.ok(b.probe < b.position && b.overlap < a.overlap);
  }
});

test('Solar tower balances stored heat across every five-minute dispatch boundary', () => {
  assert.equal(field.length, 9426);
  assert.equal(tower({ hour: 720 }).flux, 918);
  assert.equal(tower({ hour: 360 }).hot, 0);
  for (let hour = 360; hour < 1380; hour += 5) {
    const a = tower({ hour }),
      b = tower({ hour: hour + 5 });
    const { solar, target } = dispatch(hour / 60);
    near(a.heat, solar);
    near(a.out, Math.min(target, solar + a.hot * 12) * 0.391);
    near(b.hot, a.hot + a.charge / 12);
    near(tower({ hour: hour + 2.5 }).hot, (a.hot + b.hot) * 0.5);
    assert.ok(a.hot >= 0 && a.hot <= hotCapacity);
    assert.ok(a.charge + a.out / 0.391 <= a.heat + 1e-8);
  }
  const night = tower({ hour: 1200 });
  assert.ok(!night.tracking && night.charge < 0 && night.out > 0);
});

test('PEM plates move symmetrically about the membrane while the particle ratio stays 2 to 1', () => {
  for (const spread of [0, 25, 70, 100]) {
    for (const drive of [0, 54, 100]) {
      const { spots, hydrogen, oxygen } = cell({ spread, drive, layer: 4 });
      near(spots[4], 0);
      assert.equal(hydrogen, 2 * oxygen);
      for (const [i, x] of spots.entries()) {
        near(x, -spots.at(-1 - i));
        if (i) assert.ok(x - spots[i - 1] + 1e-8 >= (parts[i - 1][1] + parts[i][1]) / 2);
      }
    }
  }
});

test('Carbon vault has no initial plume and the cutaway does not change the well readings', () => {
  const at = (year, lift = 0) => storage({ year, view: 3, lift });
  assert.equal(at(0).area, 0);
  assert.deepEqual(
    at(0).readings,
    wells.map(() => 0),
  );
  for (let year = 1; year <= 40; year++) {
    const snapshot = at(year);
    assert.ok(snapshot.area > at(year - 1).area);
    assert.ok(snapshot.readings.every((v) => v >= 0 && v <= 100));
    assert.deepEqual(snapshot.readings, at(year, 100).readings);
  }
  assert.ok(at(40).readings.every((v) => v > 0));
});

test('Distillation displays the same six cuts in order and allocates the whole input', () => {
  for (const [feed, row] of shares.entries()) {
    assert.equal(row.length, cuts.length);
    assert.equal(sum(row), 100);
    let previous = Infinity;
    for (const cut of cuts.keys()) {
      const m = column({ feed, cut, ratePct: 53 });
      assert.equal(m.value, row[cut]);
      assert.ok(m.height < previous);
      previous = m.height;
      near(m.flow, 0.53);
    }
  }
});

test('Ion cell stops at both ends without losing the particle inventory', () => {
  const state = { mode: 0, soc: 50, chargeFlow: 0, paused: false };
  for (const mode of [0, 1]) {
    state.mode = mode;
    for (let i = 0; i < 90; i++) {
      const before = charge(state);
      advance(state, 1);
      const after = charge(state);
      assert.equal(after.positive + after.negative, 240);
      assert.ok((after.negative - before.negative) * after.sign >= 0);
    }
    assert.equal(state.soc, mode === 0 ? 100 : 0);
    assert.equal(charge(state).moving, false);
  }
  state.mode = 0;
  state.paused = true;
  advance(state, 20);
  assert.equal(state.soc, 0);
});

test('Research scoring moves from the lightest to the coolest candidate and review converges', () => {
  assert.equal(rank(0).best.fins, 4);
  assert.equal(rank(100).best.fins, 16);
  let last = 0;
  for (let weight = 0; weight <= 100; weight++) {
    const { sorted, best } = rank(weight);
    assert.equal(sorted.length, designs.length);
    assert.ok(best.id >= last);
    last = best.id;
    assert.ok(sorted.every((d, i) => d.rank === i + 1 && (!i || d.score <= sorted[i - 1].score)));
    assert.equal(review({ weight, run: 7 }).selected.id, best.id);
  }
  for (const run of [0, 2.239, 2.24, 4.479, 4.48, 6.719, 6.72]) {
    const { selected, comparison } = review({ weight: 43, run });
    assert.notEqual(selected.id, comparison.id);
  }
});

test('Sky City keeps hourly layer stacks, hub totals and the previous-hour delta consistent', () => {
  for (const [hub, h] of hubs.entries()) {
    const rows = series(h);
    for (let hour = 0; hour < 24; hour++) {
      const m = city({ hub, minute: 60 * hour });
      assert.equal(m.traffic.length, layers.length);
      assert.deepEqual(m.traffic, rows[hour]);
      assert.equal(m.total, sum(rows[hour]));
      assert.equal(m.delta, m.total - sum(rows[(hour + 23) % 24]));
    }
  }
});

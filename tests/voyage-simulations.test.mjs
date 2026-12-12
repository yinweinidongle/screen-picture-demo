/* SPDX-License-Identifier: MIT */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { batchMotion, mount } from '../src/shared/voyage/fabric.js';
import {
  cycle,
  transport,
  wheelAngle,
  base,
  level,
  trailer,
  slots,
  filled,
  blocks,
  slot,
  truckX,
  yardZ,
  length,
} from '../src/screens/tideport/voyage.js';
import { compute, modules, position, name } from '../src/screens/flux-core/telemetry.js';
import { sample as dive, waterColumn, terrain } from '../src/screens/blue-abyss/survey.js';
import { approach, duration } from '../src/screens/skyport/schedule.js';
import { sample as mine, points, intensity } from '../src/screens/strata/geology.js';
import { sample as storm, windAt, fix } from '../src/screens/cyclone/forecast.js';
import { earthBasis, relative } from '../src/shared/voyage/planet.js';
import {
  sample as wafer,
  dies,
  pitch,
  radius as waferRadius,
  resolve,
  chosen,
  flagged,
  good,
  linkLength,
  stations,
  visits,
} from '../src/screens/wafer-fab/process.js';
import { sample as lab, rendezvous, period } from '../src/screens/orbital-lab/orbit.js';
import { network, sample as water } from '../src/screens/subterra/network.js';
import { farm, curve, units, output, sample as wind } from '../src/screens/wind-shelf/forecast.js';
import {
  orders,
  inventory,
  packageAt,
  stock,
  height,
  base as dock,
  used,
  phases,
  sample as warehouse,
} from '../src/screens/cargo-grid/dispatch.js';
import {
  sample as stadium,
  capacity,
  bands,
  zones,
  attendance,
  crowd,
} from '../src/screens/stadium/attendance.js';
function close(a, b, tolerance = 1e-6) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} deviates from ${b} by ${Math.abs(a - b)}`);
}
test('Motion batching preserves nested transforms, per-instance colors and shadow boundaries', () => {
  const scene = new T.Scene();
  const root = mount(scene, 4, 0, 2);
  const frame = mount(root, -1, 4, 0);
  const hinges = [mount(frame, 1, 2, 0), mount(frame, -1, 0, 2)];
  const geometry = new T.BoxGeometry();
  const material = new T.MeshStandardMaterial();
  const parts = hinges.map((hinge, n) => {
    const part = new T.InstancedMesh(geometry, material, 2);
    part.position.y = 0.5;
    part.rotation.x = n * 0.5;
    hinge.add(part);
    for (let i = 0; i < 2; i++) {
      part.setMatrixAt(i, new T.Matrix4().makeTranslation(0, i + 1, n));
      part.setColorAt(i, new T.Color(n, i, 0.25));
    }
    return part;
  });
  const shadow = parts[0].clone();
  shadow.castShadow = true;
  hinges[0].add(shadow);
  const sync = batchMotion(root, [...parts, shadow], 6);
  const batch = root.children.find((node) => node.isInstancedMesh);
  assert.equal(batch.count, 4);
  assert.equal(shadow.parent, hinges[0]);
  const actual = new T.Matrix4();
  const color = new T.Color();
  for (const t of [0, 0.34, 1.42, -1.5]) {
    root.rotation.y = t;
    frame.rotation.z = 0.7 * t;
    hinges[0].rotation.y = t;
    hinges[1].rotation.x = -2 * t;
    sync();
    for (const [n, hinge] of hinges.entries()) {
      for (let i = 0; i < 2; i++) {
        const slot = n * 2 + i;
        const expected = hinge.matrixWorld
          .clone()
          .multiply(parts[n].matrix)
          .multiply(new T.Matrix4().makeTranslation(0, i + 1, n));
        batch.getMatrixAt(slot, actual);
        actual.premultiply(root.matrixWorld);
        actual.elements.forEach((v, index) => close(v, expected.elements[index]));
        batch.getColorAt(slot, color);
        assert.deepEqual(color.toArray(), [n, i, 0.25]);
      }
    }
  }
});

test('Tideport follows a single box continuously through all four physical handoffs', () => {
  assert.equal(cycle(0).cargo.y, base);
  assert.equal(cycle(4).y, base + level);
  assert.equal(cycle(41).cargo.y, trailer);
  assert.equal(cycle(75).cargo.x, truckX);
  assert.equal(cycle(76).cargo.z, yardZ);
  assert.equal(cycle(108).cargo.y, slot);
  for (const k of [5, 41, 43, 75, 77, 108]) {
    const before = cycle(k - 0.0001),
      after = cycle(k + 0.0001);
    for (const axis of ['x', 'y', 'z', 'yaw']) close(before.cargo[axis], after.cargo[axis], 0.0001);
  }
  assert.deepEqual(cycle(length), cycle(0));
  for (const k of ['x', 'z', 'yaw']) close(transport(116)[k], transport(0)[k]);
  assert.equal(blocks.length, 32);
  assert.equal(
    filled,
    blocks.flatMap((b) => b.rows).reduce((n, r) => n + r[2], 0),
  );
  assert.ok(slots >= filled);
});
test('AGV wheel angles follow the driven arc, remain fixed at handoff and continue over the loop', () => {
  for (const side of [-1, 1]) {
    close(wheelAngle(21, side), -78 / 0.63);
    close(wheelAngle(24, side), wheelAngle(41, side));
    close(wheelAngle(75, side), wheelAngle(79, side));
    close(wheelAngle(116 - 0.001, side), wheelAngle(116 + 0.001, side), 0.0001);
  }
  close((wheelAngle(75, -1) - wheelAngle(75, 1)) * 0.63, 1.44 * Math.PI);
});
test('Flux balances the rack flows, temperatures and electrical overheads', () => {
  const input = { load: 76, flow: 142, feed: 24, t: 3.5, rack: 8 };
  const a = compute(input),
    b = compute({ ...input, flow: 178 });
  assert.equal(new Set(a.row.map((_, i) => name(i))).size, modules);
  assert.equal(new Set(a.row.map((_, i) => String(position(i)))).size, modules);
  close(
    a.row.reduce((n, r) => n + r.localFlow, 0),
    input.flow,
  );
  close(a.ret, a.row.reduce((n, r) => n + r.returnTemp * r.localFlow, 0) / input.flow);
  close(a.split.reduce((a, b) => a + b, 0) / a.total, a.pue);
  assert.ok(a.hot > b.hot && a.pump < b.pump && a.active === a.row[8]);
});
test('Abyss depth, pressure, water temperature and seafloor range share a datum', () => {
  const at = (t) => dive({ t, depth: 3276, dive: 0 });
  assert.ok(at(0).surface);
  assert.equal(at(0).depth, 0);
  const floor = at(46);
  assert.equal(floor.depth, 3276);
  close(floor.distance, floor.y - terrain(floor.x, floor.z));
  for (let t = 1; t <= 46; t++) {
    assert.ok(at(t).depth > at(t - 1).depth && at(t).distance > 0);
    assert.ok(at(t).temp < at(t - 1).temp);
    close(at(t).pressure, waterColumn(at(t).depth).pressure);
  }
  assert.deepEqual(at(81), dive({ t: 81, depth: 3276, dive: null }));
});
test('Skyport telemetry differentiates the two flight paths, including wheel contact', () => {
  for (const inbound of [true, false]) {
    for (let i = 1; i < duration * 10; i++) {
      const t = i / 10,
        d = 0.0001;
      const p = approach(t, inbound),
        a = approach(t - d, inbound),
        b = approach(t + d, inbound);
      close((b.x - a.x) / (2 * d), p.speed, 0.001);
      if (!inbound || t !== 24) close((b.y - a.y) / (2 * d), p.climb, 0.001);
      assert.ok(p.y >= 0 && p.gear >= 0 && p.gear <= 1);
      if (p.y === 0) assert.equal(p.gear, 1);
    }
  }
  assert.equal(approach(30).y, 0);
  assert.equal(approach(24, true).y, 0);
  assert.equal(approach(duration).gear, 0);
});
test('Strata mine transport and point samples use the current slice and fan setting', () => {
  const input = { level: 1, fan: 80, load: 74, slice: 10.1 };
  const a = mine({ ...input, t: 14 }),
    b = mine({ ...input, fan: 40, t: 29 });
  assert.equal(a.tonnage, 6);
  assert.equal(b.tonnage, 0);
  close(a.watts, 8 * b.watts);
  close(a.flow, 2 * b.flow);
  for (const [i, [x, y]] of points.entries()) {
    close(a.readings[i], intensity(x, y, input.slice, input.load));
    assert.ok(a.readings[i] > intensity(x, y, -30, input.load));
  }
});
test('Storm Atlas moves the coordinates with the storm and keeps the sampling layer independent of time', () => {
  const middle = fix(48);
  assert.ok(fix(0).pressure > middle.pressure && fix(72).speed < middle.speed);
  for (let i = 0; i < 72; i++) {
    const m = storm({ t: 0, shift: i, altitude: 1, distance: 63 });
    const basis = earthBasis(m.lat, m.lon);
    close(basis.determinant(), 1);
    close(relative(m.lat, m.lon, basis, 127.42).length(), 0);
    assert.ok(relative(m.lat + 0.1, m.lon, basis, 127.42).z < 0);
    close(m.wind, windAt(63, m.radius, m.speed, 1));
    assert.ok(m.wind > windAt(63, m.radius, m.speed, 13));
  }
});
test('Wafer transport solves both arm links and identifies every die on the same grid used for drawing', () => {
  assert.equal(new Set(dies.map((d) => d.key)).size, dies.length);
  for (const [id, { i, j }] of dies.entries()) {
    assert.equal(resolve(i * pitch, j * pitch), id);
    assert.ok(Math.hypot(Math.abs(i) + 0.48, Math.abs(j) + 0.48) * pitch <= waferRadius);
  }
  assert.equal(resolve(waferRadius, waferRadius), -1);
  assert.ok(flagged.length > 0 && good + flagged.length <= dies.length);
  for (const ix of flagged) assert.equal(dies[ix].status, 2);
  const data = (t) => wafer({ t, offset: 0, selected: chosen });
  for (let i = 0; i < 540; i++) {
    const { x, z, shoulder, wrist, yaw, lift, shutter, moving } = data(i * 0.1);
    for (const [v, f] of [
      [x, Math.cos],
      [z, Math.sin],
    ]) {
      close(linkLength * (f(shoulder) + f(wrist)) + 1.49 * f(yaw), v);
    }
    assert.ok(lift >= 2.31 && lift <= 3.26);
    if (moving) assert.equal(shutter, 0);
  }
  for (const [i, [x, z]] of stations.entries()) {
    const at = data(visits[2 * i]);
    close(at.x, x);
    close(at.z, z);
  }
});
test('Orbital Lab keeps its ground track continuous across a revolution, and power follows array tilt and light', () => {
  const start = { t: 0, seek: 0, orbit: 0, manual: null, override: 1 };
  const time = period / 12;
  const before = lab({ ...start, t: time - 0.0001 }),
    after = lab({ ...start, t: time + 0.0001 });
  close(before.lon, after.lon, 0.001);
  close(before.lat, after.lat, 0.001);
  const aligned = lab(start);
  close(aligned.kW, 64.32);
  assert.ok(lab({ ...start, manual: -48 }).kW < aligned.kW);
  assert.equal(lab({ ...start, override: 2 }).kW, 0);
  assert.equal(rendezvous(38).distance, 0);
  assert.equal(rendezvous(62.99).aligned, true);
  assert.equal(rendezvous(65).aligned, false);
  assert.deepEqual(rendezvous(0), rendezvous(94));
});
test('Subterra conserves every system across all four branches and repeats at midnight', () => {
  for (const h of [0, 7.7, 13.2, 18, 23.87]) {
    for (const [demand, rain] of [
      [87, 12],
      [113, 95],
    ]) {
      const a = network(h, demand, rain),
        b = network(h + 24, demand, rain);
      for (const [j, values] of a.rates.entries()) {
        close(
          values.reduce((n, v) => n + v, 0),
          a.gross[j],
        );
        values.forEach((v, i) => close(v, b.rates[j][i]));
        const state = water({ demand, rain, offset: h, t: 0, selected: j, zone: 3 });
        close(state.sector, values[3]);
        assert.ok(state.storage >= 0 && state.storage <= 1);
      }
    }
  }
});
test('Offshore Wind recomputes wake direction and grid output after an individual machine stops', () => {
  assert.equal(curve(2), 0);
  assert.equal(curve(13), output);
  assert.equal(curve(26), 0);
  const a = farm(10, 0),
    b = farm(10, 0, [2]),
    c = farm(10, Math.PI);
  assert.equal(a.length, units.length);
  assert.equal(a[2].loss, 0);
  assert.ok(b[7].loss < a[7].loss && c[2].loss > a[2].loss);
  assert.equal(b[2].rpm, 0);
  assert.equal(b[2].power, 0);
  const m = wind({ direction: 0, speed: 10, idle: [2], t: 0, selected: 7 });
  close(
    m.power,
    b.reduce((n, r) => n + r.power, 0),
  );
  close(m.exported, m.power * 0.972);
  assert.ok(m.active <= units.length - 1 && m.factor < 1 && m.factor > 0);
});
test('Cargo Grid follows each reserved item continuously from its own slot to its own exit', () => {
  assert.deepEqual(inventory(), stock);
  assert.equal(stock.length, 910);
  assert.equal(stock.filter((v) => v.reserved).length, orders.length);
  for (const [idx, [, , column, level, direction, target, gate]] of orders.entries()) {
    assert.ok(
      stock.some((a) => a.reserved && a.k === column && a.j === level && a.d === direction),
    );
    close(packageAt(0, idx).y, height(level));
    for (const [t] of phases.slice(1)) {
      const a = packageAt(t - 0.00001, idx),
        b = packageAt(t + 0.00001, idx);
      for (const field of ['x', 'y', 'z']) close(a[field], b[field], 0.001);
    }
    const last = packageAt(60, idx);
    close(last.z, target);
    close(last.y, dock);
    assert.ok(last.handler.includes(gate));
    assert.deepEqual(packageAt(62, idx), packageAt(0, idx));
    assert.equal(warehouse({ t: 7, order: idx, offset: 0 }).occupied, used - 1);
  }
});
test('Ring Arena counts modelled seats, preserves spectators through exit playback and reverses an opening roof', () => {
  assert.equal(capacity, 30790);
  assert.equal(
    bands.reduce((v, r) => v + r.n, 0),
    capacity,
  );
  assert.equal(zones.length, 8);
  assert.equal(attendance(0).inside, crowd);
  assert.equal(attendance(0).rate, 0);
  let last = crowd;
  for (let i = 0; i <= 220; i++) {
    const m = attendance(i / 10);
    assert.equal(m.inside + m.exit, crowd);
    assert.ok(m.inside <= last);
    last = m.inside;
    assert.equal(m.rate, attendance(i / 10 - 1).inside - m.inside);
    for (const [k, r] of m.districts.entries()) {
      assert.equal(r.inside + r.out, zones[k].initial);
      assert.ok(r.ratio >= 0 && r.ratio <= 1);
    }
  }
  assert.equal(last, 0);
  const start = {
    zone: 0,
    base: 0,
    since: 0,
    mode: 0,
    last: 0,
    t: 4.05,
    roof: 0,
    from: 100,
    level: 96,
    light: 0,
  };
  const mid = stadium(start);
  close(mid.roof, 50);
  const reverse = { ...start, last: start.t, from: mid.roof, roof: 100 };
  close(stadium(reverse).roof, mid.roof);
  close(stadium({ ...reverse, t: 11 }).roof, 100);
});

// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode as decodeCity, project, locate } from '../src/screens/manhattan/geography.js';
import { network, day, crossings } from '../src/screens/manhattan/traffic.js';
import {
  decode as decodeTerrain,
  project as projectMountain,
} from '../src/screens/rainier/elevation.js';
import { survey } from '../src/screens/rainier/patrol.js';
import { lightField, clearRidges, rise } from '../src/screens/rainier/relief.js';

const read = (name) => readFileSync(new URL('../assets/geo/' + name + '.bin', import.meta.url));
const nyc = read('manhattan'),
  dem = read('rainier');
const city = decodeCity(nyc),
  terrain = decodeTerrain(dem);
const near = (n, target, tolerance = 1e-7) =>
  assert.ok(Math.abs(n - target) < tolerance, n + ' differs from ' + target);

test('Local packs validate their signatures and consume exactly the expected bytes', () => {
  assert.throws(() => decodeCity(dem), /Unknown map/);
  assert.throws(() => decodeTerrain(nyc), /Unknown map/);
  assert.throws(() => decodeCity(nyc.subarray(0, 27)), RangeError);
  assert.throws(() => decodeTerrain(Buffer.concat([dem, Buffer.alloc(2)])), /Unexpected/);
});
test('The projected NYC scene preserves the landmark, metre units and usable geometry', () => {
  assert.equal(city.land.length, 4);
  assert.equal(city.streets.length, 5572);
  assert.equal(city.buildings.length, 16567);
  const b = city.landmark;
  assert.equal(city.buildings[b.index], b);
  const [lon, lat] = locate(b.x, b.z);
  near(lon, -74.01317, 0.00002);
  near(lat, 40.713009, 0.00002);
  near(project(lon, lat)[0], b.x);
  near(b.height, 429.3);
  for (const p of city.buildings) {
    assert.ok(p.rings.length && p.rings[0].length >= 3);
    assert.ok(p.height > 0 && p.height <= b.height);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
  }
  for (const road of city.streets) assert.ok(road.points.length > 1 && road.grade <= 3);
});
test('Traffic is periodic, directional and consistent with the three crossing counters', () => {
  assert.deepEqual(day.at(-1), day[0]);
  assert.ok(network(8.25).n > network(8.25).out);
  assert.ok(network(18.5).out > network(18.5).n);
  assert.ok(network(19).speed < network(3).speed);
  for (const p of day) {
    assert.equal(p.bridges.length, crossings.length);
    assert.equal(p.n + p.out, p.total);
    assert.equal(
      p.total,
      p.bridges.reduce((a, b) => a + b.total, 0),
    );
    for (const b of p.bridges) assert.ok(b.speed > 0 && b.pressure >= 0 && b.pressure <= 1);
  }
});
test('DEM interpolation, geographic readout and slope use unscaled heights', () => {
  const { peak, cell, n, span, grid, elevation } = terrain;
  near(peak.h, 4.3906, 0.0001);
  const [x, z] = projectMountain(peak.lon, peak.lat);
  near(peak.x, x);
  near(peak.z, z);
  near(cell * 1000, 31.25);
  near(elevation(-span / 2, span / 2), grid[n * (n - 1)]);
  near(elevation(span / 2, -span / 2), grid[n - 1]);
  const i = 384 * n + 384;
  near(elevation(cell / 2, cell / 2), (grid[i] + grid[i + 1] + grid[i + n] + grid[i + n + 1]) / 4);
  assert.ok(peak.slope >= 0 && peak.slope < 20);
  const light = lightField(terrain);
  assert.equal(light.length, n * n * 4);
  assert.ok(light.some((v, i) => i % 4 === 3 && v === 0));
  assert.ok(light.some((v, i) => i % 4 === 3 && v === 255));
});
test('Route samples stay above the terrain and close continuously at the profile seam', () => {
  const plan = survey(terrain);
  assert.ok(plan.length > 34 && plan.length < 35);
  assert.deepEqual(plan.get(0), plan.get(1));
  assert.equal(plan.stations.length, 5);
  for (let i = 0; i <= 2048; i++) {
    const p = plan.sample({ progress: i / 2048 });
    assert.ok(p.flight - p.h > 0.14);
    assert.ok(p.speed >= 1 && p.speed <= 136);
    near(p.h, terrain.elevation(p.x, p.z));
    near(p.point.h, p.h);
    assert.ok(Number.isFinite(p.track) && Math.abs(p.roll) <= 0.37);
  }
  for (const stop of plan.stations) {
    const p = plan.sample({ progress: stop.t });
    near(p.x, stop.x);
    near(p.z, stop.z);
    near(p.h, stop.h);
  }
  const point = terrain.inspect(1, 2);
  assert.equal(plan.sample({ progress: 0.34, spot: point }).point, point);
});
test('The chase camera keeps its target and clears the ridges on both sides of the flight', () => {
  const plan = survey(terrain);
  let lifts = 0;
  for (let i = 0; i < 1024; i++) {
    const m = plan.sample({ progress: i / 1024 });
    for (const drift of [-0.106, 0.106]) {
      const yaw = m.track + 2.083 + drift;
      const target = m.flight * rise;
      const pose = [m.x, target, m.z, yaw, 0.274, 1.42];
      clearRidges(terrain, pose, true);
      near(pose[1], target);
      const range = pose[5] * Math.cos(pose[4]);
      near(range, 1.42 * Math.cos(0.274));
      if (pose[4] > 0.274) lifts++;
      for (let j = 1; j <= 96; j++) {
        const k = j / 96;
        const y = target + k * pose[5] * Math.sin(pose[4]);
        const ground = terrain.elevation(
          m.x + k * range * Math.sin(yaw),
          m.z + k * range * Math.cos(yaw),
        );
        assert.ok(y > ground * rise + 0.012);
      }
    }
  }
  assert.ok(lifts > 25);
});

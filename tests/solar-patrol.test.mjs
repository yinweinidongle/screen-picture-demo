import test from 'node:test';
import assert from 'node:assert/strict';
import {
  duration,
  detectedAt,
  detections,
  packets,
  panels,
  arrivalAtUv,
  WIDTH,
  LENGTH,
  TILT,
  PANEL_Y,
} from '../src/screens/solar-patrol/mission.js';
import {
  arrival,
  BEAM_SLOPE,
  DESCENT,
  RIM_TRAVEL,
  SPREAD,
  developed,
  DEVELOP_TIME,
} from '../src/screens/solar-patrol/scan.js';
import { temperatureAt } from '../src/screens/solar-patrol/thermal.js';

test('packets reach individual points on each inclined module at the visible ring radius', () => {
  assert.equal(detectedAt(0).length, 0);
  assert.equal(detectedAt(duration).length, 96);
  for (const p of panels) {
    assert.ok(!detectedAt(p.contact - 0.001).includes(p));
    assert.ok(detectedAt(p.contact).includes(p));
    assert.equal(p.peakContact, arrivalAtUv(p, p.u, p.v));
    assert.equal(temperatureAt(p, p.u, p.v), p.peak);
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0.37, 0.61],
      [p.u, p.v],
    ]) {
      const x = p.x + (u - 0.5) * WIDTH,
        z = p.z - (v - 0.5) * LENGTH * Math.cos(TILT),
        y = PANEL_Y + (v - 0.5) * LENGTH * Math.sin(TILT);
      const t = arrivalAtUv(p, u, v);
      assert.ok(Number.isFinite(t) && t >= p.contact - 0.03 && t < duration);
      const packet = packets.find((packet) => arrival(packet, x, y, z) === t);
      assert.ok(packet);
      const fall = (packet.y - y) / DESCENT;
      const drift = (packet.y - y) * RIM_TRAVEL;
      const radius = Math.hypot(x - packet.x - packet.vx * drift, z - packet.z - packet.vz * drift);
      assert.ok(radius <= (packet.y - y) * BEAM_SLOPE);
      assert.ok(Math.abs(radius - (t - packet.time - fall) * SPREAD) < 1e-9);
    }
    const left = arrivalAtUv(p, 0, 0.5),
      right = arrivalAtUv(p, 1, 0.5);
    assert.ok(p.row % 2 ? right < left : left < right);
    const early = Math.min(left, right),
      late = Math.max(left, right);
    assert.equal(developed(early - 0.01 - late), 0);
    assert.ok(developed(DEVELOP_TIME / 2) > 0 && developed(DEVELOP_TIME / 2) < 1);
    assert.equal(developed(late + DEVELOP_TIME - early), 1);
  }
  assert.equal(detections.filter((p) => p.hot).length, 7);
});

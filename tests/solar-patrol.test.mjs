import test from 'node:test';
import assert from 'node:assert/strict';
import {
  duration,
  detectedAt,
  detections,
  flightAt,
  panels,
  touchesPanel,
} from '../src/screens/solar-patrol/mission.js';
import { temperatureAt } from '../src/screens/solar-patrol/thermal.js';

test('each report starts on first cone contact with the inclined module and rewinds deterministically', () => {
  assert.equal(detectedAt(0).length, 0);
  assert.equal(detectedAt(duration).length, 96);
  for (const p of panels) {
    assert.ok(Number.isFinite(p.contact));
    assert.ok(touchesPanel(p, flightAt(p.contact)));
    assert.ok(!touchesPanel(p, flightAt(p.contact - 1 / 24 - 1e-6)));
    assert.ok(!detectedAt(p.contact - 0.001).includes(p));
    assert.ok(detectedAt(p.contact).includes(p));
    assert.equal(temperatureAt(p, p.u, p.v), p.peak);
  }
  assert.equal(detections.filter((p) => p.hot).length, 7);
});

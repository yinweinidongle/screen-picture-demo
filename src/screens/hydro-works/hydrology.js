import { SITE_DATUM, SILL_Y, CREST_Y, BAY_WIDTH, FULL_LIFT } from './site.js';

// A fictional reservoir. The balance uses m³/s, square metres and seconds.
const SURFACE_AREA = 22e6;
const GATE_SILL = SITE_DATUM + SILL_Y;
const OVERFLOW_CREST = SITE_DATUM + CREST_Y;
const HOUR = 3600;
const GRAVITY = 9.81;
const DISCHARGE_COEFFICIENT = 0.62;
const WEIR_COEFFICIENT = 1.7;
const MOTOR_SPEED = 1 / 480; // Fraction of full travel per simulated second.
const MOTOR_ACCEL = MOTOR_SPEED / 8;
function gateFlow(lift, head) {
  if (lift <= 0 || head <= 0) return 0;
  const submerged = Math.min(lift, head);
  const underflow =
    DISCHARGE_COEFFICIENT * BAY_WIDTH * submerged * Math.sqrt(2 * GRAVITY * (head - submerged / 2));
  return Math.min(underflow, WEIR_COEFFICIENT * BAY_WIDTH * head ** 1.5);
}
export const cases = {
  normal: {
    label: '常规来水',
    level: 142.36,
    rise: 0.67,
    inflow: 782,
    rain: 2.4,
    turbine: 162,
    gates: [0.68, 0.32, 0.14],
  },
  flood: {
    label: '汛期来水',
    level: 145.42,
    rise: 2.84,
    inflow: 1760,
    rain: 17.8,
    turbine: 188,
    gates: [0.77, 0.88, 0.75],
  },
  dry: {
    label: '枯水来水',
    level: 139.12,
    rise: -0.44,
    inflow: 295,
    rain: 0.18,
    turbine: 116,
    gates: [0.08, 0.2, 0.08],
  },
};
function rainfall(profile, t) {
  const h = t / HOUR;
  return (
    profile.rain * Math.max(0, 0.66 + 0.51 * Math.sin(h * 0.62 + 1.6) + 0.27 * Math.cos(h * 1.45))
  );
}
function interpolateSamples(samples, t, key) {
  const after = samples.findIndex((sample) => sample.t >= t);
  if (after === 0) return samples[0][key];
  if (after === -1) return samples[samples.length - 1][key];
  const a = samples[after - 1],
    b = samples[after];
  return a[key] + ((b[key] - a[key]) * (t - a.t)) / (b.t - a.t);
}
export function createHydrology(key = 'normal') {
  const profile = cases[key];
  let time = 0,
    level = profile.level;
  const gates = profile.gates.slice();
  const targets = gates.slice();
  const speeds = [0, 0, 0];
  function moveGates(dt) {
    for (let i = 0; i < gates.length; i++) {
      const distance = targets[i] - gates[i];
      if (!distance && !speeds[i]) continue;
      const desired =
        Math.sign(distance) *
        Math.min(MOTOR_SPEED, Math.sqrt(2 * MOTOR_ACCEL * Math.abs(distance)));
      const old = speeds[i];
      const next = old + Math.min(MOTOR_ACCEL * dt, Math.max(-MOTOR_ACCEL * dt, desired - old));
      const step = ((old + next) * dt) / 2;
      if (
        distance !== 0 &&
        Math.sign(step) === Math.sign(distance) &&
        Math.abs(step) >= Math.abs(distance)
      ) {
        gates[i] = targets[i];
        speeds[i] = 0;
      } else {
        const position = gates[i] + step;
        gates[i] = Math.max(0, Math.min(1, position));
        speeds[i] = position === gates[i] ? next : 0;
      }
    }
  }
  const samples = Array.from({ length: 25 }, (_, i) => {
    const t = (i - 24) * HOUR,
      p = i / 24;
    return {
      t,
      level:
        profile.level -
        profile.rise * (1 - p) +
        Math.sin(p * Math.PI) * (0.085 * Math.sin(p * 16) + profile.rise * 0.1 * Math.cos(p * 6)),
      rain: rainfall(profile, t),
    };
  });
  function read() {
    const h = time / HOUR,
      head = Math.max(0, level - GATE_SILL);
    const gateLifts = gates.map((gate) => FULL_LIFT * gate);
    const gateFlows = gateLifts.map((lift) => gateFlow(lift, head));
    const turbine = profile.turbine * Math.min(1, head / 6) * (0.98 + 0.02 * Math.cos(h * 0.8));
    const overflow = 280 * Math.max(0, level - OVERFLOW_CREST) ** 1.5;
    const discharge = gateFlows.reduce((a, b) => a + b, 0) + turbine + overflow;
    const inflow = profile.inflow * (1 + 0.065 * Math.sin(h * 0.4) + 0.023 * Math.sin(h * 1.35));
    // Smooth demonstration rating curve for the tailrace. Its stage rises with
    // discharge from a base y of 0.5 m, within the downstream channel.
    const tail = SITE_DATUM + 0.5 + (1.3 * discharge) / (1150 + discharge);
    return {
      time,
      level,
      inflow,
      discharge,
      tail,
      head,
      gateFlows,
      gateLifts,
      gateTargets: targets.slice(),
      gateSpeeds: speeds.map((speed) => speed * FULL_LIFT),
      gateOpenings: gates.slice(),
      turbine,
      overflow,
      power: (turbine * GRAVITY * Math.max(0, level - tail) * 0.87) / 1000,
      rain: rainfall(profile, time),
      displacement: 1.74 + 0.096 * (level - 140) + 0.08 * Math.sin(h * 0.2),
      seepage: 3.91 + 0.19 * (level - 140) + 0.26 * Math.sin(h * 0.3),
    };
  }
  function advance(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    let remaining = seconds;
    while (remaining > 0) {
      const moving = gates.some((value, i) => value !== targets[i] || speeds[i] !== 0);
      const dt = Math.min(remaining, moving ? 1 : 60, HOUR - (time % HOUR));
      const before = read();
      if (moving) moveGates(dt);
      time += dt;
      const after = read();
      const netFlow = (before.inflow + after.inflow - before.discharge - after.discharge) / 2;
      level += (netFlow * dt) / SURFACE_AREA;
      remaining -= dt;
      if (time - samples.at(-1).t >= HOUR - 0.001) {
        samples.push({ t: time, level, rain: rainfall(profile, time) });
        if (samples.length > 26) samples.shift();
      }
    }
  }
  function series(kind) {
    const key = kind === 'rain' ? 'rain' : 'level',
      s = read(),
      values = samples.concat([{ t: time, level: s.level, rain: s.rain }]);
    return Array.from({ length: 25 }, (_, i) =>
      interpolateSamples(values, time + (i - 24) * HOUR, key),
    );
  }
  return {
    read,
    advance,
    series,
    setGate(index, value) {
      if (!Number.isFinite(value)) return;
      const target = Math.max(0, Math.min(1, value));
      if (index === -1) targets.fill(target);
      else if (Number.isInteger(index) && index >= 0 && index < targets.length)
        targets[index] = target;
    },
  };
}

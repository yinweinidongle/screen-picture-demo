// kPa = kN/m². Freshwater density is 1 tonne/m³, so Q·v is a force in kN.
import {
  BAY_WIDTH,
  SILL_Y,
  FULL_LIFT,
  GATE_PIVOT_Y,
  GATE_RADIUS,
  GATE_TOP_ANGLE,
  gateRotation,
} from './site.js';

export const loadScale = { impact: 120, pressure: 100 };
export const loadColors = ['#203959', '#24679d', '#3fbab5', '#f0cf70', '#ee8050', '#bc344f'];
export const impactSection = [48, 78];

export function impactLoad(jet) {
  // A smooth separable contact footprint. Integral of cos² across [-a,a] is a.
  const a = Math.min(BAY_WIDTH / 2, Math.max(0.5, jet.width / 2));
  const b = Math.max(3, 0.34 * jet.width);
  const force = Math.max(0, jet.flow) * Math.max(0, jet.fallSpeed);
  return { x: jet.x, z: jet.z, a, b, peak: force / (a * b), force };
}
function contact(t) {
  return Math.abs(t) >= 1 ? 0 : Math.cos((t * Math.PI) / 2) ** 2;
}
export function impactPressure(load, x, z) {
  return load.peak * contact((x - load.x) / load.a) * contact((z - load.z) / load.b);
}
export function gateLoad(opening, level) {
  const bottom = SILL_Y + FULL_LIFT * opening;
  const top = GATE_PIVOT_Y + GATE_RADIUS * Math.sin(GATE_TOP_ANGLE + gateRotation(opening));
  const wet = Math.max(0, Math.min(level, top) - bottom);
  const peak = staticPressure(level, bottom);
  const force = (BAY_WIDTH * wet * (peak + staticPressure(level, top))) / 2;
  const topPressure = staticPressure(level, top);
  const pressureHeight = force
    ? bottom + (wet * (peak + 2 * topPressure)) / (3 * (peak + topPressure))
    : bottom;
  return { bottom, top, level, peak, force, pressureHeight };
}
export function staticPressure(level, y) {
  return 9.81 * Math.max(0, level - y);
}
export function sectionSample(mode, load, fraction, offset = 0) {
  if (mode === 'impact') {
    const z = impactSection[0] + (impactSection[1] - impactSection[0]) * fraction;
    return { position: z - impactSection[0], pressure: impactPressure(load, load.x + offset, z) };
  }
  const height = (load.top - load.bottom) * fraction;
  return { position: height, pressure: staticPressure(load.level, load.bottom + height) };
}

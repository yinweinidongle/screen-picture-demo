import { random } from './landscape.js';
import { buildImpactSpray } from './impact-spray-shaders.js';

export function createSpray(x, idx) {
  const uniforms = {
    time: { value: 0 },
    opening: { value: 0 },
    power: { value: 0.4 },
    impactAge: { value: 4 },
    bay: { value: idx },
    centre: { value: x },
    sprayDensity: { value: null },
    densityReady: { value: 0 },
    flowHistory: { value: null },
    historyOffset: { value: 0 },
    fallSpeed: { value: 6.2 },
    jetDepth: { value: 0.55 },
    froude: { value: 5.0 },
    environmentMap: { value: null },
    viewport: { value: 720 },
  };
  const rng = random(84371 + idx * 337);
  const events = Array.from({ length: 32 }, (_, i) => [(i + rng()) / 32, rng(), rng(), rng()]);
  return buildImpactSpray(events, uniforms, rng);
}

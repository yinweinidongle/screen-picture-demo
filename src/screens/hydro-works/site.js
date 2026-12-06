// Elevation (m) = scene height y (m) + SITE_DATUM, throughout this fictional site.
export const SITE_DATUM = 89;
export const SILL_Y = 47.5;
export const CREST_Y = 57.4;
export const BAY_WIDTH = 13.2;
export const FULL_LIFT = 6.65;

export const GATES = [-19.5, -4.5, 10.5];
export const GATE_RADIUS = 13;
export const GATE_PIVOT_Z = 4.71;
export const GATE_PIVOT_Y = 53.35;
export const GATE_TOP_ANGLE = 0.23;
export const GATE_LIP_ANGLE = Math.asin((SILL_Y - GATE_PIVOT_Y) / GATE_RADIUS);
export function gateRotation(opening) {
  const lift = FULL_LIFT * Math.max(0, Math.min(1, opening));
  return Math.asin((SILL_Y + lift - GATE_PIVOT_Y) / GATE_RADIUS) - GATE_LIP_ANGLE;
}

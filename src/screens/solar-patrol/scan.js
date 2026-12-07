/* SPDX-License-Identifier: MIT */
// The expanding rim moves with the aircraft as it descends. At each height
// the return spreads from the projected centre across the receiving plane.
export const SCAN_PERIOD = 0.66;
export const DESCENT = 20;
export const SPREAD = 3.15;
export const BEAM_SLOPE = 0.24;
export const RIM_TRAVEL = 1 / DESCENT + BEAM_SLOPE / SPREAD;
export const DEVELOP_TIME = 0.32;

export function arrival(packet, x, y, z) {
  const depth = packet.y - y;
  const fall = depth / DESCENT;
  const dx = x - packet.x - packet.vx * depth * RIM_TRAVEL;
  const dz = z - packet.z - packet.vz * depth * RIM_TRAVEL;
  const radius2 = dx * dx + dz * dz;
  if (depth <= 0 || radius2 > (depth * BEAM_SLOPE) ** 2) return Infinity;
  return packet.time + fall + Math.sqrt(radius2) / SPREAD;
}

export function developed(age) {
  const v = Math.min(1, Math.max(0, age / DEVELOP_TIME));
  return v * v * (3 - 2 * v);
}

export const pulseGlsl = `
float arrival(vec3 surface, vec4 origin, vec2 velocity) {
  float depth = origin.y - surface.y;
  float fall = depth / ${DESCENT.toFixed(3)};
  vec2 delta = surface.xz - origin.xz - velocity * depth * ${RIM_TRAVEL.toFixed(8)};
  float distance2 = dot(delta,delta);
  float radius = depth * ${BEAM_SLOPE.toFixed(3)};
  if(depth<=0. || distance2>radius*radius) return 10000.;
  return origin.w + fall + sqrt(distance2) / ${SPREAD.toFixed(3)};
}`;

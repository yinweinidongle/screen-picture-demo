/* SPDX-License-Identifier: MIT */
export const ROWS = 6;
export const COLS = 16;
export const WIDTH = 1.22;
export const LENGTH = 2.24;
export const TILT = 0.26;
export const PANEL_Y = 1.06;
export const ROW_GAP = 4.7;
export const BEAM_SLOPE = 0.56;
export const SENSOR_DROP = 0.48;
const SPEED = 1.45;
const startX = -14.2;
const endX = -startX;
const run = endX - startX;
const bend = (Math.PI * ROW_GAP) / 2;
export const duration = (ROWS * run + (ROWS - 1) * bend) / SPEED;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function flightAt(time) {
  const distance = clamp(time, 0, duration) * SPEED;
  const row = Math.min(ROWS - 1, Math.floor(distance / (run + bend)));
  const forward = row % 2 === 0 ? 1 : -1;
  const local = distance - row * (run + bend);
  const angle = clamp((local - run) / (ROW_GAP / 2), 0, Math.PI);
  const x = forward * (startX + Math.min(local, run) + (Math.sin(angle) * ROW_GAP) / 2);
  const z = -row * ROW_GAP - ((1 - Math.cos(angle)) * ROW_GAP) / 2;
  return {
    x,
    z,
    y: 4.45 + 0.12 * Math.sin(time * 0.47),
    row,
    yaw: Math.atan2(forward * Math.cos(angle), -Math.sin(angle)),
    distance,
    speed: time >= duration ? 0 : SPEED,
  };
}

export function panelX(col) {
  return (col - (COLS - 1) / 2) * 1.29 + (Math.floor(col / 4) - 1.5) * 0.34;
}
const hotspots = new Set([3, 25, 45, 55, 71, 84, 93]);
export const panels = Array.from({ length: ROWS * COLS }, (_, index) => {
  const row = Math.floor(index / COLS);
  const col = index % COLS;
  const hot = hotspots.has(index);
  return {
    index,
    row,
    col,
    id: String.fromCharCode(65 + row) + '-' + String(col + 1).padStart(2, '0'),
    x: panelX(col),
    z: -row * ROW_GAP,
    hot,
    peak: hot ? 61 + ((index * 19) % 141) / 10 : 35 + ((index * 13) % 54) / 10,
    u: (1.5 + ((index * 5) % 4)) / 6,
    v: (2.5 + ((index * 7) % 7)) / 12,
    contact: Infinity,
  };
});

// The horizontal slices of the cone widen below the sensor. Intersect each
// tilted rectangle in z, minimizing its squared separation from that cone.
export function touchesPanel(p, pose) {
  const dx = Math.max(0, Math.abs(pose.x - p.x) - WIDTH / 2);
  const dz = pose.z - p.z;
  const height = pose.y - SENSOR_DROP - PANEL_Y;
  const slope = Math.tan(TILT);
  const k = BEAM_SLOPE * BEAM_SLOPE;
  const half = (Math.cos(TILT) * LENGTH) / 2;
  const z = clamp((dz + k * height * slope) / (1 - k * slope * slope), -half, half);
  return dx * dx + (dz - z) ** 2 <= k * (height + z * slope) ** 2;
}
for (let t = 0; t <= duration; t += 1 / 24) {
  const pose = flightAt(t);
  for (const panel of panels) {
    if (panel.contact === Infinity && touchesPanel(panel, pose)) panel.contact = t;
  }
}
export const detections = [...panels].sort((a, b) => a.contact - b.contact);
export function detectedAt(time) {
  let count = 0;
  while (count < detections.length && detections[count].contact <= time) count++;
  return detections.slice(0, count);
}
export function timestamp(seconds) {
  return (
    String(Math.floor(seconds / 60)).padStart(2, '0') +
    ':' +
    String(Math.floor(seconds) % 60).padStart(2, '0')
  );
}

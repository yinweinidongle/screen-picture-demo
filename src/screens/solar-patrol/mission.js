/* SPDX-License-Identifier: MIT */
import { arrival, BEAM_SLOPE, RIM_TRAVEL, SCAN_PERIOD } from './scan.js';

export const ROWS = 6;
export const COLS = 16;
export const WIDTH = 1.22;
export const LENGTH = 2.24;
export const TILT = 0.26;
export const PANEL_Y = 1.06;
export const ROW_GAP = 4.7;
export const SENSOR_DROP = 0.48;
export const FLIGHT_HEIGHT = 8.4;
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
    y: FLIGHT_HEIGHT + 0.12 * Math.sin(time * 0.47),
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

export const packets = Array.from({ length: Math.ceil(duration / SCAN_PERIOD) }, (_, i) => {
  const time = i * SCAN_PERIOD;
  const pose = flightAt(time);
  return {
    x: pose.x,
    y: pose.y - SENSOR_DROP,
    z: pose.z,
    time,
    vx: SPEED * Math.sin(pose.yaw),
    vz: SPEED * Math.cos(pose.yaw),
  };
});

const rise = LENGTH * Math.sin(TILT);
const span = LENGTH * Math.cos(TILT);
export function arrivalAtUv(panel, u, v) {
  const x = panel.x + (u - 0.5) * WIDTH,
    y = PANEL_Y + (v - 0.5) * rise,
    z = panel.z - (v - 0.5) * span;
  let first = Infinity;
  for (let i = panel.firstPacket; i < panel.endPacket; i++)
    first = Math.min(first, arrival(packets[i], x, y, z));
  return first;
}
for (const panel of panels) {
  // Cull using the farthest possible radius and horizontal drift on this module.
  const indices = [];
  packets.forEach((p, i) => {
    const depth = p.y - PANEL_Y + rise / 2,
      reach = depth * (BEAM_SLOPE + SPEED * RIM_TRAVEL);
    if (Math.abs(p.x - panel.x) <= reach + WIDTH / 2 && Math.abs(p.z - panel.z) <= reach + span / 2)
      indices.push(i);
  });
  panel.firstPacket = indices[0] ?? 0;
  panel.endPacket = (indices.at(-1) ?? -1) + 1;
  // Bounds for report timing only. Both renderers solve each surface point independently.
  for (let j = 0; j <= 24; j++)
    for (let i = 0; i <= 16; i++) {
      const hit = arrivalAtUv(panel, i / 16, j / 24);
      panel.contact = Math.min(panel.contact, hit);
    }
  panel.peakContact = arrivalAtUv(panel, panel.u, panel.v);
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

/* SPDX-License-Identifier: MIT */
import { reader } from '../../shared/atlas/packs.js';
export const project = (lon, lat) => [(lon + 74.005) * 844.8, (40.711 - lat) * 1110.64];
export const locate = (x, z) => [x / 844.8 - 74.005, 40.711 - z / 1110.64];
export const freedomTower = 1078710;
export function decode(bytes) {
  const r = reader(bytes, 'NYC1');
  const countLand = r.short(),
    countStreets = r.short(),
    countBuildings = r.short();
  const list = (n, fn) => Array.from({ length: n }, fn);
  const line = () => list(r.short(), () => [r.coordinate(), r.coordinate()]);
  const polygon = () => list(r.short(), line);
  const land = list(countLand, polygon);
  const streets = list(countStreets, () => ({ grade: r.short(), points: line() }));
  const buildings = list(countBuildings, (_, i) => {
    const height = r.short() / 10,
      year = r.short(),
      id = r.id(),
      rings = polygon();
    const corners = rings[0];
    let x = 0,
      z = 0;
    for (const p of corners) {
      x += p[0];
      z += p[1];
    }
    return { height, year, id, rings, x: x / corners.length, z: z / corners.length, index: i };
  });
  r.finish();
  const landmark = buildings.find((b) => b.id === freedomTower);
  return { land, streets, buildings, landmark };
}

/* SPDX-License-Identifier: MIT */
import { reader } from '../../shared/atlas/packs.js';
import { clamp, mix } from '../../shared/voyage/math.js';
export const locate = (x, z) => [x / 76.26 - 121.76, 46.852 - z / 111.168];
export const project = (lon, lat) => [(lon + 121.76) * 76.26, (46.852 - lat) * 111.168];
export function decode(bytes) {
  const r = reader(bytes, 'DEM1');
  const n = r.short(),
    span = r.short() / 1000;
  if (n !== 769 || span !== 24) throw new Error('Invalid terrain grid');
  const grid = new Float32Array(n * n);
  let summit = 0;
  for (let i = 0; i < grid.length; i++) {
    grid[i] = r.short() / 10000;
    if (grid[i] > grid[summit]) summit = i;
  }
  r.finish();
  const cell = span / (n - 1);
  function elevation(x, z) {
    const a = clamp((x + span / 2) / cell, 0, n - 1),
      b = clamp((z + span / 2) / cell, 0, n - 1),
      ix = Math.min(n - 2, Math.floor(a)),
      iz = Math.min(n - 2, Math.floor(b)),
      i = iz * n + ix;
    return mix(
      mix(grid[i], grid[i + 1], a - ix),
      mix(grid[i + n], grid[i + n + 1], a - ix),
      b - iz,
    );
  }
  function inspect(x, z) {
    const h = elevation(x, z),
      gx = (elevation(x + cell, z) - elevation(x - cell, z)) / (2 * cell),
      gz = (elevation(x, z + cell) - elevation(x, z - cell)) / (2 * cell);
    const [lon, lat] = locate(x, z);
    return { x, z, h, lon, lat, slope: (Math.atan(Math.hypot(gx, gz)) * 180) / Math.PI };
  }
  return {
    grid,
    n,
    cell,
    span,
    elevation,
    inspect,
    peak: inspect((summit % n) * cell - span / 2, Math.floor(summit / n) * cell - span / 2),
  };
}

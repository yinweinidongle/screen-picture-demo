// Approximate light-year distances, not a catalogue of astrometry. See docs/screens/dimensions.md.
export const catalog = [
  [
    ['天枢', 'Dubhe', 124, 3.45, 0.82],
    ['天璇', 'Merak', 79, 3.01, -0.77],
    ['天玑', 'Phecda', 84, 0.93, -1.07],
    ['天权', 'Megrez', 81, 0.52, 0.28],
    ['玉衡', 'Alioth', 81, -0.73, 0.74],
    ['开阳', 'Mizar', 78, -1.99, 1.14],
    ['摇光', 'Alkaid', 104, -3.39, 0.56],
  ],
  [
    ['参宿四', 'Betelgeuse', 548, -1.52, 2.54],
    ['参宿五', 'Bellatrix', 250, 1.63, 2.15],
    ['参宿三', 'Mintaka', 1200, 0.55, 0.29],
    ['参宿二', 'Alnilam', 1344, 0, 0],
    ['参宿一', 'Alnitak', 1260, -0.56, -0.32],
    ['参宿六', 'Saiph', 650, -1.32, -2.64],
    ['参宿七', 'Rigel', 863, 1.84, -2.26],
  ],
];
export const links = [
  [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [3, 4],
    [4, 5],
    [5, 6],
  ],
  [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 0],
    [4, 5],
    [5, 6],
    [6, 2],
  ],
];
export function position(k, i, t) {
  const [, , d, x, y] = catalog[k][i],
    r = (d * 12) / (k ? 930 : 94) / Math.hypot(x, y, 12);
  return [x * r + t * 0.15 * Math.cos(i * 4), y * r + t * 0.12 * Math.sin(7 * i), 12 - 12 * r];
}

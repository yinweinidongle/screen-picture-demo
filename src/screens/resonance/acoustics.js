/* SPDX-License-Identifier: MIT */
export const source = [0, 2.42, -9.5],
  rowCount = 14,
  colCount = 16;
export const floorHeight = (r) => 0.098 * r + 0.0134 * r * r;
export const seatAt = (r, c) => {
  const x = (c - 7.5) * 0.846 + Math.sign(c - 7.5) * 0.53;
  return [x, floorHeight(r) + 1.06, -3.46 + r * 1.113 - 0.018 * x * x];
};
export const surfaces = ['木饰面', '绒幕', '石材'];
export const alpha = [0.27, 0.68, 0.092];
export const distance = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
// A rectangular proxy for first-order arrivals; geometry is in metres.
// Intersect the line from the listener to a mirrored source with each face.
export function paths(ear) {
  return [
    [0, -11.2],
    [0, 11.2],
    [1, 13.62],
    [2, -13.6],
    [2, 14.06],
  ].map(([axis, wall]) => {
    const mirror = source.slice();
    mirror[axis] = 2 * wall - source[axis];
    const f = (wall - ear[axis]) / (mirror[axis] - ear[axis]);
    const point = ear.map((x, i) => x + f * (mirror[i] - x));
    const dist = distance(ear, mirror);
    return { point, dist, delay: dist / 343, pan: Math.tanh((point[0] - ear[0]) / 9) };
  });
}
export function sample(s) {
  const ear = seatAt(s.row, s.column),
    rays = paths(ear),
    length = distance(ear, source),
    delay = length / 343;
  const absorption = alpha[s.finish];
  const tail = Math.min(
    3.9,
    (0.161 * (22.4 * 13.62 * 27.66)) / ((2 * 22.4 + 2 * 27.66) * 13.62 * absorption + 412),
  );
  return {
    ear,
    rays,
    length,
    delay,
    tail,
    absorption,
    first: Math.min(...rays.map((r) => r.delay)) - delay,
  };
}

// Each panel has unit side lengths and alternating 60° / 120° included angles.
export function dimensions(angle, shape) {
  const [cols, rows] = [
    [10, 8],
    [14, 5],
    [8, 5],
  ][shape];
  const t = (angle * Math.PI) / 180,
    a = Math.cos(t),
    b = 0.5 / a,
    h = Math.sin(t),
    d = Math.sqrt(1 - b * b);
  return { a, b, h, d, width: cols * a + b, length: d * rows, ratio: (a * d) / Math.sqrt(0.75) };
}
export const corner = (m, i, j) => [
  i * m.a + (j % 2) * m.b - m.width / 2,
  ((i % 2) - 0.5) * m.h,
  j * m.d - m.length / 2,
];

export const n = 128,
  flaws = [
    [97, 65, 67, 5],
    [39, 89, 64, 4],
    [60, 97, 75, 3],
  ],
  planes = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
export const indexAt = (x, y, z) => x + n * (y + n * z);
export function volume() {
  const a = new Uint8Array(n ** 3);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x - 64,
        v = y - 64,
        r = Math.hypot(u, v),
        theta = Math.atan2(v, u),
        bolt = Math.hypot(r - 47, (47 * Math.sin(4 * theta)) / 4);
      for (let z = 0; z < n; z++) {
        const h = Math.abs(z - 64);
        if (r < 16 || r > 57 || bolt < 5) continue;
        if (
          h > 10 &&
          !(r < 27 && h < 40) &&
          !(r < 38 && h < 20) &&
          !(r < 54 && h < 24 && Math.cos(theta * 8) > 0.94)
        )
          continue;
        let val =
          159 + Math.floor(39 * Math.abs(Math.sin(x * 236 + y * 832 + z * 72 + x * y * z * 0.037)));
        for (const [i, j, k, d] of flaws)
          if ((x - i) ** 2 + (y - j) ** 2 + (z - k) ** 2 <= d * d) val = 255;
        a[indexAt(x, y, z)] = val;
      }
    }
  return a;
}

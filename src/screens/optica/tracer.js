/* SPDX-License-Identifier: MIT */
export const stops = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
// centre, centre-thickness, clear radius, entrance curvature radius,
// exit curvature radius and illustrative glass index.
export const groups = [
  [-3.62, 0.75, 2.05, 5.85, -11.6, 1.516],
  [-2.39, 0.36, 1.83, -9.4, 7, 1.619],
  [-1.38, 0.67, 1.68, 5.32, -6.6, 1.592],
  [1.07, 0.34, 1.68, -7, 6.64, 1.68],
  [2.14, 0.54, 1.52, 6.47, -12, 1.54],
  [3.14, 0.38, 1.39, 9.3, -18, 1.585],
];
export const sag = (r, y) => r - Math.sign(r) * Math.sqrt(r * r - y * y);
export function traceRay(start, aperture, tilt = 0) {
  let x = -8,
    y = start,
    d = tilt;
  const pts = [[x, y, 0]];
  const projected = (to) => y + Math.tan(d) * (to - x);
  for (let i = 0; i < groups.length; i++) {
    if (i === 3) {
      y = projected(0);
      x = 0;
      pts.push([0, y, 0]);
      if (Math.abs(y) > aperture) return { pts, blocked: true };
    }
    const [center, width, limit, a, b, ior] = groups[i];
    for (const j of [0, 1]) {
      const r = j ? b : a,
        t = center + (j ? 0.5 : -0.5) * width;
      let h = projected(t);
      for (let k = 0; k < 5; k++) h = projected(t + sag(r, h));
      if (!Number.isFinite(h) || Math.abs(h) > limit) {
        pts.push([t, Math.sign(y) * limit, 0]);
        return { pts, blocked: true };
      }
      x = t + sag(r, h);
      y = h;
      pts.push([x, y, 0]);
      const phi = -Math.asin(h / r);
      const refracted = Math.sin(d - phi) * (j ? ior : 1 / ior);
      if (Math.abs(refracted) > 1) return { pts, blocked: true };
      d = phi + Math.asin(refracted);
    }
  }
  pts.push([7.85, projected(7.85), 0]);
  return { pts, blocked: false, intercept: Math.abs(d) < 1e-8 ? null : x - y / Math.tan(d) };
}
export function sample(s) {
  const stop = stops[s.fstop],
    aperture = (1.346 * 1.4) / stop;
  const rays = Array.from({ length: 25 }, (_, i) =>
    traceRay((i - 12) * 0.125, aperture, s.tilt * 0.01745329),
  );
  const f = s.focus / 10;
  const ratio = (0.05 * 0.05) / (stop * Math.max(0.1, f - 0.05));
  const blur = (z) => (ratio * Math.abs(f - z)) / z;
  return {
    stop,
    aperture,
    rays,
    f,
    hole: 50 / stop,
    passing: rays.filter((a) => !a.blocked).length,
    blur,
  };
}

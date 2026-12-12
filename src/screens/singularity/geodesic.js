/* SPDX-License-Identifier: MIT */
// In units where the Schwarzschild radius is 1. The demonstration integrates
// u = 1 / r as a function of polar angle in a plane. No redshift transport.
export function orbit(b, curvature = 1, distance = 24, step = 0.014) {
  let u = 1 / distance,
    d = Math.sqrt(1 / (b * b) - u * u + curvature * u ** 3);
  let min = distance,
    a = 0;
  const points = [[distance, 0]];
  for (let i = 0; i < 1200; i++) {
    d += 0.5 * step * u * (1.5 * curvature * u - 1);
    u += step * d;
    d += 0.5 * step * u * (1.5 * curvature * u - 1);
    a += step;
    if (u <= 0) break;
    const r = 1 / u;
    min = Math.min(r, min);
    points.push([r * Math.cos(a), r * Math.sin(a)]);
    if (r <= curvature || r > distance) break;
  }
  return { points, min, angle: a, captured: min <= curvature };
}
const paths = new Map();
export function sample(s) {
  const mu = s.lens ? 1 : 0;
  const key = s.impact + '-' + mu;
  if (!paths.has(key)) paths.set(key, orbit(s.impact, mu));
  const path = paths.get(key);
  return { mu, path, phase: s.t * 0.34, heat: s.flux / 100 };
}

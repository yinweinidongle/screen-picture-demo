/* SPDX-License-Identifier: MIT */
export const tau = 2 * Math.PI;
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const mix = (a, b, f) => a + (b - a) * f;
export const mod = (v, n = 1) => ((v % n) + n) % n;
export const deg = (v) => (v * Math.PI) / 180;
export function smooth(a, b, x) {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
}
export function ease(k) {
  k = clamp(k);
  return k * k * k * (10 + k * (6 * k - 15));
}
export function seed(initial) {
  let s = initial >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export const clock = (s) =>
  [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, Math.floor(s) % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
export const pad = (n, d = 2) => String(n).padStart(d, '0');
export const angle = (from, to) => from + mod(to - from + Math.PI, tau) - Math.PI;
// Accelerate to cruise, then brake to rest. Integral of a trapezoidal speed profile.
export function ramp(a, b, x, acc = 0.22) {
  const k = clamp((x - a) / (b - a)),
    f = clamp(acc, 0.0001, 0.5),
    d = 1 - f;
  return k < f
    ? (k * k) / (2 * f * d)
    : k > 1 - f
      ? 1 - ((1 - k) * (1 - k)) / (2 * f * d)
      : (k - f / 2) / d;
}
export function keys(t, frames, fn = ramp) {
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i],
      [t0, v0] = frames[i - 1];
    if (t <= t1) return mix(v0, v1, fn(t0, t1, t));
  }
  return frames.at(-1)[1];
}
export function pose(eye, at, fov = 40) {
  const [dx, dy, dz] = eye.map((v, i) => v - at[i]);
  return [
    ...at,
    Math.atan2(dx, dz),
    Math.atan2(dy, Math.hypot(dx, dz)),
    Math.hypot(dx, dy, dz),
    fov,
  ];
}
export function blendPose(a, b, f) {
  return a.map((x, i) => mix(x, i === 3 ? angle(x, b[i]) : b[i], f));
}

/* SPDX-License-Identifier: MIT */
import { tau, clamp, mix, smooth } from '../../shared/voyage/math.js';
export const hotCapacity = 1450;
export const aperture = 34;
export const field = [];
for (let row = 0; row < 44; row++) {
  const r = 18 + row * 2.84 + (row > 12 ? 3 : 0) + (row > 31 ? 3 : 0);
  const n = Math.floor((r * tau) / (row < 11 ? 1.97 : 2.34));
  for (let j = 0; j < n; j++) {
    const a = (tau * (j + (row % 2) * 0.5)) / n;
    if (Math.abs(Math.sin(6 * a)) < 5.6 / r || Math.abs(Math.cos(a) * r) < 1.58) continue;
    field.push([Math.sin(a) * r, 1.14, Math.cos(a) * r]);
  }
}
export function direct(hour) {
  const altitude = Math.max(0, Math.sin(((hour - 6) * Math.PI) / 12));
  return altitude === 0 ? 0 : Math.round(918 * altitude ** 0.66);
}
export function position(h) {
  const angle = ((h - 6) / 12) * Math.PI;
  const alt = Math.sin(angle) * 0.99;
  return [Math.cos(angle) * Math.cos(alt), Math.sin(alt), Math.sin(angle) * Math.cos(alt)];
}
// The dispatcher integrates a normalized example, in five-minute bins.
// Heat delivered plus changes in storage never exceed the available heat.
export function dispatch(t) {
  const solar = direct(t) * 0.436;
  const target = t < 7 ? 0 : t < 11 ? 150 : t < 17 ? 209 : t < 22 ? 238 : 150;
  return { solar, target };
}
const timeline = (() => {
  const rows = [];
  let hot = 0;
  for (let k = 0; k <= 204; k++) {
    const t = 6 + k / 12,
      { solar, target } = dispatch(t);
    const supplied = Math.min(target, solar + 12 * hot);
    const delta = clamp(solar - supplied, -12 * hot, (hotCapacity - hot) * 12);
    rows.push({ hot, solar, supplied, delta });
    hot = clamp(hot + delta / 12, 0, hotCapacity);
  }
  return rows;
})();
export function sample(s) {
  // Index in minutes so exact five-minute boundaries stay in their own bin.
  const minutes = clamp(s.hour, 360, 1380),
    h = minutes / 60,
    slot = (minutes - 360) / 5;
  const a = timeline[Math.floor(slot)],
    b = timeline[Math.min(204, Math.floor(slot) + 1)];
  const hot = mix(a.hot, b.hot, slot % 1),
    ratio = hot / hotCapacity;
  const sun = position(h),
    day = smooth(-0.13, 0.25, sun[1]);
  return {
    h,
    sun,
    day,
    ratio,
    hot,
    flux: direct(h),
    heat: a.solar,
    charge: a.delta,
    out: a.supplied * 0.391,
    active: a.supplied > 0,
    tracking: h > 6 && h < 18,
  };
}

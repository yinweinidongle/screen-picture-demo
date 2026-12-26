/* SPDX-License-Identifier: MIT */
import { smooth, seed, tau } from '../../shared/voyage/math.js';

export const golden = Math.PI * (3 - Math.sqrt(5));
export const rays = 144,
  florets = 233;
export function flower(s) {
  const bloom = s.bloom / 100,
    cut = s.dissection / 100;
  const phase = bloom < 0.21 ? '含苞' : bloom < 0.56 ? '初绽' : bloom < 0.88 ? '半开' : '盛放';
  return { bloom, cut, phase, angle: (golden * 360) / tau };
}
export function blueprint() {
  const random = seed(228);
  return Array.from({ length: rays }, (_, i) => {
    const q = i / (rays - 1);
    return {
      id: i,
      k: q,
      a: golden * i + 0.093 * (random() - 0.5),
      len: (0.51 + 2.281 * q ** 0.806) * (0.92 + 0.14 * random()),
      breadth: (0.109 + 0.331 * q ** 0.773) * (0.97 + 0.198 * random()),
      roll: 0.87 + random() * 0.43,
      torsion: 0.58 * (random() - 0.5),
      pigment: random(),
      curl: 0.13 * random() - 0.065,
    };
  });
}
export function disposition(f, q, bloom, cut) {
  const e = smooth(0.36 * (1 - q), 1 - 0.23 * q, bloom);
  const angle = 1.551 - 0.1 * q - e * (0.672 + 1.126 * q) + f.curl;
  const ease = 1 - e;
  return {
    y: 0.182 - 0.539 * q ** 1.25 + cut * (1.11 - 2.44 * q),
    base: 0.252 + 0.482 * q + cut * (0.126 + 0.95 * q),
    incline: angle,
    length: f.len * (0.807 + 0.193 * e),
    width: f.breadth * (1 - 0.28 * ease),
    channel: 0.38 * f.roll + 0.51 * ease + 0.257 * (1 - q),
    bend: 0.194 + 0.51 * q + 0.056 * f.roll,
    wrap: ease * 0.47,
  };
}

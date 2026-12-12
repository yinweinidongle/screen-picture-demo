/* SPDX-License-Identifier: MIT */

import { mount, metal, lit } from '../../shared/voyage/fabric.js';
import { linkLength as L } from './process.js';
import { tau } from '../../shared/voyage/math.js';
const snow = 0xf3efda,
  graphite = 0x354459,
  seal = 0x172027;
export function robot(ctx) {
  const root = mount(ctx.scene),
    base = ctx.fabric.batch(root);
  const chrome = metal(0xcbdae4, 0.87, 0.21);
  const amber = lit(0xffb03e, 2.1);
  base.round(0, 0.32, 0, 1.86, 0.64, 1.82, 0.17, snow);
  base.disc(0, 0.71, 0, 0.82, 0.32, graphite, 48);
  base.disc(0, 0.89, 0, 0.773, 0.12, 0x111c22, 48);
  base.disc(0, 1.01, 0, 0.742, 0.13, chrome, 48);
  base.disc(0, 1.36, 0, 0.339, 0.76, seal, 28);
  for (let i = 0; i < 9; i++)
    base.disc(0, 1.08 + i * 0.053, 0, 0.572 - 0.011 * i, 0.027, graphite, 30);
  base.flush();
  const rise = mount(root);
  const b = ctx.fabric.batch(rise);
  b.disc(0, 1.06, 0, 0.41, 1.39, chrome, 48);
  b.disc(0, 1.39, 0, 0.627, 0.25, 0xe8dfd2, 48);
  b.disc(0, 1.49, 0, 0.58, 0.14, amber, 48);
  b.disc(0, 1.61, 0, 0.546, 0.168, graphite, 48);
  b.flush();
  const links = [];
  for (let j = 0; j < 2; j++) {
    const link = mount(rise);
    links.push(link);
    const q = ctx.fabric.batch(link);
    const scale = j === 0 ? 1 : 0.83;
    const y = j === 0 ? 1.705 : 1.97;
    q.round(L * 0.5, y, 0, L + 0.24, 0.239, 0.803 * scale, 0.096, snow);
    q.round(L * 0.5, y - 0.107, 0, L + 0.11, 0.067, 0.69 * scale, 0.032, graphite);
    q.round(L * 0.5, y + 0.122, 0, L - 0.53, 0.036, 0.36 * scale, 0.016, 0xa5b3b7);
    q.box(L * 0.5, y + 0.144, 0, L - 0.69, 0.015, 0.224, 0x647483);
    for (let i = 0; i < 10; i++) q.box(0.51 + i * 0.106, y + 0.162, 0, 0.019, 0.022, 0.22, seal);
    for (const x of [0, L]) {
      q.disc(x, y, 0, 0.43 * scale, 0.25, snow, 40);
      q.disc(x, y + 0.109, 0, 0.382 * scale, 0.126, graphite, 40);
      q.disc(x, y + 0.17, 0, 0.33 * scale, 0.041, chrome, 40);
      q.disc(x, y + 0.19, 0, 0.185 * scale, 0.051, seal, 30);
      for (let i = 0; i < 8; i++)
        q.disc(
          x + Math.cos((i * tau) / 8) * 0.26 * scale,
          y + 0.202,
          Math.sin((i * tau) / 8) * 0.26 * scale,
          0.028,
          0.023,
          0x383d43,
          8,
        );
    }
    q.flush();
  }
  const hand = mount(rise),
    grip = ctx.fabric.batch(hand);
  grip.disc(0, 2.189, 0, 0.264, 0.068, 0x143441, 32);
  grip.box(0.33, 2.193, 0, 0.47, 0.078, 0.32, graphite);
  for (const d of [-1, 1]) {
    grip.beam([0.52, 2.19, 0], [1, 2.196, d * 0.59], 0.09, chrome, 0.073);
    grip.box(1.71, 2.198, d * 0.59, 1.48, 0.08, 0.15, chrome);
    for (const x of [1.16, 2.38]) grip.disc(x, 2.239, d * 0.59, 0.088, 0.044, graphite, 16);
  }
  grip.flush();
  return {
    root,
    update(m) {
      rise.position.y = m.lift - 2.31;
      links[0].rotation.y = -m.shoulder;
      links[1].rotation.y = -m.wrist;
      links[1].position.set(L * Math.cos(m.shoulder), 0, L * Math.sin(m.shoulder));
      hand.position.copy(links[1].position);
      hand.position.x += L * Math.cos(m.wrist);
      hand.position.z += L * Math.sin(m.wrist);
      hand.rotation.y = -m.yaw;
    },
  };
}

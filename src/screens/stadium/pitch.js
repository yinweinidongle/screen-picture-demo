/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { metal, mesh, lit, canvasMap } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
import { teams } from './teams.js';
function surface() {
  const texture = canvasMap(2048, 1344, (c, w, h) => {
    const rand = seed(333);
    for (let x = 0; x < w; x += 103) {
      c.fillStyle = x % 2 ? '#489243' : '#3c8339';
      c.fillRect(x, 0, 103, h);
    }
    for (let n = 0; n < 196000; n++) {
      c.fillStyle = rand() < 0.5 ? '#f6ffcd1e' : '#042c141e';
      c.fillRect(rand() * w, rand() * h, 1 + rand(), 1 + rand() * 4);
    }
    c.translate(w * 0.5, h * 0.5);
    c.scale(w / 116, h / 76);
    c.lineWidth = 0.172;
    c.strokeStyle = '#f7fff1';
    c.fillStyle = '#fff';
    c.strokeRect(-52.5, -34, 105, 68);
    c.beginPath();
    c.moveTo(0, -34);
    c.lineTo(0, 34);
    c.stroke();
    const arc = (x, y, r, a = 0, b = tau, fill = false) => {
      c.beginPath();
      c.arc(x, y, r, a, b);
      c.stroke();
      if (fill) c.fill();
    };
    arc(0, 0, 9.15);
    arc(0, 0, 0.24, 0, tau, true);
    for (let i = 0; i < 2; i++) {
      c.scale(-1, 1);
      c.strokeRect(36, -20.16, 16.5, 40.32);
      c.strokeRect(47, -9.16, 5.5, 18.32);
      arc(41.5, 0, 0.23, 0, tau, true);
      arc(41.5, 0, 9.15, 2.217, 4.066);
      arc(52.5, 34, 1, Math.PI, Math.PI * 1.5);
      arc(52.5, -34, 1, Math.PI / 2, Math.PI);
    }
  });
  return texture;
}
export function pitch(ctx) {
  const { scene, fabric } = ctx;
  const grass = surface(),
    flood = metal(0xffffff, 0.015, 0.95, {
      map: grass,
      emissiveMap: grass,
      emissive: 0xffffff,
      emissiveIntensity: 0.87,
    });
  const b = fabric.batch(scene, false);
  b.box(0, 0.006, 0, 135, 0.062, 96, 0x254347);
  b.box(0, 0.036, 0, 118, 0.036, 80, 0x235232);
  const field = mesh(scene, new T.PlaneGeometry(116, 76), flood, 0, 0.119, 0, false);
  field.rotation.x = -Math.PI / 2;
  const white = lit(0xf9fdfb, 1.13),
    ad = lit(0x46b2ec, 1.29);
  const net = lit(0xa7cad9, 0.73);
  for (const k of [-1, 1]) {
    b.pipe([52.5 * k, 2.54, -3.66], [52.5 * k, 2.54, 3.66], 0.077, white);
    for (const q of [-1, 1]) {
      b.disc(52.5 * k, 1.32, 3.66 * q, 0.075, 2.44, white, 10);
      b.disc(54.6 * k, 1.29, 3.66 * q, 0.045, 2.42, net, 8);
      b.pipe([52.5 * k, 2.54, 3.66 * q], [54.6 * k, 2.5, 3.66 * q], 0.04, white);
      b.disc(52.5 * k, 0.89, 34 * q, 0.027, 1.59, white, 6);
      b.box(52.72 * k, 1.53, 34 * q, 0.436, 0.294, 0.044, 0xf4b183);
    }
    for (let j = 0; j < 24; j++) {
      const z = -3.66 + (7.32 * j) / 23;
      b.box(54.55 * k, 1.3, z, 0.02, 2.4, 0.016, net);
      b.box(53.55 * k, 2.5, z, 2.11, 0.018, 0.016, net);
    }
    for (let i = 0; i < 9; i++) b.box(54.55 * k, 0.15 + i * 0.293, 0, 0.017, 0.017, 7.32, net);
    for (let i = 0; i < 20; i++) {
      const x = (i - 9.5) * 5.38;
      b.box(x, 0.55, k * 38.19, 5.32, 1, 0.19, i % 4 ? ad : white);
    }
    for (let i = 0; i < 12; i++) {
      const z = (i - 5.5) * 5;
      b.box(57.95 * k, 0.52, z, 0.19, 0.92, 4.97, i % 3 ? ad : white);
    }
    for (let i = 0; i < 2; i++) {
      const x = k * (6.6 + i * 5.55);
      b.box(x, 0.41, 41.06, 5.39, 0.76, 1.44, 0x1c2647);
      b.box(x, 2.37, 41.06, 5.48, 0.13, 2.38, 0xbdccee);
      for (const d of [-1, 1]) b.box(x + 2.64 * d, 1.15, 41.17, 0.09, 2.32, 1.69, 0x467b9a);
    }
  }
  b.flush();

  const animate = teams(ctx);
  return {
    field,
    update(s, m) {
      flood.emissiveIntensity = 0.035 + m.brightness * 0.916;
      ad.color.set(s.light === 1 ? 0xfe4187 : 0x5acaff).multiplyScalar(0.13 + m.brightness);
      animate(s);
    },
  };
}

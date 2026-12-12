/* SPDX-License-Identifier: MIT */
import { seed, tau, clamp } from '../../shared/voyage/math.js';
export function finder(g, width, height, m) {
  const scale = width / 320;
  g.scale(scale, scale);
  const h = height / scale,
    w = 320,
    rnd = seed(44);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#021126');
  sky.addColorStop(0.41, '#385d7b');
  sky.addColorStop(1, '#e57953');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const blur = (z) => clamp(m.blur(z) * 29360, 0, 28);
  function circle(x, y, r, c) {
    g.beginPath();
    g.fillStyle = c;
    for (let i = 0; i < 9; i++)
      g.lineTo(x + Math.cos((i * tau) / 9) * r, y + Math.sin((i * tau) / 9) * r);
    g.closePath();
    g.fill();
  }
  for (let i = 0; i < 28; i++) {
    const x = i * 13,
      y = h * (0.24 + 0.41 * rnd());
    g.fillStyle = 'rgb(13 29 54 / .91)';
    const soft = blur(9) * 0.63;
    g.save();
    if (soft > 0.1) g.filter = 'blur(' + soft * scale + 'px)';
    g.fillRect(x, y, 22, h - y + 10);
    g.restore();
  }
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 128; i++) {
    const x = w * rnd(),
      y = h * (0.37 + 0.63 * rnd()),
      z = 6 + rnd() * 6;
    const r = 1 + rnd() * 1.78 + blur(z) * 0.59;
    const c = ['#ff8424', '#9fdeff', '#ffa879', '#fff198', '#67b5fe'][Math.floor(rnd() * 5)];
    g.globalAlpha = 0.15 + 1.3 / r;
    circle(x, y, r, c);
    g.lineWidth = 0.73;
    g.strokeStyle = c;
    g.stroke();
    g.globalAlpha = 0.117;
    circle(x, y, r * 1.5, c);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  const flower = (x, y, size, z, color) => {
    g.save();
    const n = blur(z) * 0.43;
    if (n > 0.1) g.filter = 'blur(' + n * scale + 'px)';
    g.translate(x, y);
    g.scale(size, size);
    g.rotate(-0.23);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(13, 73, -18, 98, -10, 167);
    g.strokeStyle = '#40543b';
    g.lineWidth = 5;
    g.stroke();
    for (let i = 0; i < 14; i++) {
      g.rotate(tau / 14);
      g.beginPath();
      g.moveTo(0, 1);
      g.bezierCurveTo(-7, -14, -22, -37, 0, -55 - rnd() * 8);
      g.bezierCurveTo(16, -51, 8, -21, 0, 1);
      g.fillStyle = i % 2 ? color : '#ffdabc';
      g.fill();
    }
    circle(0, 0, 15, '#593518');
    for (let i = 0; i < 95; i++) circle((rnd() - 0.5) * 23, (rnd() - 0.5) * 22, 1.03, '#ffb73e');
    g.restore();
  };
  flower(64, h * 0.4, 0.5, 4.6, '#ea6a3a');
  flower(145, h * 0.73, 0.47, 2.7, '#f48a4f');
  flower(221, h * 0.44, 0.96, 1.5, '#fff4de');
  g.strokeStyle = '#e9ffff95';
  g.lineWidth = 1;
  g.strokeRect(199, h * 0.44 - 22, 44, 44);
}

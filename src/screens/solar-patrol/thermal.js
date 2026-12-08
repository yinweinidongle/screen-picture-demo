/* SPDX-License-Identifier: MIT */
import { arrivalAtUv } from './mission.js';
import { developed, DEVELOP_TIME } from './scan.js';

// Temperature is evaluated in module UV coordinates in both sensor views.
// The same peak and cell position drive the 3D material and the thermal imager.
export function temperatureAt(p, u, v) {
  const dx = u - p.u,
    dy = v - p.v;
  const base = 28.5 + 3.4 * u + 1.7 * v + 0.9 * Math.sin(18 * u + 8 * v);
  const focus = Math.exp(-(dx * dx * 19 + dy * dy * 63));
  return base + (p.peak - base) * focus;
}
const stops = [
  [23, 14, 47],
  [55, 35, 106],
  [131, 46, 117],
  [205, 65, 82],
  [250, 126, 52],
  [255, 199, 84],
  [255, 246, 186],
];
export function heatColor(temp) {
  const t = Math.max(0, Math.min(0.99999, (temp - 22) / 54)) * (stops.length - 1);
  const i = Math.floor(t),
    f = t - i;
  return stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * f));
}

export const thermalGlsl = `
float panelTemp(vec2 uv, vec3 data) {
  vec2 delta=uv-data.yz;
  float base=28.5+3.4*uv.x+1.7*uv.y+0.9*sin(18.*uv.x+8.*uv.y);
  return mix(base,data.x,exp(-dot(delta*delta,vec2(19.,63.))));
}
vec3 iron(float temp) {
  float t=clamp((temp-22.)/54.,0.,1.)*6.;
  vec3 a=vec3(23.,14.,47.),b=vec3(55.,35.,106.),c=vec3(131.,46.,117.),
       d=vec3(205.,65.,82.),e=vec3(250.,126.,52.),f=vec3(255.,199.,84.),g=vec3(255.,246.,186.);
  return (mix(a,b,clamp(t,0.,1.))+(c-b)*clamp(t-1.,0.,1.)+(d-c)*clamp(t-2.,0.,1.)
    +(e-d)*clamp(t-3.,0.,1.)+(f-e)*clamp(t-4.,0.,1.)+(g-f)*clamp(t-5.,0.,1.))/255.;
}`;

export function createThermogram(canvas) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height,
    n = w * h;
  const base = new Uint8ClampedArray(n * 3),
    first = new Float32Array(n),
    temperatures = new Float32Array(n);
  const image = ctx.createImageData(w, h);
  let current,
    finished = false,
    lastPeak = null,
    lastArrival = 0;
  return (p, time) => {
    if (!p) {
      if (current !== null) {
        ctx.fillStyle = '#14151d';
        ctx.fillRect(0, 0, w, h);
      }
      current = null;
      return null;
    }
    if (current !== p) {
      current = p;
      finished = false;
      lastArrival = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            u = (y + 0.5) / h,
            v = (x + 0.5) / w;
          first[i] = arrivalAtUv(p, u, v);
          lastArrival = Math.max(lastArrival, first[i]);
          temperatures[i] = temperatureAt(p, u, v);
          const color = heatColor(temperatures[i]);
          const grid = (u * 6) % 1 < 0.035 || (v * 12) % 1 < 0.028 ? 0.65 : 1;
          const grain = 0.975 + 0.045 * Math.sin(x * 41.3 + y * 13.7);
          for (let k = 0; k < 3; k++) base[i * 3 + k] = color[k] * grid * grain;
        }
    } else if (finished && time >= lastArrival + DEVELOP_TIME) return lastPeak;
    let peak = -Infinity;
    for (let i = 0; i < n; i++) {
      const opacity = developed(time - first[i]);
      if (opacity > 0) peak = Math.max(peak, temperatures[i]);
      for (let k = 0; k < 3; k++) {
        const dark = 15 + 3 * k;
        image.data[i * 4 + k] = dark + (base[i * 3 + k] - dark) * opacity;
      }
      image.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    if (time >= p.peakContact) {
      peak = p.peak;
      const x = p.v * w,
        y = p.u * h;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,255,230,.94)';
      ctx.lineWidth = 1;
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      for (const [a, b, c, d] of [
        [-11, 0, -6, 0],
        [6, 0, 11, 0],
        [0, -11, 0, -6],
        [0, 6, 0, 11],
      ]) {
        ctx.moveTo(x + a, y + b);
        ctx.lineTo(x + c, y + d);
      }
      ctx.stroke();
    }
    finished = time >= lastArrival + DEVELOP_TIME;
    lastPeak = Number.isFinite(peak) ? peak : null;
    return lastPeak;
  };
}

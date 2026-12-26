/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mapControls, clamp } from '../../shared/atlas/control.js';
import { terrain, rise, clearRidges } from './relief.js';
import { surfaceShader } from './alpine.js';
import { ribbon } from './patrol.js';
import { aircraft } from './aircraft.js';
import { atmosphere } from './sky.js';

export function create(ctx, dem, plan) {
  Object.assign(ctx.settings, {
    bloom: 0.123,
    threshold: 1.21,
    exposure: 0.796,
    vignette: 0.81,
    grain: 0.72,
    ao: 0.41,
  });
  const uniforms = {};
  for (const name of ['clock', 'cursor', 'contours', 'snowline', 'route', 'air', 'mode', 'picked'])
    uniforms[name] = { value: 0 };
  uniforms.scan = { value: new T.Vector2() };
  uniforms.pick = { value: new T.Vector2() };
  const probe = terrain(ctx, dem, uniforms, surfaceShader);
  const clouds = atmosphere(ctx, uniforms);
  const route = ribbon(ctx, plan, uniforms),
    helicopter = aircraft(ctx, uniforms);
  const map = mapControls(ctx, [-9, 9, -9, 9], (ray) => {
    const hit = ray && probe(ray);
    return hit ? `${Math.round(hit.h * 1000)} m　·　坡度 ${hit.slope.toFixed(1)}°` : '';
  });
  const pin = (id, pt, name, cmd, sub = '', tone = '') => ({
    id,
    name,
    cmd,
    sub,
    tone,
    at: [pt.x, pt.h * rise + 0.11, pt.z],
  });
  return {
    reset: map.reset,
    dispose: map.dispose,
    drag: map.drag,
    clip: () => [0.007, 123],
    transition: 2.17,
    limits: () => [0.035, 1.554],
    fit: (s, m, ratio) => (ratio < 0.86 ? 1.261 : ratio < 1.2 ? 1.09 : 1),
    camera(s, m) {
      const drift = 0.106 * Math.sin(s.t * 0.118);
      let shot;
      switch (s.view) {
        case 1:
          shot = [-0.163, 4.831, -0.265, -1.357 + drift, 0.626, 4.032, 39.08];
          break;
        case 2:
          shot = [0.971, 3.32, 3.66, -0.692 + drift, 0.319, 6.684, 37.3];
          break;
        case 3:
          shot = [m.x, m.flight * rise, m.z, m.track + 2.083 + drift, 0.274, 1.42, 36];
          break;
        case 4:
          shot = [0.045, 2.89, 1.83, 0.026, 1.531, 21.46, 43];
          break;
        default:
          shot = [0, 3.78, 1.296, 0.547 + drift, 0.308, 10.89, 37.4];
      }
      if (s.anchor) {
        const { x, z, h } = s.anchor;
        shot = [x, h * rise + 0.112, z, Math.atan2(x, z) + drift, 0.521, 3.55, 41];
      }
      return map.apply(shot);
    },
    constrain(p, s) {
      p[0] = clamp(p[0], -10.85, 10.85);
      p[2] = clamp(p[2], -10.85, 10.85);
      p[5] = clamp(p[5], 0.51, 30);
      clearRidges(dem, p, s.view === 3 || !!s.anchor);
    },
    pick(ray, s) {
      const hit = probe(ray);
      s.spot = hit;
      return hit ? 'measure' : 'unpick';
    },
    frame(s, m, dt, pose) {
      const u = uniforms;
      u.clock.value = s.t;
      u.cursor.value = s.progress;
      u.scan.value.set(m.x, m.z);
      u.pick.value.set(m.point.x, m.point.z);
      u.picked.value = +!!s.spot;
      u.contours.value = +s.contours;
      u.snowline.value = s.snow / 1000;
      u.route.value = +s.route;
      u.air.value = +s.clouds;
      u.mode.value = s.mode;
      clouds(s);
      route(s);
      helicopter(s, m, pose);
      map.frame(pose, s);
    },
    labels(s, m) {
      const pins = [];
      if (s.spot)
        pins.push(pin('picked', s.spot, '采样点', 'track', Math.round(s.spot.h * 1000) + ' m'));
      if (!s.labels || s.view === 3) return pins;
      pins.push(
        pin('summit', dem.peak, '雷尼尔山', 'aim:1', Math.round(dem.peak.h * 1000) + ' m', 'gold'),
      );
      for (const [i, spot] of plan.stations.entries()) {
        if (Math.hypot(m.x - spot.x, m.z - spot.z) < 0.88 && s.route) continue;
        let visible = true;
        const eye = ctx.cam.position;
        for (let j = 1; j < 20; j++) {
          const q = j / 20;
          if (
            dem.elevation(spot.x + (eye.x - spot.x) * q, spot.z + (eye.z - spot.z) * q) * rise >
            (spot.h * rise + 0.105) * (1 - q) + eye.y * q
          ) {
            visible = false;
            break;
          }
        }
        if (visible)
          pins.push(
            pin('stop' + i, spot, spot.name, 'stop:' + i, Math.round(spot.h * 1000) + ' m'),
          );
      }
      return pins;
    },
  };
}

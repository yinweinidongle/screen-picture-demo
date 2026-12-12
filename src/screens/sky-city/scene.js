/* SPDX-License-Identifier: MIT */
import { T, mount, studio, orbit, sin, clamp, mix, angle } from '../../shared/frontier/world.js';
import { skyline, river } from './skyline.js';
import { buildCity } from './interchanges.js';
import { airways, metro } from './transit.js';
import { hubs } from './flow.js';
export function create(ctx) {
  const { scene, settings } = ctx;
  const { main, fill, back } = studio(ctx, {
    key: 0xff8159,
    sky: 0x80b9fe,
    ground: 0x294369,
    env: 0.39,
    rim: 0x60dbff,
  });
  Object.assign(settings, {
    exposure: 0.99,
    bloom: 0.247,
    ao: 0.87,
    grain: 0.48,
    vignette: 0.839,
    threshold: 0.86,
  });
  const world = mount(scene),
    station = mount(scene);
  const sky = skyline(ctx, world),
    city = buildCity(ctx, world);
  const flights = airways(ctx, world),
    platform = metro(ctx, station);
  const water = river(ctx, world, sky.u);
  const focus = new T.Vector3();
  let climb = false,
    day,
    warm;
  return {
    transition: 2.98,
    visit(s, from, to) {
      climb = (from === 2 && to === 3) || (from === 3 && to === 2);
    },
    blend(a, b, t, s) {
      const turn = angle(a[3], b[3]),
        p = a.map((v, i) => mix(v, i === 3 ? turn : b[i], t));
      // Resetting a settled camera should only undo the user's drag/zoom.
      // Scale the detour by the distance left to the destination.
      const travel = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const lift = sin(Math.PI * t) * clamp(travel / (climb ? 8 : 5));
      // Follow the clear strip above the canal while crossing deck height.
      // A straight orbit would run through the truss on the south span.
      if (climb && !s.hub) p[2] -= lift * 4.66;
      if (!climb && s.view !== 1) p[1] += lift * 1.03;
      p[6] += lift * 1.77;
      return p;
    },
    camera(s, m, a) {
      const { x, z } = m.h,
        r = x === 0 ? 0 : Math.sign(x),
        narrow = a < 0.83;
      const city = r
        ? [x * 0.737, 11.28, 6.1, -r * 0.438, 0.183, 39.25, 47]
        : [0, 13.799, -2.47, 0.083, 0.181, 58.42, 47];
      const road = r
        ? [x * 0.67, 1.71, 17.86, -r * 0.927, 0.086, 9.94, 50]
        : [0, 1.67, 3.42, -0.66, 0.109, 11.05, 52];
      const over = r
        ? [x * 0.778, 9.517, 8.25, -r * 0.669, 0.172, 11.7, 53]
        : [-0.16, 9.718, -2.12, 0.03, 0.109, 10.43, 52];
      const flying = [r * 6.67, 17.15, r ? 11.55 : -1.5, r ? -0.58 * r : 0.4, 0.147, 13.23, 54];
      if (s.view === 4 && s.follow) {
        const craft = flights.position(0, s.t);
        const p = craft.position;
        focus.set(0, 0, -1).applyQuaternion(craft.quaternion);
        return [
          p.x,
          p.y,
          p.z,
          Math.atan2(focus.x, focus.z) + 0.43 + 0.29 * sin(s.t * 0.22),
          0.277 + 0.119 * sin(0.247 * s.t),
          narrow ? 6.81 : 6.05,
          52,
        ];
      }
      return orbit([city, [0.66, 1.636, 0.3, 1.031, 0.116, 10.12, 50], road, over, flying], s, {
        speed: 0.117,
        yaw: [0.145, 0.158, 0.263, 0.259, 0.28][s.view],
        pitch: 0.024,
        zoom: 0.016,
      });
    },
    fit(s, m, a) {
      return a < 1 ? Math.min(1.43, 0.73 / a) : a < 1.3 ? 1.06 : 1;
    },
    clip: (s) => (s.view === 1 ? [0.025, 165] : [0.072, 394]),
    limits: (s) => (s.view === 1 ? [-0.12, 0.307] : s.view === 2 ? [-0.171, 0.68] : [-0.34, 1.27]),
    constrain(p, s) {
      if (s.view === 1) {
        p[3] = clamp(p[3], 0.73, 2.35);
        p[5] = clamp(p[5], 4.32, 10.14);
        p[4] = clamp(p[4], -0.074, 0.265);
      } else p[4] = Math.max(p[4], Math.asin(clamp((0.86 - p[1]) / p[5], -0.88, 0.98)));
    },
    dissolve(a, b) {
      return a === 1 || b === 1 || a === 4 || b === 4 || Math.abs(a - b) === 2;
    },
    frame(s, m, dt) {
      const below = s.view === 1;
      station.visible = below;
      world.visible = !below;
      const step = day === undefined || s.paused ? 1 : 1 - Math.exp(-dt * 5.4);
      day = day === undefined ? m.day : mix(day, m.day, step);
      warm = warm === undefined ? m.warm : mix(warm, m.warm, step);
      fill.intensity = below ? 1.48 : 0.7 + day * 0.591;
      main.color.setHex(below ? 0xb3c7da : 0xffad7d);
      main.intensity = below ? 1.18 : 0.49 + 1.17 * day;
      back.intensity = below ? 1.67 : 0.46 + 0.43 * day;
      settings.exposure = below ? 1.06 : 1.04 - 0.14 * day;
      settings.bloom = below ? 0.18 : 0.293 - 0.064 * day;
      if (below) {
        platform(s);
        return;
      }
      sky.update(s, { day, warm });
      city(s, m);
      flights.update(s);
      water.render();
    },
    dispose() {
      water.dispose();
    },
    labels(s, m) {
      if (s.view !== 0 || !s.pins) return [];
      return hubs.map((h, i) => ({
        id: 'hub' + i,
        name: h.name,
        at: [h.x, 16.57 + (i === 0 ? 1.55 : 0), h.z + 2.266],
        sub: h.code,
        cmd: 'hub:' + i,
        tone: s.hub === i ? 'gold' : '',
      }));
    },
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  studio,
  orbit,
  sin,
  cos,
  deg,
  metal,
  mount,
  seed,
  shape,
  mesh,
} from '../../shared/frontier/world.js';
import { ocean } from './sea.js';
import { yacht } from './yacht.js';

// Rotate the cloth around an inclined leading spar, keeping its endpoints fixed.
function pivot(obj, angle, xOverHeight) {
  const c = cos(angle),
    s = sin(angle),
    p = obj.position;
  obj.matrixAutoUpdate = false;
  obj.matrix.set(
    c,
    xOverHeight * (1 - c),
    s,
    p.x,
    0,
    1,
    0,
    p.y,
    -s,
    xOverHeight * s,
    c,
    p.z,
    0,
    0,
    0,
    1,
  );
  obj.matrixWorldNeedsUpdate = true;
}

function courseObjects(ctx) {
  const marks = [],
    orange = metal(0xff4512, 0.028, 0.4),
    white = metal(0xf2f6ff, 0.06, 0.51),
    dark = metal(0x09202d, 0.14, 0.62);
  for (let i = 0; i < 8; i++) {
    const a = mount(ctx.scene);
    const b = ctx.fabric.batch(a, false);
    b.disc(0, 0.74, 0, 0.509, 1.464, orange, 20);
    b.ball(0, 1.469, 0, 0.507, 0.139, 0.507, orange);
    b.disc(0, 1.048, 0, 0.513, 0.212, white, 20);
    b.disc(0, 0.332, 0, 0.519, 0.129, dark, 20);
    b.flush();
    marks.push(a);
  }
  const fleet = mount(ctx.scene);
  const rnd = seed(309),
    f = ctx.fabric.batch(fleet, false);
  for (let i = 0; i < 9; i++) {
    const x = -135 + rnd() * 190,
      z = -52 - rnd() * 115,
      h = 4.1 + 3.72 * rnd();
    f.pipe([x, 0.39, z], [x, h, z], 0.052, dark, 6);
    f.ball(x, 0.23, z, 3.2, 0.52, 0.73, dark);
    const mat = metal(i % 3 ? 0xffffff : 0xff5538, 0.036, 0.761, { side: T.DoubleSide });
    mesh(
      fleet,
      shape(4, 2, (u, v) => [x - 4 * u * (1 - v), 0.53 + (h - 0.72) * v, z + u * 0.68]),
      mat,
    );
  }
  f.flush();
  return { fleet, marks };
}

export function create(ctx) {
  const { scene } = ctx;
  Object.assign(ctx.settings, {
    ao: 0.298,
    grain: 0.64,
    bloom: 0.14,
    vignette: 0.58,
    exposure: 0.94,
    threshold: 1.32,
  });
  const water = ocean(ctx);
  const { fill, main, back } = studio(ctx, {
    key: 0xfff3da,
    rim: 0xdef6ff,
    intensity: 2.41,
    edge: 1.365,
    power: 1.39,
    ground: 0x8ac8d6,
    env: 0.317,
  });
  const { boat, boom, jib } = yacht(ctx);
  const { fleet, marks } = courseObjects(ctx);
  const fog = new T.FogExp2(0xc8e8f9, 0.0073);
  scene.fog = fog;
  const below = new T.FogExp2(0x077584, 0.079);
  return {
    camera(s, m) {
      const w = s.travel;
      const a = orbit(
        [
          [0, 7.57, 0, 0.463, 0.091, 31.19, 42.3],
          [-0.471, 2.41, 0.42, 2.35, 0.107, 17.7, 41],
          [0.469, 3.67, 0.37, 0.676, 1.424, 28.52, 39.6],
          [-0.875, 1.358, 2.473, -1.057, 0.151, 5.836, 53.9],
          [0.24, -0.842, 2.63, 1.073, -0.176, 4.66, 54],
        ],
        s,
        { yaw: s.view === 3 ? 0.084 : 0.123, pitch: 0.025, zoom: 0.036, speed: 0.317 },
      );
      a[1] += 0.026 * sin(0.76 * w);
      return a;
    },
    fit(s, m, a) {
      return s.view === 0
        ? Math.max(0.94, Math.min(1.74, (a < 1 ? 0.569 : 1.13) / a))
        : s.view === 4
          ? 1
          : Math.max(0.968, Math.min(2.1, (a < 1 ? 0.886 : 1.28) / a));
    },
    limits(s) {
      return s.view === 4 ? [-1.28, 0.086] : [s.view === 0 ? -0.196 : 0.053, 1.491];
    },
    dissolve: (a, b) => a === 4 || b === 4,
    constrain(p, s, m) {
      if (s.view === 4) p[4] = Math.min(p[4], Math.asin(Math.min(0.99, (-0.26 - p[1]) / p[5])));
      else p[4] = Math.max(p[4], Math.asin(Math.max(-0.99, (0.274 - p[1]) / p[5])));
    },
    frame(s, m) {
      const sub = s.view === 4;
      const w = s.travel;
      boat.position.y =
        m.ride + (0.059 + 0.027 * (1 - m.lift)) * sin(0.829 * w) + 0.019 * sin(w * 1.98);
      boat.rotation.set(
        m.heel + 0.015 * cos(0.449 * w),
        0.016 * sin(w * 0.091),
        0.015 + 0.026 * cos(w * 0.416),
      );
      pivot(boom, deg(m.trim), -0.986 / 13.32);
      pivot(jib, deg(m.trim * 0.52), -6.432 / 10.69);
      const u = water.u;
      u.t.value = s.t;
      u.damp.value = 0.54 + m.wind * 0.021;
      u.travel.value = w;
      u.knots.value = m.speed;
      u.heel.value = m.heel;
      u.ride.value = m.ride;
      u.sub.value = sub ? 1 : 0;
      boat.updateMatrixWorld(true);
      for (let j = 0; j < 4; j++) {
        const side = j % 2 ? 1 : -1;
        const p = u.sources.value[j];
        if (j < 2) p.set(0.92, -2.318 + (side < 0 ? 0.235 : 0), side * 2.791);
        else p.set(-5.64, -2.18, 2.67 * side);
        p.applyMatrix4(boat.matrixWorld);
      }
      u.foam.value = s.spray ? 1 : 0;
      water.mist.visible = s.spray;
      fleet.position.x = 3.4 * sin(0.031 * w);
      marks.forEach((mark, i) => {
        mark.position.set(
          (((((i >> 1) * 43 + 42 - w) % 172) + 172) % 172) - 86,
          0.086 * sin(2.3 * s.t + i),
          i % 2 ? -13 : 15,
        );
        mark.rotation.z = 0.084 * sin(s.t * 2.67 + i);
      });
      scene.fog = sub ? below : fog;
      fill.intensity = sub ? 0.66 : 1.38;
      main.intensity = sub ? 1.066 : 2.68;
      back.intensity = sub ? 0.76 : 1.37;
      ctx.settings.exposure = sub ? 0.92 : 0.86;
    },
    pick(ray, s) {
      if (s.view !== 0) return 'aim:0';
      const hit = ray.intersectObject(boat)[0];
      if (hit) return 'aim:' + (hit.point.y < 1.19 ? 4 : hit.point.y < 3.75 ? 3 : 1);
    },
  };
}

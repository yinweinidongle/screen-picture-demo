/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { planet } from '../../shared/voyage/planet.js';
import { stars } from '../../shared/voyage/atmosphere.js';
import { mount, trace } from '../../shared/voyage/fabric.js';
import { tau, mix, clamp, blendPose } from '../../shared/voyage/math.js';
import { volume } from './clouds.js';
import { currents, history } from './currents.js';
function isoLines(ctx) {
  const root = mount(ctx.scene);
  const rings = [];
  for (const r of [2, 5, 10, 15]) {
    const pts = Array.from({ length: 124 }, (_, i) => {
      const a = (tau * i) / 124;
      return [r * Math.cos(a), 0.21 - (r * r) / 254.84, r * Math.sin(a)];
    });
    const line = trace(root, pts, 0x69dafa, 0.46, true);
    line.renderOrder = 3;
    rings.push(line);
  }
  const sweep = trace(
    root,
    [
      [0.2, 0.41, 0],
      [5, 0.41, 0],
      [10, 0.41, 0],
    ],
    0xffaf66,
    0.91,
  );
  sweep.renderOrder = 4;
  return {
    root,
    update(s) {
      const r = s.distance / 50,
        h = s.altitude * 0.15;
      for (const line of rings) line.position.y = h;
      const coords = sweep.geometry.attributes.position;
      for (let i = 0; i < 3; i++)
        coords.setXYZ(i, r * (0.5 * i), h + 0.21 - (r * r * i * i) / (4 * 254.84), 0);
      coords.needsUpdate = true;
    },
  };
}
export function create(ctx, s) {
  const { scene, settings } = ctx;
  const radius = 127.42;
  scene.background = new T.Color(0x020916);
  stars(scene, 4300, 945);
  const ground = planet(ctx, radius);
  ground.uniforms.localMask.value = 1;
  ground.uniforms.lamp.value.set(-0.68, 0.78, -0.43).normalize();
  const cyclone = volume(ctx, ground.uniforms.lamp),
    field = currents(ctx),
    path = history(ctx, radius),
    iso = isoLines(ctx);
  let night = s.night ? 1 : 0,
    alpha = 1;
  settings.exposure = 0.91;
  settings.ao = 0;
  settings.bloom = 0.175;
  settings.vignette = 1.2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    transition: 2.14,
    resize: cyclone.resize,
    dispose: cyclone.dispose,
    camera(s, m) {
      const a = Math.sin(s.t * 0.093) * 0.063;
      if (s.view === 1) return [0, -radius, 0, -0.09 + a, 1.51, 399, 43];
      if (s.view === 2) return [0, 0.83, 0, 0.46 + s.t * 0.043, 1.126 + a, 5.94, 54];
      if (s.view === 3) return [0, 0.27, 0, 0.41 + a, 0.52, 38, 44];
      if (s.view === 4) return [0, 0.56, 0, 0.082, 0.14 + a, 22, 41];
      return [0, 0.4, 0, 0.072 + a, 1.167 + a, 40.7, 43];
    },
    limits(s) {
      return s.view === 1 ? [-1.42, 1.568] : s.view === 2 ? [0.16, 1.535] : [0.068, 1.568];
    },
    clip(s, m, p) {
      return [Math.max(0.023, p[5] * 0.0014), 1800];
    },
    blend(a, b, k) {
      const pose = blendPose(a, b, k);
      pose[5] = Math.exp(mix(Math.log(a[5]), Math.log(b[5]), k));
      if (Math.abs(a[1] - b[1]) > 80) {
        const progress = clamp((pose[5] - 36) / 350);
        pose[1] = mix(0.4, -radius, progress);
        pose[4] = mix(pose[4], 1.51, Math.sin(Math.PI * k));
      }
      return pose;
    },
    pick(ray, s) {
      const hits = ray.intersectObject(ground.globe);
      if (!hits.length) return;
      const range = hits[0].point.length();
      if (s.view === 1 && range < 40) return 'view:0';
      if (range < 5.8) return s.view === 2 ? 'view:0' : 'view:2';
      if (range < 17) return 'km:' + Math.round(Math.min(range * 50, 500));
    },
    frame(s, m, dt, pose) {
      const full = s.view === 1,
        wind = s.view === 3,
        rain = s.view === 4;
      ground.update(s.t, m.lat, m.lon);
      ground.uniforms.grid.value = (full ? 0.19 : 0.062) * +s.grid;
      const goal = +s.night;
      const goalAlpha = wind ? 0.22 : full ? 0.95 : 1;
      const k = reduced.matches ? 1 : 1 - Math.exp(-dt * 4.65);
      night = mix(night, goal, k);
      alpha = mix(alpha, goalAlpha, k);
      if (Math.abs(night - goal) < 0.002) night = goal;
      if (Math.abs(alpha - goalAlpha) < 0.002) alpha = goalAlpha;
      ground.uniforms.nightMix.value = night;
      settings.exposure = mix(0.83, 0.91, night);
      const u = cyclone.uniforms;
      u.t.value = s.t;
      u.night.value = night;
      u.storm.value = m.grade;
      u.eye.value = m.radius / 50;
      u.cut.value = +rain;
      u.opacity.value = alpha;
      field.wind.visible = (s.view === 0 && s.lines) || wind;
      field.rain.visible = rain;
      field.uniforms.rain.value = m.rain / 100;
      field.uniforms.eye.value = m.radius / 50;
      field.uniforms.fade.value = wind ? 1.53 : 0.42;
      field.uniforms.vol.value = wind ? +s.vertical : 0;
      field.uniforms.layer.value = m.h;
      field.uniforms.clock.value = s.t;
      iso.root.visible = s.grid && (wind || rain || s.view === 0);
      if (iso.root.visible) iso.update(s);
      path.root.visible = full || (s.view === 0 && s.route);
      if (path.root.visible) path.update(m, full);
      cyclone.draw(s.paused);
      return night !== goal || alpha !== goalAlpha;
    },
    labels(s, m) {
      if (s.view === 1)
        return [
          {
            id: 'system',
            at: [0, 3.5, 0],
            name: '岚汐',
            sub: Math.round(m.pressure) + ' hPa',
            cmd: 'view:0',
            tone: 'gold',
          },
        ];
      if (s.view === 3)
        return [
          {
            id: 'probe',
            at: [s.distance / 50, 0.22 + m.h * 0.15 - (s.distance / 50) ** 2 / 254.84, 0],
            name: '采样点',
            sub: m.wind.toFixed(1) + ' m/s',
            cmd: 'layer',
            tone: 'gold',
          },
        ];
      return [];
    },
  };
}

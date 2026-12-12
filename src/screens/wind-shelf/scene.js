/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { outside } from '../../shared/voyage/atmosphere.js';
import { ocean } from '../../shared/voyage/sea.js';
import { mix, blendPose, clamp } from '../../shared/voyage/math.js';
import { fleet } from './rotor.js';
import { platform, subsea, flow } from './offshore.js';
import { units, hub } from './forecast.js';
export function create(ctx, s) {
  const { scene, settings } = ctx;
  const air = outside(ctx, {
    style: 0.27,
    radius: 98,
    density: 0.00136,
    heading: -2.73,
    altitude: 0.08,
    center: [0, 27, 0],
  });
  const oceanFx = ocean(ctx, air, { roughness: 0.9, extent: 3.5 });
  const station = platform(ctx),
    farm = fleet(ctx, s),
    cables = subsea(ctx),
    wake = flow(ctx);
  let night = +s.night;
  const dir = air.sun.position.clone().sub(air.sun.target.position);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    camera(s, m, aspect) {
      const drift = 0.071 * Math.sin(s.t * 0.135);
      const { x, z } = m.current;
      if (s.view === 1) {
        const portrait = aspect < 0.79;
        return [
          14,
          29,
          portrait ? -269 : -209,
          (portrait ? 1.486 : 0.447) + drift,
          portrait ? 0.934 : 0.74,
          1298,
          39,
        ];
      }
      if (s.view === 2) return [x, 55, z, m.angle + 0.926 + drift, 0.089, 42.36, 36];
      if (s.view === 3) return [-11, -15, -177, 0.231 + drift, 0.846, 1234, 43];
      if (s.view === 4) return [hub[0], 19.45, hub[1], 0.57 + drift, 0.29, 101.49, 38];
      return [x + 2, 45, z, 0.69 + drift, 0.239 + drift, 173.4, 42];
    },
    limits: (s) => (s.view === 3 ? [0.218, 1.45] : s.view === 2 ? [-0.51, 1.19] : [0.021, 1.32]),
    fit(s, m, aspect) {
      if (s.compact && aspect < 1 && (s.view === 1 || s.view === 3))
        return Math.min(1.63, 0.735 / aspect);
      if (s.view === 2) return Math.max(1, Math.min(1.35, 0.76 / aspect));
      return s.compact
        ? Math.max(1, Math.min(1.76, (aspect < 0.85 ? 0.91 : 1.16) / aspect))
        : Math.max(0.98, 1.635 / aspect);
    },
    dissolve: (from, to) => from === 3 || to === 3,
    transition: 2.05,
    clip: (s, m, p) => [clamp(p[5] * 0.003, 0.1, 1.7), 5000],
    blend(a, b, k) {
      const p = blendPose(a, b, k);
      p[4] += 0.199 * Math.sin(k * Math.PI);
      if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 170) p[5] += 124 * Math.sin(k * Math.PI);
      return p;
    },
    pick(ray, s) {
      const hits = ray.intersectObject(farm.root);
      if (ray.intersectObject(station).length) return 'view:4';
      if (!hits.length) return;
      const p = hits[0].point;
      let idx,
        dist = Infinity;
      for (const [i, u] of units.entries()) {
        const d = Math.hypot(p.x - u.x, p.z - u.z);
        if (d < dist) {
          idx = i;
          dist = d;
        }
      }
      if (idx != null) return 'unit:' + idx;
    },
    resize: oceanFx.resize,
    dispose: oceanFx.dispose,
    frame(s, m, dt, p) {
      const k = reduced.matches ? 1 : 1 - Math.exp(-dt * 3.33);
      night = mix(night, +s.night, k);
      if (Math.abs(night - +s.night) < 0.002) night = +s.night;
      const deep = s.view === 3,
        all = s.view === 1;
      air.update(s.t, night);
      const target = air.sun.target.position;
      target.set(s.view === 4 ? hub[0] : m.current.x, 31, s.view === 4 ? hub[1] : m.current.z);
      air.sun.position.copy(target).add(dir);
      air.sun.castShadow = !deep && !all;
      const scale = 1 - Math.max(0, Math.min(1, (p[5] - 221) / 906));
      scene.fog.density = all ? 0.000173 : 0.00035 + scale * 0.00078;
      oceanFx.sea.value = 0.37 + 0.061 * m.gust;
      oceanFx.object.visible = !deep;
      cables.root.visible = deep;
      wake.root.visible = all || (s.lines && !deep);
      if (deep) {
        air.sky.visible = false;
        scene.background = new T.Color(0x002238);
        scene.fog.color.set(0x023951);
        scene.fog.density = 0.0006;
        air.sun.color.set(0x77c2ed);
        settings.exposure = 0.76;
        settings.bloom = 0.25;
      } else {
        air.sky.visible = true;
        scene.background = null;
      }
      wake.update(s, m);
      cables.update(s.t, m);
      const busy = farm.update(s, m, dt, night);
      return busy || night !== +s.night;
    },
    labels(s, m) {
      if (s.view === 1 || s.view === 3)
        return [
          {
            id: 'yard',
            cmd: 'view:4',
            name: '升压站',
            sub: Math.round(m.exported) + ' MW',
            tone: 'gold',
            at: [hub[0], 49, hub[1]],
          },
          { id: 'pick', cmd: 'view:0', name: m.current.name, at: [m.current.x, 73, m.current.z] },
        ];
      return [];
    },
  };
}

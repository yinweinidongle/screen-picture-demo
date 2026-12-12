/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { outside } from '../../shared/voyage/atmosphere.js';
import { tau, pose, mod, blendPose, mix, clamp } from '../../shared/voyage/math.js';
import { oval, zones } from './attendance.js';
import { city } from './city.js';
import { pitch } from './pitch.js';
import { stands } from './stands.js';
import { canopy } from './canopy.js';
import { beams, pedestrianFlow } from './effects.js';
export function create(ctx, s) {
  const { scene, settings } = ctx;
  const sky = outside(ctx, { heading: -2.68, density: 0.00128, radius: 0, style: 0.65 });
  const campus = city(ctx),
    arena = stands(ctx),
    field = pitch(ctx),
    top = canopy(ctx),
    lights = beams(ctx),
    flow = pedestrianFlow(ctx);
  const ambient = new T.HemisphereLight(0xf5faff, 0x827ba3, 1.2);
  scene.add(ambient);
  let day = +s.day;
  return {
    dissolve: (from, to) => (from === 1 || from === 3) !== (to === 1 || to === 3),
    transition: 2.04,
    camera(s, m) {
      const a = m.zone.a;
      if (s.view === 1) {
        const pos = oval(a + 0.13 * Math.sin(s.t * 0.15), 6.5, 9.27);
        return pose(pos, [0, 7, 0], 59);
      }
      if (s.view === 2) return [0, 11, 9, 0.021, 1.546, 332, 40];
      if (s.view === 3)
        return pose(oval(-1.17 + 0.17 * Math.sin(s.t * 0.28), 12.4, 16.67), [0, 17.6, 0], 61);
      if (s.view === 4) return [...oval(a, 47.7, 3.7), a + 0.372, 0.517, 96.3, 44];
      return [0, 11, 0, 0.417 + 0.071 * Math.sin(s.t * 0.162), 0.754, 338, 40];
    },
    limits: (s) => (s.view === 1 || s.view === 3 ? [-0.07, 0.64] : [0.06, 1.562]),
    fit(s, m, aspect) {
      if (s.view === 1 || s.view === 3) return 1;
      return Math.max(0.98, Math.min(2.24, (s.compact ? 1.09 : 1.649) / aspect));
    },
    blend(a, b, k) {
      const p = blendPose(a, b, k);
      if (Math.abs(a[5] - b[5]) > 159) p[4] += 0.21 * Math.sin(k * Math.PI);
      return p;
    },
    clip: (s, m, p) => [clamp(p[5] * 0.009, 0.23, 5.6), 1970],
    frame(s, m, dt) {
      const before = day;
      day = mix(day, +s.day, s.paused ? 1 : 1 - Math.exp(-dt * 3.5));
      if (Math.abs(day - +s.day) < 0.0006) day = +s.day;
      sky.update(s.t, 1 - 0.95 * day);
      scene.fog.density = 0.00128 - day * 0.00061;
      ambient.intensity = 0.17 + m.brightness * 0.41;
      settings.ao = 0.93;
      settings.exposure = 1.06 - 0.18 * day;
      settings.bloom = 0.39 - 0.25 * day;
      top.roof.visible = s.view !== 2;
      campus.update(s.day);
      arena.update(s, m);
      field.update(s, m);
      top.update(s, m);
      lights.update(s, m);
      flow.update(s, m);
      return before !== day;
    },
    pick(ray, s) {
      const locate = (p) => mod(Math.round((Math.atan2(p.x / 87, p.z / 67) * 8) / tau), 8);
      if (s.view !== 2 && ray.intersectObject(top.roofSurface).length) return 'roof';
      const gate = ray.intersectObject(top.side)[0];
      const seat = ray.intersectObjects(arena.hit)[0];
      if (seat && (!gate || seat.distance < gate.distance)) return 'zone:' + locate(seat.point);
      if (gate) return 'gate:' + locate(gate.point);
      if (ray.intersectObject(field.field).length) return 'view:1';
    },
    labels(s, m) {
      if (s.view === 2)
        return zones.map((v, i) => ({
          id: 'sec' + v.id,
          name: v.id + ' 区',
          sub: (m.districts[i].ratio * 100).toFixed(1) + '%',
          tone: i === s.zone ? 'gold' : '',
          cmd: 'zone:' + i,
          at: oval(v.a, 16, 10),
        }));
      if (s.view === 4)
        return [
          {
            id: 'g',
            name: m.zone.id + ' 出口',
            sub: m.block.rate + ' 人/分',
            cmd: 'zone:' + s.zone,
            at: oval(m.zone.a, 37.32, 11.44),
          },
        ];
      return [];
    },
  };
}

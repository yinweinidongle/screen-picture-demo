/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { lightField, keyLight } from '../../shared/voyage/atmosphere.js';
import { blendPose } from '../../shared/voyage/math.js';
import { robot } from './robot.js';
import { bench, cleanroom } from './bay.js';
import { silicon } from './silicon.js';
import { pitch, stations, resolve } from './process.js';
export function create(ctx, s) {
  const { scene, settings } = ctx;
  lightField(scene, true);
  scene.environmentIntensity = 0.63;
  scene.background = new T.Color(0x526278);
  scene.fog = new T.FogExp2(0x627384, 0.033);
  settings.bloom = 0.25;
  settings.ao = 1.24;
  settings.exposure = 0.82;
  keyLight(ctx, {
    pos: [-1, 9.3, 4.5],
    radius: 9,
    strength: 1.83,
    color: 0xffeccc,
    normalBias: 0.004,
  });
  const rim = new T.DirectionalLight(0x76c6ff, 1.02);
  rim.position.set(5, 7, -5);
  scene.add(rim);
  scene.add(new T.HemisphereLight(0xf8faff, 0x6a768c, 0.76));
  const bay = cleanroom(ctx);
  const arm = robot(ctx);
  const system = bench(ctx);
  const wafer = silicon(ctx);
  const lamp = new T.PointLight(0x764aff, 0, 4);
  lamp.position.set(stations[1][0], 2.96, stations[1][1]);
  scene.add(lamp);
  // Only equipment between the observer and this bay is cut away.
  ctx.display.localClippingEnabled = true;
  const plane = new T.Plane();
  const copies = new Map();
  bay.traverse((o) => {
    if (o.isMesh && !o.material.map) {
      if (!copies.has(o.material)) {
        const c = o.material.clone();
        c.clippingPlanes = [plane];
        c.clipShadows = true;
        copies.set(o.material, c);
      }
      o.material = copies.get(o.material);
    }
  });
  function camera(s, m) {
    const manual = Math.sin(s.t * 0.22);
    switch (s.view) {
      case 1:
        return [0, 1.51, 0, 0.38 + 0.107 * manual, 0.718, 19.5, 44];
      case 2:
        return [m.x * 0.55, 2.18, m.z * 0.55, 0.26 + 0.14 * manual, 0.563, 10.8, 38];
      case 3:
        return [stations[1][0], 3.32, stations[1][1], -0.67 + 0.032 * manual, 0.274, 7.59, 35];
      case 4:
        return [
          m.x + m.selected.i * pitch,
          m.lift + 0.002,
          m.z + m.selected.j * pitch,
          0.13,
          0.998,
          0.584,
          37,
        ];
      default:
        return [
          m.x,
          m.lift - 0.12,
          m.z,
          -0.53 + 0.13 * manual + 0.96 * Math.max(0, -m.x / 3.54),
          0.7 + 0.046 * manual - m.shutter * 0.43,
          5.77,
          34,
        ];
    }
  }
  return {
    camera,
    transition: 1.41,
    limits: (s) => (s.view === 4 ? [0.33, 1.566] : [0.058, 1.54]),
    clip: (s, m, p) => [Math.max(0.002, p[5] * 0.002), 110],
    blend(a, b, k) {
      const p = blendPose(a, b, k);
      p[4] = Math.min(1.54, p[4] + 0.32 * Math.sin(k * Math.PI));
      return p;
    },
    pick(ray, s, m) {
      const hit = ray.intersectObject(wafer.face)[0];
      if (hit) {
        const pt = wafer.root.worldToLocal(hit.point.clone());
        const i = resolve(pt.x, pt.z);
        if (i >= 0) return 'die:' + i;
      }
      if (ray.intersectObject(arm.root).length) return 'view:2';
      if (ray.intersectObject(system.root).length) return 'view:3';
    },
    frame(s, m, dt, p) {
      plane.normal.copy(ctx.cam.position).normalize().negate();
      plane.constant = 8.8;
      lamp.intensity = m.shutter * 1.26;
      system.update(m, s.view === 4);
      arm.update(m);
      wafer.update(s, m);
    },
    labels(s, m) {
      if (s.view !== 1) return [];
      return stations.map(([x, z], i) => ({
        id: 'site' + i,
        at: [x, i === 1 ? 6.69 : 2.85, z],
        name: ['进片匣', '曝光单元', '光学检测', '出片匣'][i],
        tone: i === m.stage ? 'gold' : '',
        cmd: 'step:' + 2 * i,
      }));
    },
  };
}

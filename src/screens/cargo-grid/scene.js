/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { lightField, keyLight } from '../../shared/voyage/atmosphere.js';
import { smooth, blendPose, clamp } from '../../shared/voyage/math.js';
import { building, goods } from './warehouse.js';
import { equipment } from './machines.js';
export function create(ctx, s) {
  const { scene, cam, settings } = ctx;
  lightField(scene, true);
  scene.environmentIntensity = 0.55;
  scene.background = new T.Color(0x182937);
  scene.fog = new T.FogExp2(0x24405b, 0.027);
  settings.ao = 1.23;
  settings.exposure = 0.92;
  settings.bloom = 0.23;
  keyLight(ctx, {
    pos: [8, 34, 18],
    target: [8, 0, 0],
    radius: 26,
    normalBias: 0.027,
    color: 0xffdfb1,
    strength: 2.59,
  });
  const cold = new T.DirectionalLight(0x91d6ff, 1.3);
  cold.position.set(8, 10, -28);
  scene.add(cold);
  const hemi = new T.HemisphereLight(0xaccdfc, 0xbd9666, 0.82);
  scene.add(hemi);
  const hall = building(ctx),
    slots = goods(ctx, hall.zones);
  const machine = equipment(ctx);
  const glow = new T.PointLight(0xff972c, 3.82, 4.69, 1.87);
  scene.add(glow);
  const fill = new T.PointLight(0x3baeff, 15, 8, 1.8);
  fill.position.set(19.63, 8.1, -0.78);
  scene.add(fill);
  return {
    dissolve: (from, to) => from === 1 || to === 1,
    transition: 1.63,
    camera(s, m) {
      const sway = 0.04 * Math.sin(s.t * 0.16);
      if (s.view === 1) {
        const pick = [m.x, m.h + 0.53, m.z * 0.98, Math.PI / 2 + m.side * 1.123, 0.047, 3.57, 48];
        const aisle = blendPose(
          pick,
          [m.x + 0.13, m.h + 0.51, m.z * 0.96, Math.PI / 2 + 0.164 * m.z, 0.079, 6.04, 46],
          smooth(3.9, 8.1, m.q),
        );
        const lift = [m.x, m.y + 0.41, 0, 0.91, 0.19, 8.9, 38];
        const scan = [m.x, m.y + 0.74, m.z, 0.63, 0.42, 8.74, 36];
        const unload = [m.x, m.y + 0.64, m.z, 0.41, 0.47, 7.67, 37];
        let pose = blendPose(aisle, lift, smooth(18, 25, m.q));
        pose = blendPose(pose, scan, smooth(35, 40, m.q));
        return blendPose(pose, unload, smooth(50, 58, m.q));
      }
      if (s.view === 2) return [17.73, m.mast + 0.54, 0, 0.91 + sway, 0.23, 9.47, 39];
      if (s.view === 3) return [21.58, 1.83, 0, 0.87 + sway, 0.26, 8.31, 37];
      if (s.view === 4) return [25.3 + 3.61 * m.exit, 1.35, m.z, 0.37 + sway, 0.71, 14.85, 37];
      return [11.86, 5.84, 0, 1.01 + sway, 0.49, 35.37, 41];
    },
    blend(a, b, k) {
      const p = blendPose(a, b, k);
      p[4] += 0.21 * Math.sin(k * Math.PI);
      return p;
    },
    clip: (s, m, p) => [clamp(p[5] * 0.002, 0.015, 0.094), 180],
    limits: (s) => [0.018, 1.54],
    pick(ray) {
      if (ray.intersectObject(machine.box)[0]) return 'view:1';
      if (ray.intersectObject(machine.rows[2].aisle)[0]) return 'view:2';
      if (ray.intersectObject(machine.root)[0]) return 'view:4';
    },
    frame(s, m, dt, p) {
      const along = s.view === 1 && m.q < 23;
      hall.roof.visible = cam.position.y < 13.6;
      hall.front.visible = cam.position.x < 34.4;
      slots.forEach((r, k) => (r.visible = k !== s.order));
      for (const item of hall.zones) {
        const z = item.z;
        const clear =
          along &&
          Math.sign(z) === Math.sign(cam.position.z) &&
          Math.abs(cam.position.z) > 1.49 &&
          Math.abs(z) < Math.abs(cam.position.z) + 1.66;
        item.rack.visible = !clear;
      }
      machine.update(s, m);
      glow.position.set(m.x + 1.19, m.y + 1.46, m.z + 1.03);
      const close = p[5] < 12;
      scene.fog.density = close ? 0.047 : 0.018;
      glow.intensity = close ? 2.26 : 6.79;
      settings.exposure = close ? 1.05 : 0.95;
    },
    labels(s, m) {
      if (s.view === 0)
        return [
          {
            id: 'bin',
            name: m.o[0],
            sub: m.handler,
            cmd: 'view:1',
            tone: 'gold',
            at: [m.x, m.y + 1.26, m.z],
          },
        ];
      if (s.view === 4)
        return [{ id: 'gate', name: '出库 ' + m.o[6], cmd: 'view:1', at: [30.83, 3.61, m.target] }];
      return [];
    },
  };
}

/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { lightField, keyLight } from '../../shared/voyage/atmosphere.js';
import { pose, mix } from '../../shared/voyage/math.js';
import { hall } from './hall.js';
import { chassis, chip } from './package.js';
import { name, position } from './telemetry.js';
export function create(ctx, s) {
  const { scene, settings } = ctx;
  scene.background = new T.Color(0x0d1a29);
  scene.fog = new T.FogExp2(0x102330, 0.017);
  lightField(scene, true);
  scene.environmentIntensity = 1.12;
  scene.add(new T.HemisphereLight(0xbbe1ff, 0x627082, 1.26));
  keyLight(ctx, {
    pos: [16, 25, 18],
    target: [0, 0, 0],
    radius: 16,
    color: 0xc8faff,
    normalBias: 0.018,
    strength: 2.85,
  });
  const rim = new T.DirectionalLight(0x2994ff, 3.16);
  rim.position.set(-20, 9, -5);
  scene.add(rim);
  const light = new T.PointLight(0x59e2ff, 114, 24);
  light.position.set(2, 8, -4);
  scene.add(light);
  const cold = new T.PointLight(0x59dcff, 55, 14);
  cold.position.set(-3, 3, 8);
  scene.add(cold);
  const room = hall(ctx);
  let drawer,
    die,
    amount = s.opening / 100;
  function camera(s, m) {
    const shift = Math.sin(s.t * 0.17) * (s.tour ? 0.18 : 0.036);
    switch (s.view) {
      case 1: {
        const row = s.rack >> 3,
          sign = row % 2 === 0 ? 1 : -1,
          z = position(s.rack)[2] + sign * 2.275;
        return pose([7.22 + shift * 2, 1.75, z], [0, 1.996, z + shift], 59);
      }
      case 2:
        return [0, 1.24 - amount * 0.86, 1.77, 0.51 + shift, 0.585, 25.3, 39];
      case 3:
        return [0, 0.71 + amount * 0.44, 0, 0.65 + shift * 1.9, 0.81, 21.2, 41];
      case 4:
        return [0, 1.19, 0, -0.38 + shift, 1.03, 39.8, 39];
      default:
        return [0, 0.56, 0, 0.604 + shift, 0.485, 39.48, 38];
    }
  }
  return {
    dissolve: (from, to) => [2, 3].includes(from) || [2, 3].includes(to),
    camera,
    fit: (s, m, a) =>
      s.view === 1
        ? 1
        : s.compact
          ? Math.max(1, Math.min(1.82, 0.89 / a))
          : Math.max(0.98, 1.63 / a),
    limits: (s) => (s.view === 1 ? [-0.124, 0.34] : [0.17, 1.48]),
    clip: () => [0.07, 130],
    pick(ray, s) {
      if (s.view === 2 && ray.intersectObject(drawer.root).length) return 'view:3';
      if (s.view === 3) return 'peel';
      return room.pick(ray);
    },
    frame(s, m, dt) {
      const close = s.view === 2 || s.view === 3;
      room.root.visible = !close;
      if (s.view === 2 && !drawer) drawer = chassis(ctx);
      if (s.view === 3 && !die) die = chip(ctx);
      if (drawer) drawer.root.visible = s.view === 2;
      if (die) die.root.visible = s.view === 3;
      const k = s.opening / 100;
      amount = mix(
        amount,
        k,
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 1 - Math.exp(-dt * 6),
      );
      if (Math.abs(amount - k) < 0.002) amount = k;
      if (s.view === 2) drawer.frame(s, m, amount);
      if (s.view === 3) die.frame(s, m, amount);
      if (room.root.visible) room.frame(s, m);
      settings.exposure = s.view === 4 ? 0.69 : s.view === 1 ? 1.09 : 0.916;
      settings.bloom = s.view === 4 ? 0.31 : s.view === 1 ? 0.135 : 0.22;
      settings.ao = 1.18;
      scene.fog.density = close ? 0.008 : s.view === 1 ? 0.029 : 0.0125;
      light.intensity = s.view === 1 ? 155 : 101;
      cold.intensity = close ? 68 : 34;
      return amount !== k;
    },
    labels(s, m) {
      const [x, , z] = position(s.rack);
      if (s.view === 3)
        return [
          {
            id: 'die',
            name: amount > 0.94 ? '互连芯片' : '液冷盖板',
            at: [0, 2.44, 0],
            cmd: 'peel',
            sub: amount > 0.94 ? 'DIE' : 'Cu',
          },
        ];
      if (s.view === 2)
        return [
          {
            id: 'tray',
            name: '加速芯片',
            sub: 'GPU 07',
            at: [1.24, 1.42, 0.76 + amount * 1.89],
            cmd: 'view:3',
          },
        ];
      if (s.view === 1) return [];
      return [
        {
          id: 'rack',
          at: [x, 4.86, z],
          name: '机柜 ' + name(s.rack),
          sub: m.active.junction.toFixed(1) + ' °C',
          cmd: 'view:2',
          tone: m.active.junction > 75 ? 'gold' : '',
        },
      ];
    },
  };
}

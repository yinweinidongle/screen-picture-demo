/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, sign } from '../../shared/voyage/fabric.js';
import { outside } from '../../shared/voyage/atmosphere.js';
import { ocean } from '../../shared/voyage/sea.js';
import { mix, pose } from '../../shared/voyage/math.js';
import { vehicle } from './vehicle.js';
import { life, shoalCenter } from './fauna.js';
import { below, seabed } from './ocean.js';

function mothership(ctx) {
  const deck = mount(ctx.scene, -24, 0, -17);
  const b = ctx.fabric.batch(deck);
  b.round(0, 0.01, 0, 31, 4.44, 7.6, 1.75, 0x273e53, 0, 0, 0, 3);
  b.round(0, 1.34, 0, 30.73, 1.97, 7.33, 0.88, 0xcd3717);
  b.box(0, 2.21, 0, 29, 0.66, 7.12, 0xc5c0a8);
  b.box(-5, 4, 0, 9.71, 3, 6.68, 0xd6dfdd);
  b.box(-6, 6, 0, 7.86, 1.54, 6.7, 0x152c41);
  b.box(-6, 6.94, 0, 8.41, 0.44, 7.02, 0xe6e6cf);
  for (let i = -9; i < -1; i++) {
    b.box(i, 6, 0, 0.13, 1.66, 6.98, 0xf4f4de);
    b.box(i, 4, 0, 0.54, 0.56, 6.86, 0x192838);
  }
  b.disc(-6, 9, 0, 0.18, 4.5, 0xeee5d5);
  b.box(-6, 10, 0, 0.19, 0.21, 4, 0xffffff);
  b.ball(-4.5, 7.84, 1.3, 0.87, 0.94, 0.87, 0xf5edd3, 28);
  for (const z of [-2.82, 2.82]) {
    b.beam([12, 2, z], [14, 8, z], 0.45, 0xffbb32);
    b.beam([9, 2, z], [14, 8, z], 0.26, 0xffad32);
    b.box(4, 3, z, 8, 0.17, 0.17, 0x82909b);
  }
  b.box(14, 8, 0, 0.58, 0.57, 6, 0xffaf25);
  b.flush();
  sign(deck, 'VOYAGER    07', 9, 0.95, [3, 1.39, 3.76], 0);
  return deck;
}
export function create(ctx, s) {
  const { scene, settings } = ctx;
  const air = outside(ctx, { radius: 0, density: 0.0022, style: 0.39, heading: -2.1 });
  const horizon = ocean(ctx, air, { roughness: 0.64 });
  const vessel = mothership(ctx);
  const sub = vehicle(ctx),
    benthic = seabed(ctx),
    fauna = life(ctx),
    under = below(ctx);
  const fill = new T.DirectionalLight(0x84ddff, 1.9);
  fill.position.set(-1, 5, -6);
  scene.add(fill);
  const amber = new T.PointLight(0xff8531, 14, 8, 1.6);
  amber.position.set(7.9, 1, -3.2);
  scene.add(amber);
  let power = s.beam / 100;
  function camera(s, m) {
    const sway = Math.sin(0.16 * s.t) * (s.tour ? 0.32 : 0.09);
    if (m.surface && s.view === 0) return pose([11, 4.3, 16.68], [-0.2, 1.4, 0], 37);
    switch (s.view) {
      case 1: {
        const heading = 0.106 + 0.043 * Math.sin(s.t * 0.29) + 0.126 * Math.cos(s.t * 0.186);
        const aim = (r) => [m.x + r * Math.cos(heading), m.y + 0.36, m.z - r * Math.sin(heading)];
        const at = aim(12.6);
        at[1] -= 2.13;
        return pose(aim(3.25), at, 62);
      }
      case 2:
        return [8.21, 0.76, -3.6, 0.63 + sway, 0.129, 14.7, 43];
      case 3:
        return [...shoalCenter, 0.31 + sway, 0.045 * Math.sin(s.t * 0.3), 7.46, 42];
      case 4:
        return [1, -1, -2, 0.47 + sway, 0.978, 42, 46];
      default:
        return [m.x + 0.71, m.y - 0.22, m.z, 0.82 + sway, 0.182 + sway * 0.36, 15.48, 38];
    }
  }
  function pick(ray) {
    if (ray.intersectObject(sub.root).length) return 'view:1';
    if (ray.intersectObject(fauna.root).length) return 'view:3';
    if (ray.intersectObject(benthic.world).length) return 'view:2';
  }
  return {
    dissolve: (from, to) => from === 1 || to === 1,
    camera,
    pick,
    clip: () => [0.041, 1700],
    fit: (s, m, a) =>
      s.view === 1 || s.view === 2
        ? 1
        : s.compact
          ? Math.max(1, Math.min(1.66, 0.836 / a))
          : Math.max(1, 1.61 / a),
    limits: (s) => (s.view === 4 ? [0.31, 1.55] : [-0.35, 1.25]),
    resize: horizon.resize,
    dispose: horizon.dispose,
    frame(s, m, dt) {
      const d = 1 - Math.exp(-m.depth / 470);
      vessel.visible = horizon.object.visible = air.sky.visible = m.surface;
      vessel.rotation.z = Math.sin(s.t * 0.74) * 0.018;
      vessel.position.y = Math.cos(s.t * 0.83) * 0.22;
      if (m.surface) {
        air.update(s.t, 0);
        scene.fog.density = 0.004;
        air.rim.color.set(0x8bc7ff);
      } else {
        scene.fog.density = s.view === 4 ? 0.022 : 0.026 + d * 0.013;
        scene.fog.color.set(0x0b5365).lerp(new T.Color(0x052136), d);
        scene.environmentIntensity = 0.19;
        air.sun.intensity = 0.8;
        air.sun.color.set(0x8cceff);
        air.rim.intensity = 1.12;
        air.rim.color.set(0xefe7e2);
        air.ambient.color.set(0x44b0d4);
        air.ambient.intensity = 0.85;
        settings.exposure = 1.07;
        settings.bloom = 0.31;
      }
      power = mix(
        power,
        s.beam / 100,
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 1 - Math.exp(-7 * dt),
      );
      if (Math.abs(power - s.beam / 100) < 0.002) power = s.beam / 100;
      fill.intensity = m.surface ? 0.44 : 1.89;
      amber.position.y = 1 - m.offset;
      amber.intensity = 14 + Math.sin(s.t * 2.3) * 1.87;
      sub.frame(s, m, power);
      benthic.frame(s, m);
      under(s, m);
      fauna.update(s, m);
      return power !== s.beam / 100;
    },
    labels(s, m) {
      if (m.depth < 3240) return [];
      if (s.view === 2)
        return [
          {
            id: 'vent',
            at: [8, 0.95, -3.4],
            cmd: 'sample:1',
            name: '喷口 02',
            sub: m.smoke.toFixed(0) + ' °C',
            tone: 'gold',
          },
        ];
      if (s.view === 4)
        return [
          { id: 'channel', name: '热液区', at: [8, 1, -3.6], cmd: 'view:2' },
          { id: 'animals', name: '生物群落', at: shoalCenter, cmd: 'view:3' },
        ];
      return [];
    },
  };
}

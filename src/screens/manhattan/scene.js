/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { clamp } from '../../shared/voyage/math.js';
import { mapControls } from '../../shared/atlas/control.js';
import { skyline } from './skyline.js';
import { estuary } from './weather.js';
import { streets } from './streets.js';
import { landmarks } from './landmarks.js';
import { routes } from './routes.js';
import { crossings } from './traffic.js';
import { freedomTower } from './geography.js';

const poses = [
  [3.18, 1.07, 4.19, 1.179, 0.312, 16.35, 41.8],
  [-6.245, 2.42, -1.48, -0.665, 0.266, 10.05, 41.4],
  [6.34, 0.862, 5.38, 1.019, 0.221, 9.26, 42.5],
  [9.19, 0.79, 2.16, 2.07, 0.409, 17.32, 40],
  [1.682, 0.23, -1.384, 0.06, 1.502, 35.3, 39.3],
];
export function create(ctx, city) {
  Object.assign(ctx.settings, {
    bloom: 0.36,
    threshold: 0.52,
    ao: 0.92,
    exposure: 0.94,
    vignette: 0.98,
    grain: 0.61,
  });
  const uniforms = {};
  for (const k of [
    'clock',
    'traffic',
    'daylight',
    'sun',
    'mirrorOn',
    'layer',
    'load',
    'focusBridge',
    'selected',
    'hovered',
  ])
    uniforms[k] = { value: -1 };
  uniforms.focus = { value: new T.Vector3() };
  uniforms.pressure = { value: new T.Vector3() };
  const reflect = estuary(ctx, uniforms);
  const asphalt = streets(ctx, city, uniforms);
  const pick = skyline(ctx, city, uniforms);
  landmarks(ctx, city, uniforms);
  const trace = routes(ctx, uniforms);
  const map = mapControls(ctx, [-11, 13, -17, 11], (ray) => {
    const b = ray && pick(ray);
    uniforms.hovered.value = b?.index ?? -1;
    return b
      ? `${b.id === freedomTower ? '世贸中心一号楼' : '#' + b.id}　${b.height.toFixed(1)} m`
      : '';
  });
  return {
    transition: 1.87,
    limits: () => [0.151, 1.555],
    fit: (s, m, a) => (a < 0.85 ? 1.29 : a < 1.19 ? 1.12 : 1),
    clip: () => [0.024, 162],
    reset: map.reset,
    dispose: map.dispose,
    drag: map.drag,
    camera(s) {
      const pose = poses[s.view].slice();
      if (s.focused) {
        const b = city.buildings[s.selected];
        const h = b.height / 100;
        pose.splice(
          0,
          7,
          b.x,
          Math.max(0.095, h * 0.56),
          b.z,
          0.528,
          0.427,
          clamp(3.9 + h * 1.392, 3.9, 12),
          39.42,
        );
      }
      if (s.crossing >= 0) {
        const b = crossings[s.crossing];
        pose[0] = b.mid[0];
        pose[2] = b.mid[1];
      }
      if (s.view !== 4) pose[3] += 0.138 * Math.sin(s.t * 0.132);
      return map.apply(pose);
    },
    constrain(p) {
      p[0] = clamp(p[0], -13.9, 25.4);
      p[2] = clamp(p[2], -24.9, 19.5);
      p[5] = clamp(p[5], 1.4, 44);
      p[1] = Math.max(0.16, p[1]);
    },
    frame(s, m, dt, pose) {
      uniforms.focus.value.fromArray(pose);
      uniforms.pressure.value.fromArray(m.bridges.map((b) => b.pressure));
      uniforms.clock.value = s.t;
      uniforms.traffic.value = m.traffic;
      uniforms.sun.value = uniforms.daylight.value = m.sun;
      uniforms.layer.value = s.layer;
      uniforms.load.value = m.load;
      uniforms.selected.value = s.marked ? s.selected : -1;
      uniforms.focusBridge.value = s.crossing;
      trace(s);
      asphalt.visible = s.vehicles;
      reflect(pose);
      map.frame(pose, s);
    },
    pick(ray) {
      const b = pick(ray);
      return b ? 'building:' + b.index : 'clear';
    },
    labels(s, m) {
      const b = city.buildings[s.selected],
        items = [];
      if (s.marked)
        items.push({
          id: 'building',
          name: b.id === freedomTower ? '世贸中心一号楼' : '#' + b.id,
          sub: b.height.toFixed(1) + ' m',
          at: [b.x, b.height / 100 + 0.06, b.z],
          tone: 'gold',
          cmd: 'focus',
        });
      if (!s.labels) return items;
      if (!s.marked || b.id !== freedomTower)
        items.push({ id: 'wtc', name: '世贸中心一号楼', at: [-6.905, 5.415, -2.23], cmd: 'aim:1' });
      for (const [i, bridge] of crossings.entries()) {
        items.push({
          id: 'crossing' + i,
          name: bridge.name,
          at: [bridge.mid[0], 0.63, bridge.mid[1]],
          cmd: 'crossing:' + i,
          tone: i === s.crossing ? 'gold' : '',
          sub: m.bridges[i].speed + ' km/h',
        });
      }
      return items;
    },
  };
}

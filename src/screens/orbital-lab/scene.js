/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount } from '../../shared/voyage/fabric.js';
import { planet } from '../../shared/voyage/planet.js';
import { lightField, keyLight, stars } from '../../shared/voyage/atmosphere.js';
import { mix, pose } from '../../shared/voyage/math.js';
import { truss } from './arrays.js';
import { station, vehicle } from './station.js';
import { lab, experiments } from './lab.js';
export function create(ctx, s) {
  const { scene, settings, cam } = ctx;
  scene.background = new T.Color(0x020714);
  const space = mount(scene),
    planetEarth = planet(ctx, 637);
  planetEarth.world.position.y = -678;
  planetEarth.uniforms.grid.value = 0;
  planetEarth.uniforms.thickness.value = 15.8;
  stars(scene, 3600, 864);
  lightField(scene);
  const sun = keyLight(ctx, {
    pos: [-34, 37, 36],
    radius: 29,
    normalBias: 0.021,
    color: 0xffecc8,
    strength: 3.12,
  });
  const rim = new T.DirectionalLight(0x9fccff, 1.66);
  rim.position.set(-5, -15, -17);
  const fill = new T.HemisphereLight(0xa1b4cc, 0x4671ad, 0.55);
  scene.add(rim, fill);
  const base = station(ctx),
    ship = vehicle(ctx),
    array = truss(ctx, space);
  const cabin = lab(ctx);
  const cabinLight = new T.PointLight(0xffeebe, 1.24, 4, 1.56);
  scene.add(cabinLight);
  const dir = planetEarth.uniforms.lamp.value;
  let light = s.override === 2 ? 0 : 1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function camera(s, m) {
    const drift = 0.08 * Math.sin(s.t * 0.134);
    if (s.view === 1) return [0, -2, 1, -0.38 + s.t * 0.037, 0.23 + drift, 83, 36];
    if (s.view === 2) return [12.34, 0, 0.3, 0.48 + drift, 0.391, 33.4, 37];
    if (s.view === 3)
      return [
        m.dx * 0.5,
        m.dy * 0.5,
        9.37 + m.distance * 0.5,
        1.25 + drift,
        0.209,
        14.36 + m.distance * 1.47,
        36,
      ];
    if (s.view === 4) {
      if (s.experiment < 0)
        return pose([0.047 * Math.sin(s.t * 0.39), 0.039, 2.268 + drift], [0, 0, 0], 75);
      const [, , d, z] = experiments[s.experiment];
      return pose([-0.27 * d, 0.073, z + 0.39], [d * 0.94, 0.048, z], 56);
    }
    return [1.12, -0.78, 1.37, 0.59 + drift, 0.407 + drift * 0.32, 68.4, 39];
  }
  return {
    camera,
    dissolve: (from, to) => from === 4 || to === 4,
    transition: 1.93,
    fit: (s, m, a) =>
      s.view === 4 ? 1 : s.compact ? Math.max(1, 0.87 / a) : Math.max(0.97, 1.62 / a),
    limits: (s) => (s.view === 4 ? [-0.42, 0.48] : [-0.95, 1.53]),
    clip: (s, m, p) => (s.view === 4 ? [0.011, 1800] : [Math.min(0.094, p[5] * 0.0021), 1800]),
    pick(ray, s) {
      if (s.view === 4) return 'exp:-1';
      if (ray.intersectObject(ship.root).length) return 'view:3';
      if (ray.intersectObject(array.group).length) return 'view:2';
      if (ray.intersectObject(base.root).length) return 'view:4';
    },
    frame(s, m, dt) {
      const inner = s.view === 4;
      // In the laboratory use local lamps in place of the unattenuated sun.
      cabin.root.visible = inner;
      space.visible = base.root.visible = ship.root.visible = planetEarth.world.visible = !inner;
      light = mix(light, m.sunlight, reduced.matches ? 1 : 1 - Math.exp(-dt * 2.9));
      if (Math.abs(light - m.sunlight) < 0.001) light = m.sunlight;
      sun.intensity = inner ? 0.32 : light * 3.87;
      dir.set(-0.62, Math.cos(m.axis), Math.sin(m.axis)).normalize();
      sun.position.copy(dir).multiplyScalar(54);
      sun.castShadow = !inner;
      rim.intensity = inner ? 0.17 : 0.71 + 0.91 * light;
      fill.intensity = inner ? 1.13 : 0.44;
      scene.environmentIntensity = inner ? 0.4 : 0.181 + 0.108 * light;
      cabinLight.intensity = inner ? 1.31 : 0;
      cabinLight.position.copy(cam.position).add(new T.Vector3(0, 0.28, -0.56));
      planetEarth.update(s.t, m.lat, m.lon);
      planetEarth.uniforms.nightMix.value = 1 - light;
      settings.exposure = inner ? 0.87 : mix(1.16, 0.86, light);
      settings.bloom = inner ? 0.22 : 0.19 + (1 - light) * 0.24;
      settings.ao = inner ? 0.71 : 1.14;
      if (inner) cabin.update(s.t);
      else {
        array.update(m, dir);
        base.update(s.t);
        ship.update(m);
      }
      return light !== m.sunlight;
    },
    labels(s, m) {
      if (s.view === 1)
        return [
          { id: 'wings', name: '太阳翼', cmd: 'view:2', at: [14, 1, 0] },
          { id: 'science', name: '实验舱', cmd: 'view:4', at: [0, 1, 3], tone: 'gold' },
        ];
      if (s.view === 4 && s.experiment < 0)
        return experiments.map(([name, key, d, z], i) => ({
          id: key,
          name,
          at: [d * 0.76, -0.23, z],
          cmd: 'exp:' + i,
        }));
      return [];
    },
  };
}

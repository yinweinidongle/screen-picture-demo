/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { outside } from '../../shared/voyage/atmosphere.js';
import { ocean } from '../../shared/voyage/sea.js';
import { mount, trace, mesh } from '../../shared/voyage/fabric.js';
import { mod, mix, pose, tau, smooth } from '../../shared/voyage/math.js';
import { blocks, table, transport, crane, cranes } from './voyage.js';
import { makeBoxes, vessel, yard, tugboat } from './vessel.js';
import { terminal, pier } from './terminal.js';
export function create(ctx, s) {
  const sky = outside(ctx, {
    heading: -1.986,
    density: 0.00069,
    radius: 174,
    center: [0, 16, -25],
  });
  const water = ocean(ctx, sky, { port: true, roughness: 0.39 });
  const boxes = makeBoxes(ctx),
    ship = vessel(ctx, boxes),
    stacks = yard(ctx, boxes),
    lights = pier(ctx);
  const machines = terminal(ctx, boxes),
    tug = tugboat(ctx);
  let dark = s.night ? 1 : 0;
  const route = mount(ctx.scene);
  const lane = Array.from({ length: 190 }, (_, i) => {
    const q = transport(43 + (32 * i) / 189);
    return [q.x, table + 0.13, q.z];
  });
  const guide = trace(route, lane, 0x24fff3, 1);
  const hot = mount(ctx.scene);
  const cells = ctx.fabric.batch(hot, false);
  const tint = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  for (const zone of blocks) {
    const len = zone.rows.length;
    const min = Math.min(...zone.rows.map((r) => r[0])),
      max = Math.max(...zone.rows.map((r) => r[0]));
    cells.box(
      (max + min) / 2,
      20.3,
      zone.rows[len - 1][1] < -150 ? -224.5 : -86.5,
      max - min + 2.8,
      0.4,
      len > 65 ? 129 : 77,
      [
        tint,
        zone.filled / zone.slots > 0.8
          ? 0xff692a
          : zone.filled / zone.slots > 0.62
            ? 0xffcf4d
            : 0x29e6cb,
      ],
    );
  }
  const shapes = cells.flush();
  const birds = new T.BufferGeometry();
  const coords = new Float32Array(18 * 9);
  birds.setAttribute('position', new T.BufferAttribute(coords, 3));
  const flock = mesh(
    ctx.scene,
    birds,
    new T.MeshBasicMaterial({ color: 0x172328, side: T.DoubleSide }),
    0,
    0,
    0,
    false,
  );
  flock.frustumCulled = false;
  const pick = (ray, state) => {
    if (ray.intersectObject(machines.cargo).length) return 'view:2';
    if (ray.intersectObject(machines.truck).length) return 'view:3';
    if (ray.intersectObject(ship.ship).length) return 'view:1';
    if (ray.intersectObject(machines.quay).length) return 'view:2';
    if (state.view === 4 && hot.visible) {
      const hit = ray.intersectObjects(shapes)[0];
      if (hit) return 'zone:' + hit.instanceId;
    }
    if (ray.intersectObjects(stacks).length) return 'view:4';
  };
  function camera(s, m, aspect) {
    const drift = s.tour ? Math.sin(s.t * 0.26) : Math.sin(s.t * 0.096) * 0.28;
    const { x, y, z, yaw } = m.cargo,
      a = m.agv;
    switch (s.view) {
      case 1:
        return pose([162 + drift * 18, 28 + drift * 8, 118 + drift * 38], [27, 18, 25], 40);
      case 2: {
        if (s.crane !== 1) {
          const unit = crane(mod(m.t + (s.crane === 0 ? 36 : 81), 116));
          return [cranes[s.crane], unit.y + 1.7, unit.z, 1.5, 0.29, 38, 44];
        }
        const turn = smooth(28, 38, m.t) - smooth(104, 116, m.t);
        const yard = smooth(56, 66, m.t) - smooth(105, 116, m.t);
        return [
          x,
          y + 1.55,
          z,
          0.62 * (1 - smooth(12, 18, m.t)) +
            1.19 * smooth(32, 37, m.t) +
            drift * 0.08 -
            yard * 1.2 -
            smooth(87, 96, m.t) * 1.55,
          0.345 -
            0.23 * turn +
            yard * (0.48 - 0.4 * smooth(75, 82, m.t) + 0.36 * smooth(101, 107, m.t)) -
            0.18 * (smooth(11, 16, m.t) - smooth(27, 32, m.t)),
          31.8 - yard * 4,
          46,
        ];
      }
      case 3: {
        const turn = smooth(56, 66, m.t) - smooth(105, 116, m.t);
        return [
          a.x,
          table + 2.2,
          a.z,
          1.22 - turn * 1.26 + drift * 0.085,
          0.148 + turn * 0.18,
          26.1,
          47,
        ];
      }
      case 4: {
        if (s.zone >= 0) {
          const block = blocks[s.zone];
          const [x0, z0] = block.rows[0],
            [x1, z1] = block.rows.at(-1);
          return [(x0 + x1) / 2, 11, (z0 + z1) / 2, -0.53, 1.15, s.zone < 16 ? 176 : 235, 43];
        }
        return [0, 6, -141, 0.08 + drift * 0.09, 1.23, 546, 40];
      }
      default:
        return [10, 29, 23, 0.88 + drift * 0.082, 0.149 + drift * 0.048, 329 + drift * 6, 36];
    }
  }
  return {
    dissolve: (from, to) =>
      (from === 4 && (to === 2 || to === 3)) || (to === 4 && (from === 2 || from === 3)),
    camera,
    pick,
    clip: (s, _m, p) => [Math.max(0.15, p[5] * 0.002), 2800],
    limits: (s) => [s.view === 1 ? -0.025 : 0.07, 1.49],
    resize: water.resize,
    dispose: water.dispose,
    frame(s, m, dt, pose) {
      ctx.clearance.value = s.view === 2 || s.view === 3 ? pose[5] - 0.48 : 0;
      dark = mix(
        dark,
        +s.night,
        matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 1 - Math.exp(-dt * 2.96),
      );
      if (Math.abs(dark - +s.night) < 0.001) dark = +s.night;
      sky.update(s.t, dark);
      ctx.scene.fog.density = s.view === 4 ? 0.00037 : 0.00069;
      lights.material.uniforms.power.value = 0.55 + dark * 2;
      ship.light.material.uniforms.power.value = 1 + dark * 2;
      machines.frame(m, s.t, dark);
      lights.userData.city.value = dark;
      const progress = mod(s.t * 0.018 - 0.05, tau);
      const angle = progress * 0.84;
      tug.position.set(
        236 * Math.sin(progress),
        0.18 * Math.sin(s.t * 1.64),
        187 - 91 * Math.cos(progress),
      );
      const dir = Math.atan2(91 * Math.sin(progress), 236 * Math.cos(progress));
      tug.rotation.set(0.025 * Math.cos(s.t * 1.77), -dir, 0.012 * Math.sin(s.t * 1.08), 'YXZ');
      water.wake.set(tug.position.x, tug.position.z, Math.cos(dir), Math.sin(dir));
      for (let i = 0; i < 18; i++) {
        const x = mod(160 - i * 3 - s.t * 3.7, 484) - 302;
        const y = 48 + 8 * Math.cos(i * 7) + 3 * Math.sin(i + angle * 9),
          z = 137 + 7 * Math.sin(i * 5.6);
        const flap = 0.74 * Math.cos(s.t * 5.3 + i);
        coords.set([x, y + flap, z - 1.14, x - 0.64, y, z, x + 0.31, y, z + 0.02], i * 9);
        if (i % 2 === 0)
          coords.set([x, y + flap, z - 1.14, x - 0.48, y, z, x, y + flap, z + 1.14], i * 9);
      }
      birds.attributes.position.needsUpdate = true;
      guide.visible = s.view === 3 || s.view === 4;
      hot.visible = s.view === 4 && s.heat;
      return dark !== +s.night;
    },
    labels(s, m) {
      if (s.view === 0)
        return [
          { id: 'qc', cmd: 'view:2', name: '02 岸桥', at: [0, 62, -5], sub: 'STS' },
          { id: 'ship', cmd: 'view:1', name: '远星号', at: [77, 24, 38], tone: 'gold', sub: 'B02' },
        ];
      if (s.view === 1)
        return [{ id: 's', cmd: 'view:2', name: '货物追踪', at: [0, 34, 26], sub: 'TC 9018' }];
      if (s.view === 4)
        return (s.zone < 0 ? [8, 10, 19, 24, 28] : [s.zone]).map((i) => {
          const zone = blocks[i],
            [x, z] = zone.rows[0],
            h = zone.filled / zone.slots;
          return {
            id: 'block' + i,
            cmd: 'zone:' + i,
            at: [x + 12, 23, z - 37],
            name: (i > 15 ? 'B' : 'A') + ((i % 16) + 1),
            tone: h > 0.8 ? 'gold' : '',
            sub: Math.round(100 * h) + '%',
          };
        });
      return [];
    },
  };
}

/* SPDX-License-Identifier: MIT */
import { T, metal, lit, studio, orbit, mix, color, clamp } from '../../shared/frontier/world.js';
import { park, twilight } from './park.js';
import { roller, train } from './railway.js';
import { track } from './track.js';

// Collapse rigid cart details into colour meshes. The whole cart can still
// follow its own frame. Illuminated trim retains its independently lit finish.
function combineCar(group, beacon) {
  const parts = group.children.filter((o) => o.isInstancedMesh && o.material !== beacon);
  const pos = [],
    normal = [],
    col = [],
    index = [];
  const matrix = new T.Matrix4(),
    basis = new T.Matrix3(),
    rgb = new T.Color(),
    p = new T.Vector3(),
    n = new T.Vector3();
  for (const part of parts) {
    const g = part.geometry;
    for (let k = 0; k < part.count; k++) {
      part.getMatrixAt(k, matrix);
      basis.getNormalMatrix(matrix);
      rgb.setRGB(1, 1, 1);
      if (part.instanceColor) part.getColorAt(k, rgb);
      rgb.multiply(part.material.color);
      const start = pos.length / 3;
      for (let j = 0; j < g.attributes.position.count; j++) {
        p.fromBufferAttribute(g.attributes.position, j).applyMatrix4(matrix);
        n.fromBufferAttribute(g.attributes.normal, j).applyMatrix3(basis).normalize();
        pos.push(p.x, p.y, p.z);
        normal.push(n.x, n.y, n.z);
        col.push(rgb.r, rgb.g, rgb.b);
      }
      if (g.index) for (const ix of g.index.array) index.push(start + ix);
      else for (let j = 0; j < g.attributes.position.count; j++) index.push(start + j);
    }
    group.remove(part);
    part.dispose();
  }
  const g = new T.BufferGeometry();
  for (const [name, arr] of Object.entries({ position: pos, normal, color: col }))
    g.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  g.setIndex(index);
  group.add(new T.Mesh(g, metal(0xffffff, 0.22, 0.46, { vertexColors: true })));
}

export function create(ctx, s) {
  const { scene, cam } = ctx;
  Object.assign(ctx.settings, {
    ao: 0.62,
    bloom: 0.265,
    threshold: 1.09,
    exposure: 0.93,
    vignette: 0.64,
    grain: 0.81,
  });
  const sky = twilight(ctx);
  const { fill, main, back } = studio(ctx, {
    sky: 0xffedd8,
    ground: 0xce91a0,
    key: 0xffc597,
    rim: 0xffb66b,
    power: 1.255,
    intensity: 1.875,
    edge: 3.6,
    env: 0.284,
  });
  const fittings = {
    steel: metal(0x254059, 0.341, 0.486),
    ink: metal(0x11263b, 0.37, 0.42),
    orange: metal(0xf23c0b, 0.316, 0.415),
    lemon: metal(0xffd351, 0.265, 0.401),
    white: metal(0xffefd3, 0.315, 0.423),
    sleeper: metal(0x68372d, 0.36, 0.51),
    concrete: metal(0x8f7779, 0.072, 0.81),
    beacon: lit(0xffde89, 1.38),
    railLight: lit(0xffb13e, 1.94),
    pink: lit(0xff5b53, 1.26),
  };
  const wheel = park(ctx, fittings);
  roller(ctx, fittings);
  const move = train(ctx, fittings, combineCar);
  const dusk = color(0xa15651),
    indigo = color(0x181e43);
  scene.fog = new T.FogExp2(dusk, 0.00416);
  let fade = s.night ? 1 : 0;
  const firstPerson = (i) => i === 1 || i === 2;
  const within = new T.Matrix4(),
    rot = new T.Quaternion();
  return {
    camera(s, m) {
      return orbit(
        [
          [-4, 19.51, -3, -0.479, 0.093, 83.47, 43.83],
          [0, 0, 0, 0, 0.15, 11.4, 65],
          [0, 0, 0, 0, 0, 3.6, 76],
          [-43, 9, -36, -0.091, 1.276, 199.9, 47],
          [41.51, 17.13, -25, 0.228, 0.013, 105.64, 38.571],
        ],
        s,
        {
          yaw: firstPerson(s.view) ? 0 : 0.067,
          pitch: firstPerson(s.view) ? 0 : 0.024,
          zoom: firstPerson(s.view) ? 0 : 0.024,
          speed: 0.129,
        },
      );
    },
    fit(s, m, a) {
      if (firstPerson(s.view)) return 1;
      if (s.view === 3) return Math.max(0.99, Math.min(3.32, (a < 1 ? 1.58 : 1.892) / a));
      return Math.max(0.96, Math.min(1.67, (a < 1 ? 0.622 : 1.37) / a));
    },
    clip: (s, m, p) => [firstPerson(s.view) ? 0.08 : 0.39, 1610],
    limits: (s) => (firstPerson(s.view) ? [-0.766, 0.908] : [0.016, 1.507]),
    dissolve: (a, b) => firstPerson(a) || firstPerson(b),
    frame(s, m, dt, p) {
      const t = s.t;
      move(m.progress);
      wheel(t);
      const night = s.night ? 1 : 0;
      fade = s.paused ? night : mix(fade, night, 1 - Math.exp(-dt * 2.79));
      if (Math.abs(fade - night) < 0.003) fade = night;
      sky.night.value = fade;
      sky.t.value = t;
      scene.fog.color.copy(dusk).lerp(indigo, fade);
      scene.fog.density = s.view === 3 ? 0.00144 : 0.00412;
      scene.environmentIntensity = mix(0.287, 0.082, fade);
      fill.intensity = mix(1.512, 0.761, fade);
      main.intensity = mix(1.983, 0.71, fade);
      back.intensity = mix(2.853, 1.78, fade);
      main.color.setHex(0xffd6ae).lerp(color(0x799dff), fade);
      back.color.setHex(0xff9866).lerp(color(0xbac9ff), fade);
      fill.color.setHex(0xffefd6).lerp(color(0x6b8cfb), fade);
      fittings.railLight.color
        .setHex(0xffb443)
        .lerp(color(0xff4412), fade)
        .multiplyScalar(1.11 + fade * 3.78);
      fittings.beacon.color.setHex(0xffde8b).multiplyScalar(1.172 + fade * 2.911);
      fittings.pink.color.setHex(0xff5791).multiplyScalar(1.05 + fade * 2.631);
      fittings.orange.emissive.setHex(0xff2f06).multiplyScalar(0.04 + 0.36 * fade);
      fittings.windows.color.setHex(0xffcc77).multiplyScalar(0.75 + fade * 1.42);
      ctx.settings.bloom = 0.211 + 0.242 * fade;
      if (firstPerson(s.view)) {
        const onBoard = s.view === 2,
          car = m.pose;
        const look = track.position(m.progress + (onBoard ? 1.751 : -3.6) / track.length);
        const distance = p[5] / (onBoard ? 3.6 : 11.4);
        const base = onBoard ? car : track.position(m.progress - 9.471 / track.length);
        const vertical = onBoard ? 2.121 : 4.376;
        const pos = base.offset(onBoard ? 1.034 : -0.94, vertical, onBoard ? 0 : 3.994);
        const aim = onBoard ? pos.clone().add(look.forward) : car.offset(1.191, 1.068);
        within.lookAt(pos, aim, look.normal);
        rot.setFromRotationMatrix(within);
        cam.position.copy(pos);
        cam.quaternion.copy(rot);
        cam.rotateY(p[3]);
        cam.rotateX(p[4] - (onBoard ? 0 : 0.15));
        cam.fov = clamp(p[6] * distance, 38, 98);
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld(true);
      }
      return Math.abs(fade - night) > 0.003;
    },
    pick(ray, s) {
      if (firstPerson(s.view)) return 'aim:0';
      let best = 5.3,
        index = -1;
      for (let i = 0; i < track.frames.length; i += 4) {
        const d = ray.ray.distanceToPoint(track.frames[i].p);
        if (d < best) {
          best = d;
          index = i;
        }
      }
      if (index >= 0) return 'jump:' + index / track.frames.length;
    },
  };
}

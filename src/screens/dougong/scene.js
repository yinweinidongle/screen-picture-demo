/* SPDX-License-Identifier: MIT */
import {
  sin,
  studio,
  mount,
  mesh,
  gradient,
  noise,
  metal,
  keyLight,
  shadowBlob,
  generate,
  orbit,
  currents,
} from '../../shared/frontier/world.js';
import { parts } from '../../shared/dimensions/parts.js';
import raw from '../../../assets/models/dougong.glb';
export function create(ctx, s) {
  const { scene, fabric } = ctx,
    library = parts(raw);
  studio(ctx, {
    intensity: 0.64,
    power: 0.91,
    edge: 1.25,
    ground: 0xf7b773,
    rim: 0xffdeb6,
    env: 0.46,
  });
  keyLight(ctx, { pos: [-6, 9, 5], color: 0xffdfba, radius: 9, strength: 2.68, normalBias: 0.011 });
  gradient(scene, 0xd0b996, 0xfff6db, [0.51, 0.47], [1, 0.92]);
  Object.assign(ctx.settings, { exposure: 1.16, bloom: 0.03, vignette: 0.35, ao: 1.54 });
  const materials = [0x71391e, 0xa45120, 0xa66836, 0xbf7b40, 0x8e4826].map((c) => {
    const mat = metal(c, 0.016, 0.56);
    mat.onBeforeCompile = (p) => {
      p.vertexShader =
        'varying vec3 timber;\n' +
        p.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntimber=position;',
        );
      p.fragmentShader =
        'varying vec3 timber;\n' +
        noise +
        p.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec3 v=timber*vec3(1.42,13.,9.);
 float f=fbm(v+.7*fbm(v*.33));float line=sin(14.*f+v.y*6.);
 diffuseColor.rgb*=.66+.72*f+.12*line+.08*sin(v.y*31.+f*6.);
 `,
        );
    };
    return mat;
  });
  const layers = generate(9, () => mount(scene)),
    builders = layers.map((g) => fabric.batch(g)),
    heights = [-2.94, -1.88, -1.39, -0.85, -0.21, 0.28, 0.9, 1.42, 1.94];
  const block = (i, name, x, z, turn = false, length = 1, dy = 0, tone = i % 5) => {
    const o = mesh(layers[i], library[name], materials[tone], x, dy, z);
    o.rotation.y = turn ? Math.PI / 2 : 0;
    o.scale.x = length;
  };
  const b = builders[0];
  b.disc(0, -0.17, 0, 0.65, 1.79, materials[0], 64);
  b.disc(0, 0.61, 0, 0.714, 0.13, materials[3], 64);
  b.hoop(0, 0.51, 0, 0.65, 0.03, materials[1], 1.57, 0, 0, 64);
  block(1, 'dou', 0, 0, true);
  block(2, 'gong', 0, 0, false);
  block(3, 'gong', 0, 0, true);
  for (const j of [-1, 1]) {
    block(4, 'dou', 0, j * 1.24, false);
    block(4, 'dou', j * 1.24, 0, true, 1, -0.54);
    block(5, 'gong', 0, j * 1.24, false, 1.37);
    block(5, 'gong', j * 1.24, 0, true, 1.36, -0.54);
    for (const k of [-1, 1]) {
      block(6, 'dou', 1.67 * k, 1.24 * j, true, 0.92);
      block(6, 'dou', 1.24 * j, 1.67 * k, false, 0.92, -0.54);
    }
    builders[7].round(0, 0, j * 1.24, 6.33, 0.49, 0.47, 0.037, materials[1]);
    builders[7].round(j * 1.24, -0.49, 0, 0.47, 0.46, 5.28, 0.041, materials[2]);
    for (let i = -4; i <= 4; i++)
      builders[7].ball(i * 0.64, 0, j * 1.48, 0.062, 0.062, 0.046, materials[3], 10);
  }
  block(4, 'dou', 0, 0, false);
  block(5, 'gong', 0, 0, false, 1.46);
  for (let i = -7; i <= 7; i++) {
    const y = i * i * 0.006;
    builders[8].round(
      i * 0.43,
      y,
      0,
      0.29,
      0.27,
      5.21,
      0.031,
      materials[((i + 18) % 3) + 1],
      -0.05,
    );
    for (const j of [-1, 1])
      builders[8].round(
        i * 0.43,
        y + 0.17 + j * 0.123,
        j * 2.43,
        0.31,
        0.15,
        0.48,
        0.024,
        materials[0],
        -0.05,
      );
  }
  builders.forEach((b) => b.flush());
  shadowBlob(scene, 0, -4, 0, 5, 5, 0.53, 0x401900);
  const flow = currents(
    scene,
    [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => [
        [i * 1.7, 2.43, j * 1.38],
        [i * 1.67, 0.55, j * 1.4],
        [i * 0.22, -0.16, j * 1.42],
        [i * 0.26, -1, j * 0.35],
        [0, -2.3, 0],
        [0, -3.75, 0.67],
      ]),
    ),
    { tint: 0xff4617, radius: 0.056, width: 4, glow: 5 },
  );
  let first = true;
  return {
    camera(s) {
      const p = orbit(
        [
          [0, -0.4, 0, 0.69, 0.26, 14.7, 39],
          [0, 0, 0, -0.64, -0.54, 12.74, 40],
          [0, -1.14, 0, 0.39, 0.51, 6.49, 40],
          [0, -0.25, 0, 0.86, 0.22, 18.1, 42],
          [0, -0.14, 0, 0, 0, 13.5, 41],
        ],
        s,
        { yaw: s.view === 4 ? 0 : 0.1 },
      );
      if (s.view !== 3) p[5] += s.gap * 0.049;
      return p;
    },
    frame(s, m, dt) {
      let moving = false;
      layers.forEach((g, i) => {
        const y = heights[i] + (i - 4) * 0.0065 * s.gap + (i >= s.course ? 6 : 0);
        g.position.y += (y - g.position.y) * (first || s.paused ? 1 : 1 - Math.exp(-dt * 7));
        g.visible = i < s.course || y - g.position.y > 4;
        moving ||= Math.abs(y - g.position.y) > 0.001;
      });
      first = false;
      flow.obj.visible = s.stress && s.course === 9;
      flow.obj.scale.y = 1 + s.gap * 0.008;
      flow.u.alpha.value = s.load / 100;
      flow.tick(s.t);
      materials.forEach((m, i) => {
        m.emissive.set(0xe84913);
        m.emissiveIntensity = s.stress ? s.load * 0.005 * (5 - i) : 0;
      });
      return moving;
    },
  };
}

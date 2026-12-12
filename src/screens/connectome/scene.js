/* SPDX-License-Identifier: MIT */
import {
  T,
  mount,
  mesh,
  seed,
  tau,
  sin,
  cos,
  shade,
  lightBlend,
  attr,
  uniforms,
  generate,
  glints,
  moteField,
  orbit,
  color,
  sceneQuad,
  V,
} from '../../shared/frontier/world.js';
import { zones, links } from './network.js';
// Interleave all static fibre fragments in a single upload. A 21-texel table
// carries the shortest-path depth and travel direction of each active bundle.
function fibres(ctx, group, u) {
  const pos = [],
    data = [],
    rgb = [],
    random = seed(561),
    cheap = ctx.cheap || ctx.embedded || matchMedia('(pointer:coarse)').matches;
  const wave = () => random() - 0.5;
  const bead = [],
    dots = [];
  function emit(p, level, tone, cid, r, order) {
    pos.push(...p);
    data.push(level, cid, r, order);
    rgb.push(...tone);
  }
  function line(points, tint, type, alpha, steps = 26) {
    const curve = new T.CatmullRomCurve3(points.map(V), false, 'catmullrom', 0.41);
    const colorV = color(tint).toArray(),
      a = random();
    let from = points[0];
    for (let j = 1; j <= steps; j++) {
      const p = curve.getPoint(j / steps).toArray();
      emit(from, (j - 1) / steps, colorV, type, alpha, a);
      emit(p, j / steps, colorV, type, alpha, a);
      from = p;
    }
  }
  const lobes = [];
  for (const h of [-1, 1]) {
    lobes.push(
      [4.35 * h, 0.04, -0.06, 0.96, 1.57, 1.3, 0x66bfff, 0.21],
      [3.47 * h, 0.1, -0.15, 0.64, 1.27, 0.93, 0x8d83fd, 0.27],
      [1.7 * h, 0.5, 0, 1.68, 1.65, 1.21, 0xad7af7, 0.68],
      [0.97 * h, 1.33, 0.03, 0.98, 1.18, 0.95, 0xfc9ceb, 0.24],
      [1.34 * h, -1, 0.41, 1.05, 1.02, 1.21, 0x75e9dd, 0.29],
      [0.62 * h, -1.26, -0.17, 0.77, 0.98, 0.96, 0x809adf, 0.2],
      [0.84 * h, 0.73, 0.82, 0.48, 1.25, 0.68, 0xffb48c, 0.16],
    );
  }
  lobes.push(
    [0, 0.21, 0, 1.67, 0.84, 1.36, 0xe0a7ff, 0.49],
    [0, 1.17, -0.32, 1.58, 0.88, 0.95, 0xd18fff, 0.32],
  );
  for (const [x, y, z, w, h, d, tint, weight] of lobes) {
    const shell = (a, b, r) => {
      const k = x >= 0 ? 1 : -1;
      return [
        x + (cos(a) * sin(b) * w + 0.1 * sin(3 * b)) * r + 0.18 * (b - 1.57) * k,
        y + h * cos(b) * r + 0.11 * cos(2 * a) * sin(b),
        z + d * sin(a) * sin(b) * r + 0.075 * sin(a * 5 + b * 2),
      ];
    };
    for (let i = 0; i < Math.ceil(weight * (cheap ? 550 : 864)); i++) {
      const a = random() * tau,
        s = random() * 0.82 + 0.07,
        v = random(),
        b0 = wave() * 0.67,
        drift = wave() * 1.4;
      const r = random() ** 0.24;
      const pts = generate(7, (k) => {
        const b = 0.06 + Math.min(1, Math.max(0, s + (k - 3) * 0.12)) * 3;
        return shell(
          a + k * 0.07 * drift + 0.16 * cos(b * 3) + 0.045 * wave(),
          b,
          r + 0.027 * wave(),
        );
      });
      line(pts, tint, -1, 0.017 + v * v * 0.072, 18);
      if (i % 3 === 0)
        line(
          pts
            .slice(0, 3)
            .concat([shell(a + b0, 0.62 + 2.18 * s, r * 0.74), shell(a + b0 * 1.4, 2.64, 0.24)]),
          tint,
          -1,
          0.045,
          11,
        );
      if (i % 4 === 0) bead.push([...pts[2], 0.029 + v ** 6 * 0.26, tint]);
    }
    for (let k = 0; k < weight * 2130; k++) {
      const p = shell(random() * tau, Math.acos(wave() * 2), 0.953 + 0.06 * random());
      dots.push([...p, 0.012 + random() ** 2 * 0.072, tint]);
    }
  }
  links.forEach(([a, b], idx) => {
    const begin = zones[a][2],
      end = zones[b][2];
    for (let j = 0; j < (cheap ? 34 : 61); j++) {
      const skew = wave(),
        high = wave(),
        wavelet = random();
      const pts = generate(8, (i) => {
        const t = i / 7,
          r = sin(t * Math.PI),
          l = wavelet * 2 + 4 * t;
        return begin.map(
          (x, k) =>
            x +
            (end[k] - x) * t +
            (0.12 + r * 0.12) * wave() +
            r *
              [
                skew * 0.67,
                high * 0.92 + 0.55 * sin(idx * 4),
                0.33 * cos(l) + 0.43 * Math.cos(idx * 0.6),
              ][k],
        );
      });
      line(pts, zones[a][3], idx, 0.036 + random() ** 2 * 0.18, 24);
      if (j % 2 === 0) bead.push([...pts[4], 0.036 + random() * 0.142, zones[b][3]]);
    }
  });
  // Interhemispheric commissures and an optic chiasm fan into each side.
  for (let k = 0; k < (cheap ? 630 : 1130); k++) {
    const h = k % 2 ? 1 : -1,
      j = wave() * 1.88,
      a = wave(),
      t = wave();
    line(
      [
        [h * (4.95 + j * 0.13), j * 0.87, a * 1.54],
        [h * 4.01, 1.39 * j, t * 1.2],
        [h * 3.08, j * 0.54, 0.07 + a * 0.8],
        [h * 2.46, -j * 0.48 + a * 0.28, 0.15 + t * 0.77],
        [h * 1.54, 1.26 - j * 0.79, a * 1.37],
        [0, 0.58 - 0.59 * j, t * 2.1],
        [-h * 0.98, 0.51 + 1.2 * j, 0.26 + 1.41 * t],
      ],
      k % 5 ? 0x967cf1 : 0x8aebfc,
      -1,
      0.013 + random() * 0.025,
      31,
    );
  }
  const g = attr(
    attr(attr(new T.BufferGeometry(), 'position', pos, 3), 'fiber', data, 4),
    'pigment',
    rgb,
    3,
  );
  const mat = shade(
    u,
    `attribute vec4 fiber;attribute vec3 pigment;
 uniform sampler2D route;uniform float clock,layers,quiet,pulse,cutaway,density;
 varying vec3 tint;varying float along;
 void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
  vec2 entry=texture2D(route,vec2((max(0.,fiber.y)+.5)/21.,.5)).rg;
  float dir=entry.g>=.5?fiber.x:1.-fiber.x;
  float stepIndex=floor(entry.r*255.+.5);
  float live=step(-.1,fiber.y)*step(stepIndex,layers);
  float pass=pow(fract(dir*.62+stepIndex*.62-clock*.47+fiber.w*.12),7.);
  vec3 ramp=mix(vec3(1.,.52,.16),vec3(.71,.24,.88),stepIndex/5.);
  vec3 ink=pigment*(.27+.68*sin(fiber.x*3.14))*quiet;
  vec3 energy=mix(ramp,vec3(1.,.94,.68),pass);
  float slice=1.-cutaway*smoothstep(.05,.66,position.z);
  tint=(ink+energy*live*(.61+pulse*pass*3.56))*fiber.z*slice*density;
  tint*=.34+.66*smoothstep(.05,3.,-mv.z);along=dir;
 }`,
    `varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`,
    lightBlend,
  );
  const tracks = new T.LineSegments(g, mat);
  group.add(tracks);
  tracks.renderOrder = 3;
  const lights = glints(group, bead, ctx.pixels, 0.76),
    membrane = glints(group, dots, ctx.pixels, 0.48);
  return { lights, membrane };
}
export function create(ctx) {
  const { scene } = ctx,
    group = mount(scene);
  Object.assign(ctx.settings, { bloom: 0.42, ao: 0, threshold: 0.58, exposure: 1.12, grain: 0.68 });
  const raw = new Uint8Array(links.length * 4),
    route = new T.DataTexture(raw, links.length, 1);
  route.needsUpdate = true;
  const u = uniforms({ route, clock: 0, layers: 3, quiet: 1, pulse: 1, cutaway: 0, density: 1 });
  sceneQuad(
    scene,
    `void main(){
 vec2 p=(st-vec2(.42,.51))*vec2(1.8,1.);float center=exp(-5.*dot(p,p));
 vec3 rgb=mix(vec3(.00069,.00065,.0032),vec3(.019,.005,.049),center);
 rgb+=vec3(.002,.006,.018)*exp(-4.*dot(p+vec2(.48,.28),p+vec2(.48,.28)));
 gl_FragColor=vec4(rgb,1.);}`,
  );
  const { lights, membrane } = fibres(ctx, group, u);
  const dust = moteField(ctx, 1950, [12, 6, 8], 0xc9a5ff, 0.037, 0.26);
  const targets = zones.map(([name, id, p, tint], i) => {
    const n = mount(group, ...p);
    const g = glints(n, [[0, 0, 0, 0.94, tint]], ctx.pixels, 1.7);
    const ball = mesh(
      n,
      new T.SphereGeometry(0.46, 10, 8),
      new T.MeshBasicMaterial({ visible: false }),
      0,
      0,
      0,
      false,
    );
    return { ball, g };
  });
  let last = -1;
  return {
    camera(s, m) {
      const [x, y, z] = m.zone[2];
      return orbit(
        [
          [0, 0.13, 0, 0.08, 0.03, 14.9, 36.8],
          [x, y, z, x < 0 ? -0.49 : 0.49, 0.16, 5.2, 39],
          [0, 0.15, 0.2, -0.1, 1.31, 14, 39],
          [0, 0.37, 0.34, 0.44, 0.16, 8.87, 35],
          [0, 0, 0, 2.71, -0.22, 13.86, 38],
        ],
        s,
        { yaw: 0.124, pitch: 0.067, zoom: 0.024 },
      );
    },
    fit(s, m, a) {
      return s.compact
        ? a < 0.94
          ? Math.min(2.53, 1.16 / a)
          : Math.max(1, 1.58 / a)
        : Math.max(0.98, 1.72 / a);
    },
    pick(ray) {
      const hit = ray.intersectObjects(
        targets.map((p) => p.ball),
        false,
      )[0];
      if (hit) return 'focus:' + targets.findIndex((o) => o.ball === hit.object);
    },
    frame(s, m) {
      if (last !== s.focus) {
        m.edges.forEach(([k, dir], i) => raw.set([k, dir > 0 ? 255 : 0, 0, 255], 4 * i));
        route.needsUpdate = true;
        last = s.focus;
      }
      u.clock.value = s.t;
      u.density.value = (ctx.cheap || ctx.embedded ? 1 : 0.64) * (s.compact ? 0.56 : 0.84);
      u.layers.value = s.steps;
      u.quiet.value = s.isolate ? 0.084 : 0.88;
      u.cutaway.value = s.view === 3 ? 0.88 : 0;
      lights.material.uniforms.power.value = s.isolate ? 0.12 : s.compact ? 0.24 : 0.52;
      membrane.material.uniforms.power.value = s.isolate ? 0.042 : s.compact ? 0.14 : 0.29;
      targets.forEach(({ g }, i) => {
        g.visible = m.tiers[i] <= s.steps;
        g.material.uniforms.power.value = i === s.focus ? 3.6 + 1.24 * sin(s.t * 3) : 0.73;
      });
      dust(s.t);
    },
    labels(s, m) {
      return s.labels
        ? [s.focus, ...m.order.filter((q) => m.tiers[q] === s.steps)].slice(0, 3).map((i) => ({
            at: zones[i][2],
            name: zones[i][0],
            cmd: 'focus:' + i,
            id: 'p' + i,
            sub: i === s.focus ? '起点' : s.steps + ' 跳',
          }))
        : [];
    },
  };
}

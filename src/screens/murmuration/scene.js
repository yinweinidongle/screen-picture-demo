/* SPDX-License-Identifier: MIT */
import {
  T,
  sin,
  seed,
  shade,
  uniforms,
  mesh,
  orbit,
  segments3,
} from '../../shared/frontier/world.js';
import { lake } from '../../shared/dimensions/lake.js';
import { flock } from './flock.js';
export function create(ctx, s) {
  const { scene } = ctx,
    tick = lake(ctx),
    f = flock(),
    n = f.count;
  Object.assign(ctx.settings, { exposure: 0.95, bloom: 0.28, vignette: 0.68 });
  const geo = new T.InstancedBufferGeometry();
  const vertices = [];
  for (const k of [-1, 1])
    vertices.push(
      0,
      0,
      0.24,
      k * 0.55,
      0.13,
      0.11,
      k * 0.92,
      0,
      -0.15,
      0,
      0,
      -0.06,
      0,
      0,
      0.24,
      k * 0.92,
      0,
      -0.15,
      0,
      0,
      0.32,
      k * 0.13,
      0,
      -0.37,
      -k * 0.13,
      0,
      -0.37,
    );
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  const a = new T.InstancedBufferAttribute(f.p, 3),
    b = new T.InstancedBufferAttribute(f.v, 3);
  geo.setAttribute('bird', a);
  geo.setAttribute('vel', b);
  geo.instanceCount = n;
  const u = uniforms({ time: 0 });
  const birds = mesh(
    scene,
    geo,
    shade(
      u,
      `attribute vec3 bird,vel;uniform float time;varying float depth;
 void main(){vec3 dir=normalize(vel);vec3 side=normalize(cross(vec3(0.,1.,0.),dir));vec3 up=cross(dir,side);
 vec3 q=position;float phase=time*22.+float(gl_InstanceID)*1.35;
 q.y+=sin(phase)*.52*abs(q.x);q.x*=1.-.2*abs(sin(phase));
 vec3 p=bird+.115*(q.x*side+q.y*up+q.z*dir);
 vec4 mv=modelViewMatrix*vec4(p,1.);depth=-mv.z;gl_Position=projectionMatrix*mv;}`,
      `varying float depth;void main(){gl_FragColor=vec4(mix(vec3(.003,.001,.005),vec3(.19,.048,.051),smoothstep(18.,44.,depth)),1.);}`,
      { side: T.DoubleSide },
    ),
  );
  birds.frustumCulled = false;
  const edges = segments3(
    scene,
    Array.from({ length: 28 }, () => [
      [0, 0, 0],
      [0, 0, 0],
    ]),
    0xffefb9,
    0.88,
  );
  edges.frustumCulled = false;
  const ring = mesh(
    scene,
    new T.SphereGeometry(0.122, 10, 8),
    new T.MeshBasicMaterial({ color: 0xffffaa, wireframe: true }),
  );
  const reed = ctx.fabric.batch(scene, false),
    rng = seed(232);
  for (let i = 0; i < 420; i++) {
    const x = (rng() - 0.5) * 18,
      y = -2.61 + rng() * 0.86,
      z = 4 + rng() * 6;
    reed.beam([x, -4, z], [x + 0.18, y, z], 0.013, 0x180d14);
    reed.ball(x + 0.2, y, z, 0.018, 0.12, 0.024, 0x341412, 6, 0, 0, -0.18);
  }
  reed.flush();
  s.near = f.step(s, 0).length;
  s.bins = f.bins;
  const eye = new T.Vector3().fromArray(f.p);
  return {
    camera(s) {
      return orbit(
        [
          [0, 1.18, 0, 0, -0.156, 16, 44],
          [...eye.toArray(), -0.78, 0.16, 2.34, 48],
          [0, 1.27, 0, 0.31, 1.28, 21, 43],
          [...eye.toArray(), 1.1, 0.48, 2.85, 47],
          [0, 0.45, 0, -0.14, 0.01, 23, 35],
        ],
        s,
        { yaw: 0.09 },
      );
    },
    frame(s, m, dt) {
      tick(s.t);
      u.time.value = s.t;
      const nb = f.step(s, s.paused ? 0 : Math.min(0.043, dt));
      s.near = nb.length;
      s.bins = f.bins;
      a.needsUpdate = b.needsUpdate = true;
      eye.lerp(new T.Vector3().fromArray(f.p), 1 - Math.exp(-dt * 8));
      ring.visible = edges.visible = s.neighbors || s.view === 3;
      ring.position.fromArray(f.p);
      if (edges.visible) {
        const buf = edges.geometry.attributes.position;
        nb.slice(0, 28).forEach((j, i) => {
          buf.setXYZ(i * 2, ...f.p.subarray(0, 3));
          buf.setXYZ(i * 2 + 1, ...f.p.subarray(j, j + 3));
        });
        edges.geometry.setDrawRange(0, 2 * Math.min(28, nb.length));
        buf.needsUpdate = true;
      }
    },
  };
}

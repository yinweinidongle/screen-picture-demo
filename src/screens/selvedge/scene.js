/* SPDX-License-Identifier: MIT */
import {
  T,
  uniforms,
  sceneQuad,
  mesh,
  metal,
  shape,
  pose,
  clamp,
  lightField,
  V,
} from '../../shared/prism/objects.js';
import { Cloth } from './cloth.js';
import { studioMaterial, threads } from './silk.js';
export function create(ctx, s) {
  const { scene } = ctx;
  const sim = ctx.cheap ? new Cloth(40, 34) : new Cloth(56, 44);
  const U = uniforms({ base: new T.Color(), sheen: new T.Color(), heat: 0, jacquard: 0 });
  sceneQuad(
    scene,
    `void main(){
    vec2 p=(st-.5)*vec2(1.5,1.);
    float paper=.81+.13*p.y+.08*p.x;
    float shadow=exp(-30.*p.x*p.x-720.*(p.y+.36)*(p.y+.36));
    vec3 c=vec3(1.,.881,.782)*paper*(1.-shadow*.32);
    gl_FragColor=vec4(c,1.);
 }`,
  );
  const g = shape(sim.cols, sim.rows, () => [0, 0, 0], true);
  g.setAttribute('position', new T.BufferAttribute(sim.pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('strain', new T.BufferAttribute(sim.stress, 1).setUsage(T.DynamicDrawUsage));
  const cloth = mesh(scene, g, studioMaterial(U));
  cloth.frustumCulled = false;
  const loom = threads(scene, U);
  const hanger = new T.Group();
  scene.add(hanger);
  lightField(scene, true);
  const brass = metal(0xc18b55, 0.84, 0.283);
  const b = ctx.fabric.batch(hanger, false);
  b.pipe([-2.81, 2.57, 0.09], [2.81, 2.57, 0.09], 0.034, brass, 20);
  for (const k of [-1, 1]) b.ball(k * 2.821, 2.57, 0.09, 0.059, 0.059, 0.059, brass);
  b.flush();
  const hem = new T.InstancedMesh(new T.CylinderGeometry(0.013, 0.013, 1, 8), brass, sim.cols + 1);
  hem.frustumCulled = false;
  hanger.add(hem);
  const lamp = new T.DirectionalLight(0xffecd7, 2.66);
  lamp.position.set(-3, 4, 4);
  scene.add(lamp, new T.HemisphereLight(0xffffff, 0xc8bdaa, 1.26));
  const cursor = mesh(scene, new T.SphereGeometry(0.061, 20, 12), brass);
  let revision = '',
    dirty = false;
  const reset = (s) => {
    sim.reset(s.pin);
    for (let i = 0; i < 34; i++) sim.tick(s.t - (34 - i) / 90, 1 / 90, s);
    let n = 0;
    const holder = new T.Object3D();
    for (let i = 0; i <= sim.cols; i++)
      if (sim.fixed[i] && (i % 4 === 0 || s.pin !== 1 || i === sim.cols)) {
        const end = new T.Vector3().fromArray(sim.pos, 3 * i);
        const start = V([end.x, 2.569, 0.09]);
        const axis = end.clone().sub(start);
        holder.position.copy(start).lerp(end, 0.5);
        holder.scale.y = axis.length();
        holder.quaternion.setFromUnitVectors(V([0, 1, 0]), axis.normalize());
        holder.updateMatrix();
        hem.setMatrixAt(n++, holder.matrix);
      }
    hem.count = n;
    hem.instanceMatrix.needsUpdate = true;
  };
  Object.assign(ctx.settings, {
    ao: 1.52,
    bloom: 0.096,
    threshold: 1.2,
    vignette: 0.28,
    grain: 0.43,
    exposure: 0.986,
  });
  return {
    camera(s, m) {
      const d = 0.106 * Math.sin(s.t * 0.287);
      return [
        pose([1.94 + d, 0.61, 11.25], [0.12, 0.29, 0.46], 40),
        pose([-5.76, 1.76, 7.34], [0.17, 0.26, 0.56], 43),
        pose([0.81, 0.79, 7.24], [0, 0.72, 0.34], 33),
        pose([0.72, 1.71, 7.39], [0, 0, 0.0], 34),
        pose([1.11, 0.61, 10.34], [0, 0.04, 0.34], 41),
      ][s.view];
    },
    fit: (s, m, a) => (s.compact ? Math.min(1.94, Math.max(1, 0.72 / a)) : 1),
    limits: () => [-1.16, 1.35],
    dissolve: (a, b) => a === 3 || b === 3,
    frame(s, m, dt) {
      const stamp = s.pin + ':' + s.revision;
      if (stamp !== revision) {
        reset(s);
        revision = stamp;
      }
      U.base.value.set(m.fabric[1]);
      U.sheen.value.set(m.fabric[2]);
      U.heat.value = +(s.view === 4);
      U.jacquard.value = s.weave;
      loom(s);
      cloth.visible = hanger.visible = s.view !== 3;
      if (s.view === 3) {
        cursor.visible = false;
        return;
      }
      if (!s.paused || sim.grab >= 0 || dirty) {
        sim.advance(s.paused ? 0.026 : dt, m.t, s, dirty);
        dirty = false;
      }
      cursor.visible = sim.grab >= 0;
      if (cursor.visible) cursor.position.fromArray(sim.pos, 3 * sim.grab);
      g.attributes.position.needsUpdate = g.attributes.strain.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
      ctx.ui.text('stretch', (sim.mean * 100).toFixed(2));
      ctx.ui.text('grip', sim.grab >= 0 ? '拖动中' : '拖动布面，松手回落');
      return sim.grab >= 0;
    },
    drag(ray, s) {
      if (s.view === 3) return;
      const hit = ray.intersectObject(cloth)[0];
      if (!hit) return;
      const i = Math.round(hit.uv.x * sim.cols),
        j = Math.max(1, Math.round(hit.uv.y * sim.rows));
      const index = j * (sim.cols + 1) + i;
      // A second finger can begin a pinch before a drag starts.
      let engaged = false;
      const start = new T.Vector3().fromArray(sim.pos, index * 3);
      const plane = new T.Plane().setFromNormalAndCoplanarPoint(
        ctx.cam.getWorldDirection(new T.Vector3()),
        hit.point,
      );
      return {
        move(rc) {
          const p = rc.ray.intersectPlane(plane, new T.Vector3());
          if (!p) return;
          if (!engaged && p.distanceToSquared(hit.point) < 0.0009) return;
          engaged = true;
          sim.grab = index;
          p.sub(hit.point).add(start);
          sim.target = [clamp(p.x, -3, 3), clamp(p.y, -2.46, 2.91), clamp(p.z, -1.46, 3.86)];
          dirty = true;
        },
        end() {
          if (engaged) {
            sim.grab = -1;
            dirty = true;
          }
        },
      };
    },
  };
}

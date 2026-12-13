/* SPDX-License-Identifier: MIT */
import {
  T,
  mount,
  mesh,
  lit,
  metal,
  studio,
  gradient,
  deg,
  trace,
  samples,
  shadowBlob,
  generate,
  orbit,
} from '../../shared/frontier/world.js';
import raw from '../../../assets/models/kinetic.glb';
import { parts } from '../../shared/dimensions/parts.js';
import { motion } from './motion.js';
export function create(ctx) {
  const { scene } = ctx,
    shapes = parts(raw);
  studio(ctx, { key: 0xfffce2, rim: 0x92caff, power: 0.95, intensity: 2.5, edge: 4.3 });
  gradient(scene, 0x030507, 0x222930);
  const floor = new T.GridHelper(21, 42, 0x7f873e, 0x36414a);
  scene.add(floor);
  floor.material.transparent = true;
  floor.material.opacity = 0.49;
  const arc = trace(
    scene,
    samples(100, (p) => {
      const m = motion(p);
      return [m.x, m.y, 0];
    }),
    0xdfef47,
    0.9,
  );
  const shadow = shadowBlob(scene, 0, 0.012, 0, 1.18, 0.66, 0.89);
  const make = (ghost, index) => {
    const group = mount(scene),
      body = mount(group),
      bones = mount(group);
    const bright = ghost
      ? new T.MeshBasicMaterial({
          color: 0x89dcff,
          transparent: true,
          opacity: 0.126,
          depthWrite: false,
        })
      : metal(0xddff34, 0.19, 0.28);
    const dark = ghost ? bright : metal(0x424c5c, 0.6, 0.31),
      skin = ghost ? bright : metal(0xe8ecf0, 0.36, 0.28);
    const joint = lit(0xddff35, 2);
    const ball = (g, x, y, z, w, h, d, m) => {
      const o = mesh(g, new T.SphereGeometry(1, 12, 8), m, x, y, z);
      o.scale.set(w, h, d);
      return o;
    };
    const upper = mount(body);
    mesh(upper, shapes.torso, bright);
    ball(upper, 0, 0.57, 0, 0.06, 0.085, 0.061, dark);
    mesh(upper, shapes.head, skin, 0, 0.714, 0);
    ball(upper, 0, 0.728, 0.048, 0.09, 0.041, 0.071, dark);
    ball(body, 0, 0.025, 0, 0.177, 0.124, 0.135, dark);
    const line = new T.LineSegments(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({ color: 0x6ac6ed }),
    );
    const pos = new T.BufferAttribute(new Float32Array(78), 3);
    line.geometry.setAttribute('position', pos);
    line.frustumCulled = false;
    bones.add(line);
    const markers = generate(14, () => ball(bones, 0, 0, 0, 0.035, 0.035, 0.035, joint));
    const limbs = [-1, 1].map((f) => {
      const hip = mount(body, f * 0.092, 0, 0),
        knee = mount(hip, 0, -0.44, 0),
        arm = mount(upper, f * 0.202, 0.455, 0),
        elbow = mount(arm, 0, -0.31, 0);
      mesh(hip, shapes.thigh, dark);
      mesh(knee, shapes.shin, skin);
      ball(knee, 0, 0, 0, 0.064, 0.062, 0.059, bright);
      ball(knee, 0, -0.458, 0.055, 0.052, 0.049, 0.125, dark);
      mesh(arm, shapes.upper, skin);
      mesh(elbow, shapes.fore, skin);
      ball(elbow, 0, 0, 0, 0.04, 0.045, 0.04, dark);
      ball(elbow, 0, -0.318, 0, 0.032, 0.09, 0.027, dark);
      return { hip, knee, arm, elbow, f };
    });
    group.rotation.order = 'YXZ';
    group.rotation.y = Math.PI / 2;
    return (m, s) => {
      group.visible = !ghost || (s.echo && Math.abs(m.p - index) > 0.073);
      if (!group.visible) return;
      group.position.set(m.x, m.y, 0);
      group.rotation.x = deg(m.spin);
      const k = m.fold;
      body.visible = ghost || !s.bones;
      bones.visible = !body.visible;
      upper.rotation.x = 0.64 * k;
      let at = 0,
        pin = 0;
      const chain = (arr) => {
        let prev;
        for (const v of arr) {
          markers[pin++].position.copy(v);
          if (prev) {
            pos.setXYZ(at++, ...prev.toArray());
            pos.setXYZ(at++, ...v.toArray());
          }
          prev = v;
        }
      };
      if (bones.visible)
        chain([new T.Vector3(), new T.Vector3(0, 0.72, 0).applyQuaternion(upper.quaternion)]);
      for (const { hip, knee, arm, elbow, f } of limbs) {
        hip.rotation.x = -1.97 * k;
        knee.rotation.x = deg(m.knee);
        arm.rotation.z = f * (0.29 - 0.17 * k);
        arm.rotation.x = -3.03 + 2.32 * k;
        elbow.rotation.x = -0.75 * k;
        if (bones.visible) {
          const point = (g, dy = 0) => {
            let v = new T.Vector3(0, dy, 0);
            while (g !== body) {
              g.updateMatrix();
              v.applyMatrix4(g.matrix);
              g = g.parent;
            }
            return v;
          };
          chain([point(hip), point(knee), point(knee, -0.45)]);
          chain([point(arm), point(elbow), point(elbow, -0.32)]);
        }
      }
      if (bones.visible) {
        // Bridge the hips and shoulders to the trunk. The first two pins sit on its axis.
        for (const [a, b] of [
          [2, 8],
          [5, 11],
          [2, 0],
          [8, 0],
        ]) {
          pos.setXYZ(at++, ...markers[a].position.toArray());
          pos.setXYZ(at++, ...markers[b].position.toArray());
        }
      }
      line.geometry.setDrawRange(0, at);
      pos.needsUpdate = true;
    };
  };
  const live = make(false),
    echoes = generate(7, (i) => make(true, i / 6));
  return {
    camera(s, m) {
      return orbit(
        [
          [0, 1.49, 0, 0.24, 0.17, 7.9, 36],
          [m.x, m.y, 0, 0.46, 0.1, 3.54, 40],
          [m.x, m.y, 0, 1.57, 0.18, 4.7, 34],
          [0, 1.3, 0, -0.59, 0.45, 7.1, 40],
          [0, 1.4, 0, 0.0, 0.0, 8.38, 30],
        ],
        s,
        { yaw: 0.06 },
      );
    },
    frame(s, m) {
      arc.visible = s.view !== 2;
      shadow.position.x = m.x;
      live(m, s);
      echoes.forEach((fn, i) => fn({ ...motion(i / 6, s.pose), p: m.p }, s));
    },
  };
}

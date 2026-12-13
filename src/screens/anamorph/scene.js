/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  cos,
  sin,
  seed,
  studio,
  keyLight,
  metal,
  gradient,
  generate,
} from '../../shared/frontier/world.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function create(ctx) {
  const { scene, fabric } = ctx,
    rng = seed(43),
    count = 156;
  gradient(scene, 0xcbbbad, 0xfff9ef);
  const sun = keyLight(ctx, {
    strength: 2.06,
    color: 0xfff0db,
    radius: 7.5,
    pos: [6, 10, 4],
    normalBias: 0.018,
    resolution: 1024,
  });
  studio(ctx, { power: 1.08, edge: 1, intensity: 0.6, env: 0.89 });
  Object.assign(ctx.settings, { exposure: 1.03, bloom: 0.025, ao: 1.3, vignette: 0.16 });
  const stage = fabric.batch(scene),
    porcelain = metal(0xe3d6c5, 0.08, 0.62);
  stage.box(0, -3.63, 0, 66, 0.2, 66, porcelain);
  stage.box(0, 0, -9, 54, 26, 0.26, porcelain);
  for (let i = -15; i <= 15; i++) {
    stage.box(i * 2, -3.525, 0, 0.012, 0.006, 54, 0xa19585);
    stage.box(0, -3.525, i * 2, 54, 0.006, 0.012, 0xa19585);
    stage.box(i * 1.7, 1, -8.84, 0.016, 20, 0.04, 0xb6ab9e);
  }
  for (let i = 0; i < 9; i++) stage.box(-9, 2, i * 1.7 - 9, 0.94, 14, 0.69, porcelain);
  stage.disc(0, -3.43, 0, 4.45, 0.2, porcelain, 128);
  stage.hoop(0, -3.32, 0, 4.26, 0.014, 0xa58e67, Math.PI / 2, 0, 0, 144);
  stage.flush();
  const g = new RoundedBoxGeometry(0.134, 0.69, 0.11, 1, 0.017),
    material = metal(0xffffff, 0.43, 0.28);
  const pieces = new T.InstancedMesh(g, material, count);
  scene.add(pieces);
  pieces.castShadow = pieces.receiveShadow = true;
  pieces.frustumCulled = false;
  const wires = new T.BufferGeometry(),
    lines = new T.BufferAttribute(new Float32Array(count * 6), 3);
  wires.setAttribute('position', lines);
  const string = new T.LineSegments(
    wires,
    new T.LineBasicMaterial({ color: 0x4f3729, transparent: true, opacity: 0.21 }),
  );
  scene.add(string);
  string.frustumCulled = false;
  const depth = generate(count, () => rng() * 5.6 - 2.8),
    obj = new T.Object3D();
  let prev = '',
    last = -1;
  const palette = [0xde3617, 0x0b665e, 0x274aad];
  const xy = (t, k) =>
    k === 0
      ? [1.08 * (sin(t) + 2 * sin(2 * t)), 0.92 * (cos(t) - 2 * cos(2 * t))]
      : k === 1
        ? [3.3 * sin(t), 1.52 * sin(2 * t)]
        : [(0.2 + t * 0.42) * cos(t * 2.8), (0.2 + t * 0.42) * sin(t * 2.8)];
  return {
    camera(s) {
      return [
        [0, 0, 0, 0, 0, 13, 36],
        [0, 0, 0, 0.43, 0.07, 14, 39],
        [0, 0, 0, 1.54, 0.04, 13, 40],
        [0, 0, 0, -0.28, 1.26, 15, 39],
        [0, 0.3, 0.2, -0.52, 0.15, 6, 48],
      ][s.view];
    },
    frame(s, m, dt, p) {
      const k = s.work,
        key = [s.gap, k, ctx.cam.aspect, s.compact].join();
      const desired =
        13 *
        (s.compact
          ? Math.max(1, Math.min(1.76, (ctx.cam.aspect < 0.85 ? 0.91 : 1.16) / ctx.cam.aspect))
          : Math.max(0.98, 1.635 / ctx.cam.aspect));
      const percent = Math.round(
        100 * Math.exp(-ctx.cam.position.distanceTo(new T.Vector3(0, 0, desired)) * 0.62),
      );
      if (last !== percent) {
        s.lock = last = percent;
        ctx.ui.text('lock', percent);
      }
      sun.position.set(s.sun * 0.14, 9, 4);
      if (prev === key) return;
      prev = key;
      for (let i = 0; i < count; i++) {
        const t = (i * tau) / count,
          [x, y] = xy(t, k),
          [x1, y1] = xy(t + 0.001, k),
          z = (depth[i] * s.gap) / 100,
          scale = (desired - z) / desired;
        obj.position.set(x * scale, y * scale, z);
        obj.rotation.set(0, 0.28 * sin(3 * t), Math.atan2(y1 - y, x1 - x));
        obj.scale.set(scale, scale * (1 + 0.32 * sin(t * 6)), scale);
        obj.updateMatrix();
        pieces.setMatrixAt(i, obj.matrix);
        pieces.setColorAt(
          i,
          new T.Color(i % 19 === 0 ? 0xebb15a : palette[k]).multiplyScalar(
            0.75 + 0.25 * cos(t * 3),
          ),
        );
        lines.setXYZ(i * 2, x * scale, y * scale, z);
        lines.setXYZ(i * 2 + 1, x * scale, 12, z);
      }
      lines.needsUpdate =
        pieces.instanceMatrix.needsUpdate =
        pieces.instanceColor.needsUpdate =
          true;
      ctx.display.shadowMap.needsUpdate = true;
    },
  };
}

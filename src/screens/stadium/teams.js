/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, lit, mount, glints } from '../../shared/voyage/fabric.js';
import { mod, clamp, mix } from '../../shared/voyage/math.js';
const formation = [
  [-50, 0],
  [-36, -23],
  [-35, -8],
  [-38, 10],
  [-32, 24],
  [-17, 17],
  [-25, 2],
  [-18, -21],
  [-6, -18],
  [4, 6],
  [-4, 23],
];
const passes = [9, 5, 10, 16, 20, 19, 7, 8, 6, 3, 4, 5];
function runner(i, t) {
  const k = i < 11 ? 1 : -1,
    j = i % 11;
  const [x, z] = formation[j],
    amp = j === 0 ? 0.22 : 1;
  const a = t * 0.38,
    b = t * 0.79 + i,
    c = t * 0.395 + i * 0.16;
  const dx = amp * (1.786 * Math.cos(a) - 2.212 * Math.sin(b));
  const dz = -amp * 2.212 * Math.sin(c);
  return {
    x: x * k + amp * (4.7 * Math.sin(a) + 2.8 * Math.cos(b)),
    z: z * k + amp * 5.6 * Math.cos(c),
    yaw: Math.atan2(dx + 0.35 * k, dz),
    speed: Math.hypot(dx, dz),
  };
}
export function teams(ctx) {
  const parent = mount(ctx.scene),
    o = new T.Object3D();
  const white = lit(0xffffff, 1.35),
    paint = lit(0xffffff, 1.04);
  const ball = mesh(parent, new T.SphereGeometry(0.165, 9, 7), white, 0, 0.28, 0, false);
  const highlights = glints(parent, [[0, 0, 0, 1.87, 0xffffce]], ctx.pixels, 0.57);
  const cube = new T.InstancedMesh(new T.BoxGeometry(), paint, 22 * 12);
  const heads = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), paint, 22);
  for (const o of [cube, heads]) {
    o.frustumCulled = false;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(o);
  }
  const x = new T.Vector3(1, 0, 0),
    y = new T.Vector3(0, 1, 0),
    joint = new T.Quaternion(),
    color = new T.Color();
  let initialized = false;
  return (s) => {
    parent.visible = s.mode === 0 && s.light === 0;
    if (!parent.visible) return;
    const t = s.t;
    for (let i = 0; i < 22; i++) {
      const runnerState = runner(i, t),
        yaw = runnerState.yaw;
      const amp = clamp(runnerState.speed / 3);
      const a = t * 10.7 + i * 4.521;
      const bounce = 0.058 * (0.5 + 0.5 * Math.cos(a * 2)) * amp;
      const sin = Math.sin(yaw),
        cos = Math.cos(yaw);
      const shirt = i % 11 === 0 ? 0xc2fd55 : i < 11 ? 0xe3344c : 0xeeeeff;
      const skin = [0xae7457, 0xc78162, 0xeab08d, 0x764839][i % 4];
      const shorts = i < 11 ? 0x4f2246 : 0x192648;
      let slot = i * 12;
      const part = (sx, h, z, w, l, d, ink, r = 0, head = false) => {
        o.position.set(
          runnerState.x + cos * sx + sin * z,
          h + bounce,
          runnerState.z - sin * sx + cos * z,
        );
        o.scale.set(w, l, d);
        o.quaternion.setFromAxisAngle(y, yaw).multiply(joint.setFromAxisAngle(x, r));
        o.updateMatrix();
        const obj = head ? heads : cube,
          idx = head ? i : slot++;
        obj.setMatrixAt(idx, o.matrix);
        if (!initialized) obj.setColorAt(idx, color.set(ink));
      };
      part(0, 1.218, 0.057, 0.461, 0.615, 0.268, shirt, 0.16);
      part(0, 0.89, 0, 0.402, 0.19, 0.266, shorts);
      part(0, 1.675, 0.12, 0.141, 0.19, 0.15, skin, 0.13, true);
      for (const k of [-1, 1]) {
        const swing = 0.62 * k * Math.sin(a) * amp;
        const r = -swing + 0.29 * amp;
        const z = -0.394 * Math.sin(-swing);
        const knee = 0.894 - 0.394 * Math.cos(swing);
        part(
          0.112 * k,
          0.894 - 0.207 * Math.cos(swing),
          0.5 * z,
          0.154,
          0.414,
          0.185,
          shorts,
          -swing,
        );
        part(
          0.112 * k,
          knee - 0.21 * Math.cos(r),
          z - 0.21 * Math.sin(r),
          0.121,
          0.42,
          0.138,
          shirt,
          r,
        );
        part(
          0.112 * k,
          knee - 0.418 * Math.cos(r),
          z - 0.418 * Math.sin(r) + 0.049,
          0.133,
          0.13,
          0.226,
          0x181e25,
        );
        part(0.269 * k, 1.274, 0.061 - 0.147 * Math.sin(swing), 0.122, 0.334, 0.142, shirt, swing);
        part(
          0.269 * k,
          1.024,
          0.153 - 0.296 * Math.sin(swing),
          0.1,
          0.29,
          0.11,
          skin,
          swing - 0.93,
        );
      }
    }
    cube.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    initialized = true;
    // The ball meets the receiving player's moving position exactly when the next pass starts.
    const q = t / 2.52,
      k = Math.floor(q),
      u = mod(q),
      phase = clamp((u - 0.22) / 0.78);
    const src = runner(passes[k % passes.length], Math.min(t, (k + 0.22) * 2.52));
    const next = runner(passes[(k + 1) % passes.length], (k + 1) * 2.52);
    const loft = (k % 3 === 1 ? 2.8 : 0.67) * 4 * phase * (1 - phase);
    ball.position.set(mix(src.x, next.x, phase), 0.275 + loft, mix(src.z, next.z, phase));
    highlights.position.copy(ball.position);
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  V,
  mesh,
  mount,
  shape,
  lit,
  metal,
  canvasMap,
  tau,
} from '../../shared/prism/objects.js';
import { pitch } from './race.js';
const up = V([0, 1, 0]);
const vec = (x, y, z) => new T.Vector3(x, y, z);
function rod(p, r0, r1, m) {
  const skin = mesh(p, new T.CylinderGeometry(r1, r0, 1, 14, 1, false), m);
  return (a, b) => {
    const d = b.clone().sub(a);
    skin.position.copy(a).lerp(b, 0.5);
    skin.scale.y = d.length();
    skin.quaternion.setFromUnitVectors(up, d.normalize());
  };
}
function oval(p, w, h, d, mat, x = 0, y = 0, z = 0) {
  const obj = mesh(p, new T.SphereGeometry(1, 20, 14), mat, x, y, z);
  obj.scale.set(w, h, d);
  return obj;
}
function limb(a, b, L1, L2, forward) {
  const sub = b.clone().sub(a);
  const d = sub.length();
  sub.normalize();
  const c = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const perpendicular = forward.clone().addScaledVector(sub, -sub.dot(forward)).normalize();
  return a
    .clone()
    .addScaledVector(sub, c)
    .addScaledVector(perpendicular, Math.sqrt(Math.max(0, L1 * L1 - c * c)));
}
function bib() {
  return canvasMap(384, 366, (g, w, h) => {
    g.fillStyle = '#f9fafc';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b2864';
    g.fillRect(0, 0, w, 78);
    g.fillRect(0, h - 46, w, 46);
    g.fillStyle = '#ffffef';
    g.textAlign = 'center';
    g.font = '700 46px sans-serif';
    g.fillText('ALPINE', 192, 55);
    g.fillStyle = '#122948';
    g.font = 'italic 900 242px Arial';
    g.fillText('07', 186, 285);
    g.font = '700 29px sans-serif';
    g.fillStyle = '#fff';
    g.fillText('RACING TEAM', 192, 354);
  });
}
export function skier(ctx, ghost = false) {
  const root = mount(ctx.scene);
  const fabric = metal(0x0f318a, 0.08, 0.58),
    navy = metal(0x091a3a, 0.16, 0.54),
    white = metal(0xf5f9ff, 0.16, 0.46);
  const red = metal(0xff321a, 0.11, 0.4),
    jet = metal(0x101720, 0.48, 0.26),
    gold = metal(0xff7511, 0.78, 0.089);
  const accent = lit(0xf7ff31, 1.2),
    shirt = metal(0xffffff, 0.01, 0.88, { map: bib() });
  const torso = mount(root);
  oval(torso, 0.198, 0.193, 0.136, fabric, 0, 0.108, 0);
  oval(torso, 0.236, 0.325, 0.15, red, 0, 0.347, 0);
  oval(torso, 0.093, 0.16, 0.097, navy, 0, 0.61, 0);
  const chest = shape(44, 10, (u, v) => {
    const t = (u - 0.5) * 2.4;
    const r = 0.178 + 0.052 * v;
    return [Math.sin(t) * r, 0.195 + 0.347 * v, Math.cos(t) * 0.166 + 0.012];
  });
  mesh(torso, chest, shirt);
  mesh(torso, chest, shirt).rotation.y = Math.PI;
  const head = mount(torso, 0, 0.716, -0.035);
  oval(head, 0.139, 0.154, 0.164, white, 0, 0.014, 0);
  oval(head, 0.127, 0.098, 0.136, navy, 0, -0.056, -0.056);
  oval(head, 0.153, 0.076, 0.1, jet, 0, 0.007, -0.116);
  oval(head, 0.145, 0.063, 0.094, gold, 0, 0.016, -0.131);
  oval(head, 0.137, 0.035, 0.171, fabric, 0, 0.015, 0);
  oval(head, 0.036, 0.039, 0.132, red, 0, 0.114, 0.016);
  const legs = [];
  for (const side of [-1, 1]) {
    const board = mount(root);
    const rack = ctx.fabric.batch(board, true);
    const geometry = shape(
      8,
      48,
      (u, v) => {
        const w = (0.047 + 0.015 * Math.cos(tau * v)) * (0.92 + 0.08 * Math.cos(u * Math.PI));
        const y = 0.039 + 0.13 * Math.pow(1 - v, 22) + 0.047 * Math.pow(v, 31);
        return [(u - 0.5) * 2 * w, y, -1.14 + v * 1.97];
      },
      true,
    );
    const ski = new T.Mesh(
      geometry,
      metal(side < 0 ? 0xe41816 : 0xfc3914, 0.1, 0.31, { side: T.DoubleSide }),
    );
    board.add(ski);
    rack.box(0, 0.019, -0.143, 0.107, 0.03, 1.769, jet);
    rack.box(0, 0.049, -0.16, 0.032, 0.012, 1.66, accent);
    rack.round(0, 0.108, -0.034, 0.134, 0.119, 0.344, 0.026, navy);
    rack.round(0, 0.204, 0.008, 0.157, 0.229, 0.178, 0.036, red, -0.21);
    for (let j = 0; j < 3; j++)
      rack.box(0, 0.142 + 0.061 * j, -0.032, 0.161, 0.023, 0.175, white, -0.21);
    rack.flush();
    const thigh = rod(root, 0.124, 0.084, fabric);
    const calf = rod(root, 0.091, 0.071, navy);
    const knee = oval(root, 0.09, 0.112, 0.102, red);
    const shin = rod(root, 0.081, 0.077, white);
    const cuff = rod(root, 0.091, 0.091, accent);
    const stripe = rod(root, 0.018, 0.014, white);
    const arm = rod(root, 0.092, 0.065, red);
    const sleeve = rod(root, 0.072, 0.058, fabric);
    const elbow = oval(root, 0.071, 0.081, 0.076, white);
    const glove = oval(root, 0.068, 0.105, 0.088, jet);
    const pole = rod(root, 0.009, 0.006, jet),
      poleTip = rod(root, 0.011, 0.008, accent);
    const basket = oval(root, 0.052, 0.011, 0.041, navy);
    legs.push((lean, p, entry) => {
      const ankle = vec(side * (0.205 + 0.043 * side * lean), 0.173, 0.024 + 0.118 * side * lean);
      board.position.set(ankle.x, 0.018, ankle.z);
      board.rotation.z = -lean * 0.38;
      const joint = p.clone().add(vec(0.113 * side, 0.028 + lean * side * 0.041, 0.012));
      const k = limb(ankle, joint, 0.442, 0.442, vec(lean * 0.51, 0, -1));
      knee.position.copy(k);
      thigh(joint, k);
      calf(k, ankle);
      shin(k.clone().lerp(ankle, 0.44), ankle);
      cuff(k.clone().lerp(ankle, 0.27), k.clone().lerp(ankle, 0.37));
      const sx = vec(0.069 * side, 0.016, 0.027);
      stripe(joint.clone().add(sx), k.clone().add(sx));
      const shoulder = vec(side * 0.206, 0.494, -0.01)
        .applyQuaternion(torso.quaternion)
        .add(p);
      const hand = shoulder
        .clone()
        .add(
          vec(
            side * (0.265 + 0.14 * Math.abs(lean)),
            -0.315 - side * lean * 0.105,
            -0.249 + 0.084 * entry * side,
          ),
        );
      const mid = limb(shoulder, hand, 0.312, 0.292, vec(side, 0.28, 1));
      arm(shoulder, mid);
      sleeve(mid, hand);
      elbow.position.copy(mid);
      glove.position.copy(hand);
      const tip = hand.clone().add(vec(side * 0.184, -Math.min(hand.y - 0.024, 0.83), 0.886));
      basket.position.copy(tip).lerp(hand, 0.073);
      pole(hand, tip);
      poleTip(hand, tip.clone().lerp(hand, 0.67));
    });
  }
  if (ghost) {
    const aura = new T.MeshBasicMaterial({
      color: 0x1adeff,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    });
    root.traverse((o) => {
      if (o.isMesh) {
        o.material = aura;
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
  }
  return (p, t, visible = true) => {
    root.visible = visible;
    if (!visible) return;
    const lean = p.lean,
      entry = Math.sin(p.d * 0.0982);
    const normal = vec(0, 1, pitch(p.d)).normalize();
    const forward = vec(p.dx, pitch(p.d), -1).normalize();
    root.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(
        forward.clone().cross(normal).normalize(),
        normal,
        forward.clone().negate(),
      ),
    );
    root.position.set(p.x, p.y + 0.024, p.z);
    const hip = vec(
      0.414 * lean,
      0.796 - 0.143 * Math.abs(lean) + 0.027 * Math.sin(t * 4),
      0.151 - 0.041 * Math.abs(lean),
    );
    torso.position.copy(hip);
    torso.rotation.set(-0.539 - 0.122 * Math.cos(p.d * 0.213), -0.27 * lean, -0.52 * lean, 'ZXY');
    head.rotation.set(0.515, -lean * 0.074, 0.16 * lean);
    legs.forEach((fn) => fn(lean, hip, entry));
    root.updateMatrixWorld();
    return head.localToWorld(vec(0, 0.112, -0.213)).toArray();
  };
}

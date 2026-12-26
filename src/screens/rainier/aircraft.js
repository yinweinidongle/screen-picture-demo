/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, tau, smooth } from '../../shared/voyage/math.js';
import { rise, sunshine } from './relief.js';

// Local +Z points forward. The helicopter is a moving map symbol sized by
// camera range. Rigid parts share material batches. Only the rotors articulate.
const V = (...p) => new T.Vector3(...p);
const yAxis = V(0, 1, 0);
function parts() {
  const groups = new Map();
  function add(g, tone, x = 0, y = 0, z = 0) {
    if (!groups.has(tone)) groups.set(tone, []);
    g.translate(x, y, z);
    g.deleteAttribute('uv');
    groups.get(tone).push(g.index ? g.toNonIndexed() : g);
  }
  function box(x, y, z, w, h, d, tone) {
    add(new T.BoxGeometry(w, h, d), tone, x, y, z);
  }
  function bulb(x, y, z, w, h, d, tone) {
    add(new T.SphereGeometry(1, 24, 16).scale(w, h, d), tone, x, y, z);
  }
  function rod(a, b, r, ink, end = r) {
    const dir = b.clone().sub(a),
      p = b.clone().lerp(a, 0.5);
    const tube = new T.CylinderGeometry(end, r, dir.length(), 10).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(yAxis, dir.normalize()),
    );
    add(tube, ink, p.x, p.y, p.z);
  }
  function build() {
    const group = new T.Group();
    for (const [material, geometries] of groups) {
      const g = mergeGeometries(geometries);
      for (const g of geometries) g.dispose();
      group.add(new T.Mesh(g, material));
    }
    return group;
  }
  return { add, box, bulb, rod, build };
}

export function aircraft(ctx, uniforms) {
  const shell = (color, shine = 42) =>
    new T.MeshPhongMaterial({ color, shininess: shine, specular: 0x737378 });
  const paint = shell(0xff520f, 64),
    trim = shell(0xffeed8),
    dark = shell(0x172331),
    red = shell(0xbb2414);
  const glass = new T.MeshPhongMaterial({
    color: 0x10354b,
    specular: 0xc5f3ff,
    shininess: 37,
    emissive: 0x08101b,
  });
  const light = new T.MeshBasicMaterial({ color: new T.Color(4.25, 2.83, 1.23) });
  const cabin = parts(),
    { box, bulb, rod } = cabin;
  bulb(0, 0, 1.02, 1.148, 1.035, 2.64, paint);
  bulb(0, 0.092, 2.35, 1.094, 0.944, 1.54, glass);
  bulb(0, -0.55, 1.72, 1.01, 0.49, 1.91, trim);
  bulb(0, -0.64, 0.522, 0.96, 0.446, 1.93, dark);
  bulb(0, 0.88, 0.36, 0.786, 0.51, 1.47, red);
  box(0, 1.161, 0.324, 0.856, 0.267, 1.49, dark);
  rod(V(0, 1.2, 0.55), V(0, 1.755, 0.55), 0.142, dark);
  rod(V(0, 1.6, 0.55), V(0, 1.653, 0.55), 0.244, trim);
  rod(V(0, 1.034, 2.32), V(0, 0.735, 3.48), 0.045, trim);
  rod(V(0, 0.735, 3.48), V(0, -0.234, 3.875), 0.046, trim);
  rod(V(0, -0.234, 3.875), V(0, -0.653, 3.332), 0.062, paint);
  for (const d of [-1, 1]) {
    for (const z of [0.014, 0.982]) {
      box(d * 1.049, 0.147, z, 0.202, 0.894, 0.89, trim);
      box(d * 1.102, 0.187, z, 0.19, 0.768, 0.769, glass);
      box(d * 1.213, -0.242, z + 0.211, 0.038, 0.064, 0.22, dark);
    }
    rod(V(d * 1.022, 0.83, 1.97), V(d * 1.12, -0.45, 2.274), 0.047, paint);
    rod(V(d * 0.51, 0.76, 0.23), V(d * 0.576, 0.895, -1.09), 0.251, dark, 0.219);
    rod(V(d * 0.567, 0.912, -0.842), V(d * 0.594, 0.97, -1.24), 0.19, trim, 0.213);
    rod(V(d * 0.594, 0.97, -1.232), V(d * 0.604, 0.981, -1.28), 0.17, dark);
    for (const z of [-0.619, 2.016]) {
      rod(V(d * 0.556, -0.68, z), V(d * 1.103, -1.422, z), 0.079, dark);
      rod(V(d * 1.103, -1.422, z - 0.19), V(d * 1.103, -1.422, z + 0.19), 0.102, paint);
    }
    rod(V(d * 1.103, -1.422, -1.782), V(d * 1.103, -1.422, 2.77), 0.085, dark);
    rod(V(d * 1.103, -1.422, 2.77), V(d * 1.103, -1.194, 3.148), 0.08, dark, 0.059);
    box(d * 0.822, 0.382, -5.207, 1.479, 0.102, 0.475, paint);
    box(d * 1.518, 0.409, -5.207, 0.107, 0.146, 0.481, trim);
  }
  rod(V(0, 0.136, -0.581), V(0, 0.669, -6.698), 0.651, paint, 0.151);
  rod(V(0, 0.342, -3.13), V(0, 0.386, -3.547), 0.498, trim, 0.454);
  rod(V(0, 0.376, -3.616), V(0, 0.415, -3.835), 0.457, dark, 0.423);
  cabin.add(new T.BoxGeometry(0.195, 2.13, 0.634).rotateX(-0.39), red, 0, 1.147, -6.661);
  cabin.add(new T.BoxGeometry(0.199, 0.295, 0.638).rotateX(-0.39), trim, 0, 1.981, -7.009);
  bulb(0, 2.174, -7.056, 0.104, 0.084, 0.083, light);
  rod(V(0.02, 0.856, -6.623), V(0.4, 0.856, -6.623), 0.135, dark);
  bulb(0, -1.026, 2.52, 0.236, 0.208, 0.216, dark);
  bulb(0, -1.14, 2.599, 0.179, 0.128, 0.159, light);
  const heli = cabin.build();

  function rotor(tail) {
    const frame = parts(),
      len = tail ? 1.046 : 5.75;
    const n = tail ? 2 : 4,
      w = tail ? 0.111 : 0.246;
    for (let i = 0; i < n; i++) {
      const angle = (i * tau) / n;
      const make = (start, end, mat) => {
        const g = new T.BoxGeometry(w, w * 0.194, end - start)
          .translate(0, 0, 0.5 * (end + start))
          .rotateY(angle);
        frame.add(g, mat);
      };
      make(0, len * 0.904, dark);
      make(len * 0.904, len * 0.954, paint);
      make(len * 0.954, len, trim);
    }
    const blades = frame.build();
    const disc = new T.Mesh(
      new T.RingGeometry(len * 0.22, len, 48),
      new T.MeshBasicMaterial({
        color: 0xb1c4d6,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.114,
        depthWrite: false,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    blades.add(disc);
    return blades;
  }
  const mast = rotor(false),
    tail = rotor(true);
  mast.position.set(0, 1.71, 0.55);
  tail.rotation.order = 'ZXY';
  tail.rotation.z = -Math.PI * 0.5;
  tail.position.set(0.362, 0.856, -6.623);
  heli.add(mast, tail);
  const key = new T.DirectionalLight(0xffdfb4, 2.27);
  key.position.copy(sunshine).multiplyScalar(10);
  ctx.scene.add(heli, key, new T.HemisphereLight(0xd3e9ff, 0xb9c9ec, 1.92));
  const lamp = new T.Mesh(
    new T.CylinderGeometry(0.007, 0.154, 1, 24, 1, true).translate(0, -0.5, 0),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying float height;void main(){height=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float height;void main(){gl_FragColor=vec4(1.,.69,.24,.058+pow(height,6.)*.32);}`,
    }),
  );
  ctx.scene.add(lamp);
  return (s, m, pose) => {
    heli.visible = lamp.visible = s.route;
    heli.position.set(m.x, m.flight * rise + 0.013 * Math.sin(s.t * 1.75), m.z);
    heli.rotation.set(-0.039 + clamp(-m.above * 0.168, -0.106, 0.155), m.track, m.roll, 'YXZ');
    // Enlarge the aircraft gradually on approach, including mid-transition.
    const range = ctx.cam.position.distanceTo(heli.position);
    const scale = clamp(range * (0.0171 - 0.0103 * smooth(1.86, 3.98, range)), 0.0036, 0.069);
    heli.scale.setScalar(scale);
    mast.rotation.y = s.t * 18.33;
    tail.rotation.y = -s.t * 27.447;
    lamp.position.copy(heli.position);
    lamp.position.y -= scale * 0.95;
    lamp.scale.y = lamp.position.y - m.h * rise;
    lamp.scale.x = lamp.scale.z = clamp(pose[5] * 0.196, 0.21, 1);
  };
}

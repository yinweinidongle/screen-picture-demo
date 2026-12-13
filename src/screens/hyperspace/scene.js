/* SPDX-License-Identifier: MIT */
import {
  T,
  lit,
  mesh,
  shade,
  gradient,
  moteField,
  lightBlend,
  orbit,
} from '../../shared/frontier/world.js';
export function create(ctx) {
  const { scene } = ctx;
  gradient(scene, 0x030312, 0x251348, [0.5, 0.52], [1.6, 1]);
  const dust = moteField(ctx, 1060, [9, 7, 7], 0xb792ff, 0.031, 1);
  Object.assign(ctx.settings, { bloom: 0.47, threshold: 0.27, ao: 0.2, vignette: 0.63 });
  const tubes = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8), lit(0xffffff, 2.25), 2200),
    nodes = new T.InstancedMesh(new T.SphereGeometry(0.054, 18, 12), lit(0xfaf3ff, 5), 16);
  const faces = mesh(
    scene,
    new T.BufferGeometry(),
    shade(
      {},
      `varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      `varying vec2 v;void main(){vec2 q=abs(fract(v*10.)-.5);float f=smoothstep(.468,.5,max(q.x,q.y));gl_FragColor=vec4(vec3(.14,.04,.44),.065+.081*f);}`,
      { ...lightBlend, side: T.DoubleSide, forceSinglePass: true },
    ),
  );
  const pos = new T.BufferAttribute(new Float32Array(32 * 18), 3),
    uv = new T.BufferAttribute(new Float32Array(32 * 12), 2);
  faces.geometry.setAttribute('position', pos);
  faces.geometry.setAttribute('uv', uv);
  tubes.frustumCulled = nodes.frustumCulled = faces.frustumCulled = false;
  scene.add(tubes, nodes);
  const o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    p = new T.Vector3(),
    q = p.clone(),
    tint = new T.Color();
  return {
    camera(s) {
      return orbit(
        [
          [0, 0, 0, 0.52, 0.39, 15.2, 38],
          [0, 0, 0, 0, 0, 15, 37],
          [0, 0, 0, 0.25, 0.32, 4.4, 66],
          [0, 0, 0, -0.36, 0.64, 13.6, 40],
          [0, 0, 0, 0.78, 0.37, 13.4, 41],
        ],
        s,
        { yaw: s.view === 1 ? 0 : 0.21, pitch: s.view === 1 ? 0 : 0.072 },
      );
    },
    frame(s, m) {
      dust(s.t);
      let count = 0;
      const link = (a, b, r, c) => {
        p.fromArray(a);
        q.fromArray(b);
        o.position.copy(p).lerp(q, 0.5);
        o.scale.set(r, q.distanceTo(p), r);
        o.quaternion.setFromUnitVectors(up, q.sub(p).normalize());
        o.updateMatrix();
        tubes.setMatrixAt(count, o.matrix);
        tubes.setColorAt(count++, c);
      };
      const torus = s.form === 2;
      m.edges.forEach(([i, j]) =>
        link(
          m.p[i],
          m.p[j],
          torus ? 0.009 : 0.019,
          tint
            .setHSL(0.665 + 0.113 * m.points[i][3], 0.92, 0.62)
            .multiplyScalar(s.slice ? 0.21 : 1),
        ),
      );
      if (s.slice) for (const [a, b] of m.cross) link(a, b, 0.038, tint.set(0xffb844));
      tubes.count = count;
      tubes.instanceMatrix.needsUpdate = tubes.instanceColor.needsUpdate = true;
      nodes.count = torus ? 0 : m.p.length;
      nodes.instanceMatrix.needsUpdate = true;
      if (!torus) m.p.forEach((v, i) => nodes.setMatrixAt(i, o.matrix.makeTranslation(...v)));
      faces.visible = !torus && !s.slice;
      if (faces.visible) {
        let n = 0;
        for (const f of m.faces) {
          for (const i of f.length === 4 ? [0, 1, 2, 2, 3, 0] : [0, 1, 2]) {
            pos.setXYZ(n, ...m.p[f[i]]);
            uv.setXY(n++, +(i === 1 || i === 2), +(i > 1));
          }
        }
        faces.geometry.setDrawRange(0, n);
        pos.needsUpdate = uv.needsUpdate = true;
      }
    },
  };
}

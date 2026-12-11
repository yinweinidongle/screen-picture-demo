import * as T from 'three';
import { TAU } from './plan.js';
export function texture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new T.CanvasTexture(canvas);
  t.anisotropy = 4;
  return t;
}
export function outline(w, d, r, steps = 6) {
  const pts = [];
  for (let side = 0; side < 4; side++) {
    const x = (side === 0 || side === 3 ? 1 : -1) * (w / 2 - r);
    const z = (side < 2 ? 1 : -1) * (d / 2 - r);
    for (let j = 0; j <= steps; j++) {
      const a = ((side + j / steps) * Math.PI) / 2,
        c = Math.cos(a),
        s = Math.sin(a);
      pts.push([x + c * r, z + s * r, c, s]);
    }
  }
  return pts;
}
export const color = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
// Batch primitive faces into a single static indexed buffer. Values in the
// material channel are shared by all the surfaces using a particular finish.
export class Kit {
  xyz = [];
  normal = [];
  paint = [];
  indices = [];
  face(a, b, c, d, n, col, finish = 0) {
    const start = this.xyz.length / 3;
    const [r, g, blue] = color(col);
    this.xyz.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) {
      this.normal.push(...n);
      this.paint.push(r, g, blue, finish);
    }
    this.indices.push(start, start + 1, start + 2, start + 2, start + 3, start);
  }
  box(x, y, z, w, h, d, col, angle = 0, finish = 0) {
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    const p = (i, j, k) => [
      x + 0.5 * (w * i * ca + d * k * sa),
      y + j * h * 0.5,
      z + 0.5 * (-w * i * sa + d * k * ca),
    ];
    const a = p(-1, -1, 1),
      b = p(1, -1, 1),
      c = p(1, 1, 1),
      f = p(-1, 1, 1);
    const e = p(-1, -1, -1),
      g = p(1, -1, -1),
      l = p(1, 1, -1),
      m = p(-1, 1, -1);
    this.face(a, b, c, f, [sa, 0, ca], col, finish);
    this.face(b, g, l, c, [ca, 0, -sa], col, finish);
    this.face(g, e, m, l, [-sa, 0, -ca], col, finish);
    this.face(e, a, f, m, [-ca, 0, sa], col, finish);
    this.face(f, c, l, m, [0, 1, 0], col, finish);
    if (h > 0.2) this.face(a, e, g, b, [0, -1, 0], col, finish);
  }
  beam(a, b, w, col, finish = 0) {
    const u = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const v = new T.Vector3()
      .crossVectors(u, Math.abs(u.y) > 0.99 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
      .normalize();
    const f = new T.Vector3().crossVectors(u, v);
    const top = new T.Vector3(...b),
      low = new T.Vector3(...a);
    const point = (p, i, j) =>
      p
        .clone()
        .addScaledVector(v, w * i * 0.5)
        .addScaledVector(f, w * j * 0.5)
        .toArray();
    for (const q of [-1, 1]) {
      this.face(
        point(low, q, -1),
        point(top, q, -1),
        point(top, q, 1),
        point(low, q, 1),
        v.clone().multiplyScalar(q).toArray(),
        col,
        finish,
      );
      this.face(
        point(low, -1, q),
        point(top, -1, q),
        point(top, 1, q),
        point(low, 1, q),
        f.clone().multiplyScalar(q).toArray(),
        col,
        finish,
      );
    }
  }
  round(x, y, z, w, h, d, r, col, finish = 0, steps = 5) {
    const points = outline(w, d, r, steps);
    const top = y + h / 2,
      low = y - h / 2;
    for (let j = 0; j < points.length; j++) {
      const [a, b] = points[j],
        [c, e] = points[(j + 1) % points.length];
      const norm = Math.hypot(c - a, e - b);
      if (norm < 0.0001) continue;
      const p = [x + a, top, z + b],
        q = [x + c, top, z + e];
      this.face(
        p,
        q,
        [x + c, low, z + e],
        [x + a, low, z + b],
        [(e - b) / norm, 0, (a - c) / norm],
        col,
        finish,
      );
      this.face([x, top, z], p, q, [x, top, z], [0, 1, 0], col, finish);
      if (h > 0.3)
        this.face(
          [x, low, z],
          [x + a, low, z + b],
          [x + c, low, z + e],
          [x, low, z],
          [0, -1, 0],
          col,
          finish,
        );
    }
  }
  cylinder(x, y, z, r, h, col, finish = 0, steps = 3) {
    this.round(x, y, z, 2 * r, h, 2 * r, r, col, finish, steps);
  }
  ring(x, y, z, w, d, r, thick, h, col, finish = 0, steps = 7) {
    const out = outline(w, d, r, steps),
      inner = outline(w - 2 * thick, d - 2 * thick, r - thick, steps);
    const a = y - h * 0.5,
      b = y + h * 0.5;
    for (let j = 0; j < out.length; j++) {
      const k = (j + 1) % out.length;
      const p = (pt, H) => [x + pt[0], H, z + pt[1]];
      const v = out[j],
        u = out[k],
        e = inner[j],
        f = inner[k];
      const length = Math.hypot(v[0] - u[0], v[1] - u[1]);
      if (length < 0.0001) continue;
      const norm = [(u[1] - v[1]) / length, 0, (v[0] - u[0]) / length];
      this.face(p(v, a), p(u, a), p(u, b), p(v, b), norm, col, finish);
      this.face(p(v, b), p(u, b), p(f, b), p(e, b), [0, 1, 0], col, finish);
      if (h > 0.14) {
        this.face(
          p(e, a),
          p(f, a),
          p(f, b),
          p(e, b),
          norm.map((t) => -t),
          col,
          finish,
        );
        this.face(p(v, a), p(u, a), p(f, a), p(e, a), [0, -1, 0], col, finish);
      }
    }
  }
  circle(x, y, z, r, t, h, col, finish = 0, steps = 12) {
    this.ring(x, y, z, 2 * r, 2 * r, r, t, h, col, finish, steps);
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('paint', new T.Float32BufferAttribute(this.paint, 4));
    g.setIndex(this.indices);
    return g;
  }
  mesh(parent, mat) {
    const o = new T.Mesh(this.build(), mat);
    parent.add(o);
    return o;
  }
}
export function makeInstances(parent, geom, mat, count) {
  const root = new T.InstancedMesh(geom, mat, count);
  root.frustumCulled = false;
  parent.add(root);
  const temp = new T.Object3D();
  root.put = (i, x, y, z, rot = 0, w = 1, h = 1, d = 1) => {
    temp.position.set(x, y, z);
    temp.rotation.set(0, rot, 0);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    root.setMatrixAt(i, temp.matrix);
  };
  return root;
}
export function glowPoints(root, list, uniforms) {
  const geom = new T.BufferGeometry();
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      list.flatMap(([x, y, z]) => [x, y, z]),
      3,
    ),
  );
  geom.setAttribute(
    'shade',
    new T.Float32BufferAttribute(
      list.flatMap((p) => [...color(p[4]), p[3]]),
      4,
    ),
  );
  const points = new T.Points(
    geom,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `attribute vec4 shade;varying vec3 tint;uniform float pixels,day;
   void main(){
     vec4 view=modelViewMatrix*vec4(position,1.);
     gl_PointSize=clamp(shade.w*pixels/max(1.,-view.z),2.,94.);
     gl_Position=projectionMatrix*view;
     tint=shade.rgb*(1.-.88*day);
   }`,
      fragmentShader: `varying vec3 tint;
   void main(){float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(tint,(.73*exp(-r*5.)+.26*exp(-r*r*6.)+1.-smoothstep(.02,.11,r))*(1.-smoothstep(.7,1.,r)));}`,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 5;
  root.add(points);
  return points;
}

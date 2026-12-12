/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tau } from './math.js';
export const V = (pt) => new T.Vector3(...pt);
export function mount(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0, cast = true) {
  const o = new T.Mesh(geometry, material);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
export const metal = (color, metalness = 0.32, roughness = 0.51, extra = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const lit = (color, power = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) });
export function canvasMap(width, height, paint, srgb = true) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  paint(c.getContext('2d'), width, height);
  const tex = new T.CanvasTexture(c);
  if (srgb) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function tiled(tex, x = 1, z = 1) {
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(x, z);
  return tex;
}
export function plate(parent, map, w, h, x, y, z, yaw = 0, pitch = 0, flat = false) {
  const mat = flat ? new T.MeshBasicMaterial() : metal(0xffffff, 0.08, 0.68);
  Object.assign(mat, {
    map,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const o = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z, false);
  o.rotation.set(pitch, yaw, 0, 'YXZ');
  return o;
}
export function sign(parent, text, w, h, pos, rotY = 0, color = '#fff', pitch = 0, flat = false) {
  const height = 128,
    width = Math.max(height, Math.min(2048, Math.round((height * w) / h)));
  const tex = canvasMap(width, height, (c, a, b) => {
    c.fillStyle = color;
    c.font = 'bold 100px Arial, sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.scale(a / Math.max(1, c.measureText(text).width + 8), 1.2);
    c.fillText(text, (c.measureText(text).width + 8) / 2, b / 2.26);
  });
  return plate(parent, tex, w, h, ...pos, rotY, pitch, flat);
}
// Compile primitive placements into one instance buffer per geometry and finish.
// All transforms are local to the moving machine, so cables, doors and arms can
// move as independent groups without rebuilding the static parts.
export class Fabric {
  constructor() {
    this.stock = new Map();
    this.paint = metal(0xffffff, 0.19, 0.58);
    this.rotor = new T.Object3D();
    this.unit = new T.Vector3(0, 1, 0);
  }
  stockShape(key, create) {
    if (!this.stock.has(key)) this.stock.set(key, create());
    return this.stock.get(key);
  }
  batch(parent, shadows = true) {
    const groups = new Map(),
      fabric = this;
    const o = fabric.rotor;
    const shape = (id, fn) => fabric.stockShape(id, fn);
    const cube = shape('cube', () => new T.BoxGeometry());
    const cylinder = (steps) => shape('pipe' + steps, () => new T.CylinderGeometry(1, 1, 1, steps));
    const ballShape = (n) =>
      shape('ball' + n, () => new T.SphereGeometry(1, n, Math.max(5, Math.round(n / 2))));
    function place(g, finish) {
      const [mat, tint] = Array.isArray(finish)
        ? finish
        : finish?.isMaterial
          ? [finish, null]
          : [fabric.paint, finish];
      const id = g.uuid + mat.uuid;
      if (!groups.has(id)) groups.set(id, { g, mat, matrices: [], colors: [] });
      const { matrices, colors } = groups.get(id);
      o.updateMatrix();
      matrices.push(o.matrix.clone());
      colors.push(tint);
    }
    function solid(g, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz, 'YXZ');
      o.scale.set(w, h, d);
      place(g, col);
    }
    function link(g, a, b, w, d, col) {
      const v = V(b).sub(V(a)),
        h = v.length();
      if (h < 0.000001) return;
      o.position.copy(V(a)).addScaledVector(v, 0.5);
      o.quaternion.setFromUnitVectors(fabric.unit, v.normalize());
      o.scale.set(w, h, d);
      place(g, col);
    }
    const data = {
      box: (...args) => solid(cube, ...args),
      pipe: (a, b, r, c, steps = 10) => link(cylinder(steps), a, b, r, r, c),
      beam: (a, b, w, c, d = w) => link(cube, a, b, w, d, c),
      disc: (x, y, z, r, h, c, n = 16, rx = 0, ry = 0, rz = 0) =>
        solid(cylinder(n), x, y, z, r, h, r, c, rx, ry, rz),
      ball: (x, y, z, w, h, d, c, n = 16, rx = 0, ry = 0, rz = 0) =>
        solid(ballShape(n), x, y, z, w, h, d, c, rx, ry, rz),
      round: (x, y, z, w, h, d, r, c, rx = 0, ry = 0, rz = 0, steps = 1) => {
        const geom = shape(
          ['r', w, h, d, r, steps].join('/'),
          () => new RoundedBoxGeometry(w, h, d, steps, r),
        );
        solid(geom, x, y, z, 1, 1, 1, c, rx, ry, rz);
      },
      hoop: (x, y, z, r, t, c, rx = 0, ry = 0, rz = 0, n = 36) => {
        const geom = shape(['t', r, t, n].join('/'), () => new T.TorusGeometry(r, t, 6, n));
        solid(geom, x, y, z, 1, 1, 1, c, rx, ry, rz);
      },
      custom: solid,
      flush() {
        const parts = [],
          tmp = new T.Color();
        for (const { g, mat, matrices, colors } of groups.values()) {
          const obj = new T.InstancedMesh(g, mat, matrices.length);
          const tinted = colors.some((c) => c != null);
          for (let i = 0; i < matrices.length; i++) {
            obj.setMatrixAt(i, matrices[i]);
            if (tinted) obj.setColorAt(i, tmp.set(colors[i] ?? 0xffffff));
          }
          obj.castShadow = shadows;
          obj.receiveShadow = true;
          obj.computeBoundingSphere();
          parent.add(obj);
          parts.push(obj);
        }
        groups.clear();
        return parts;
      },
    };
    return data;
  }
}
export function rail(parent, pts, r, mat, count = 0, closed = false, smooth = false, sides = 8) {
  const curve = new T.CatmullRomCurve3(pts.map(V), closed, 'catmullrom', smooth ? 0.5 : 0.03);
  const g = new T.TubeGeometry(curve, count || Math.max(12, pts.length * 4), r, sides, closed);
  const obj = mesh(parent, g, mat, 0, 0, 0, false);
  obj.userData.curve = curve;
  return obj;
}
export function trace(parent, pts, color, opacity = 0.8, loop = false) {
  const geom = new T.BufferGeometry().setFromPoints(pts.map(V));
  const obj = new (loop ? T.LineLoop : T.Line)(
    geom,
    new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
  parent.add(obj);
  return obj;
}
export function glints(parent, lights, pixels, power = 1) {
  const g = new T.BufferGeometry();
  const color = new T.Color();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lights.flatMap((p) => p.slice(0, 3)),
      3,
    ),
  );
  g.setAttribute(
    'lamp',
    new T.Float32BufferAttribute(
      lights.flatMap((p) => [...color.set(p[4]).toArray(), p[3]]),
      4,
    ),
  );
  const mat = new T.ShaderMaterial({
    uniforms: { pixels, power: { value: power } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 lamp; varying vec3 light;
    uniform float pixels,power;
    void main(){
    vec4 v=modelViewMatrix*vec4(position,1.);
    float size=pixels*lamp.w*projectionMatrix[1][1]*.5/max(.05,-v.z);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(size,2.,180.);
    light=lamp.rgb*power*clamp(size*.4,.22,1.)*step(.0001,lamp.w);
    }`,
    fragmentShader: `varying vec3 light;
    void main(){
       vec2 d=gl_PointCoord*2.-1.;
       float r=dot(d,d);
       gl_FragColor=vec4(light*(4.6*exp(-r*385.)+1.2*exp(-r*47.)+.22*exp(-r*5.)),1.);
    }`,
  });
  const obj = new T.Points(g, mat);
  obj.renderOrder = 6;
  parent.add(obj);
  return obj;
}
export function contour(rows, close = true) {
  const cols = rows[0].length;
  const pos = [],
    uv = [],
    idx = [];
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < cols; j++) {
      pos.push(...rows[i][j]);
      uv.push(j / (cols - 1), i / (rows.length - 1));
      if (i > 0 && (j > 0 || close)) {
        const b = i * cols + j,
          a = j === 0 ? b + cols - 1 : b - 1;
        idx.push(a - cols, b - cols, b, b, a, a - cols);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
export function lathe(profile, sides = 40) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    sides,
    0,
    tau,
  );
}
// Combine repeated, rigid subassemblies while retaining the animated parent
// transforms. Only pass parts whose local instances and visibility are fixed.
// The returned updater changes matrices in place. Travel bounds are expressed
// in the parent coordinate system, including the maximum rotational sweep.
export function batchMotion(root, parts, travel) {
  const groups = new Map();
  for (const part of parts) {
    if (!part.isInstancedMesh) continue;
    const key = [
      part.geometry.uuid,
      part.material.uuid,
      part.castShadow,
      part.receiveShadow,
      !!part.instanceColor,
    ].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  }
  const transforms = new Map(),
    batches = [];
  const inverse = new T.Matrix4(),
    scratch = new T.Matrix4(),
    color = new T.Color();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const first = group[0];
    const count = group.reduce((n, item) => n + item.count, 0);
    const batch = new T.InstancedMesh(first.geometry, first.material, count);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const placements = [];
    for (const part of group) {
      const anchor = part.parent;
      if (!transforms.has(anchor)) transforms.set(anchor, new T.Matrix4());
      const pose = transforms.get(anchor);
      part.updateMatrix();
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, scratch);
        if (part.instanceColor) {
          part.getColorAt(i, color);
          batch.setColorAt(placements.length, color);
        }
        placements.push({ pose, local: new T.Matrix4().multiplyMatrices(part.matrix, scratch) });
      }
      part.removeFromParent();
      part.dispose();
    }
    root.add(batch);
    batches.push({ batch, placements });
  }
  function sync() {
    root.updateWorldMatrix(true, false);
    inverse.copy(root.matrixWorld).invert();
    for (const [node, matrix] of transforms) {
      node.updateWorldMatrix(true, false);
      matrix.multiplyMatrices(inverse, node.matrixWorld);
    }
    for (const { batch, placements } of batches) {
      for (let i = 0; i < placements.length; i++) {
        const { pose, local } = placements[i];
        batch.setMatrixAt(i, scratch.multiplyMatrices(pose, local));
      }
      batch.instanceMatrix.needsUpdate = true;
    }
  }
  sync();
  for (const { batch } of batches) {
    batch.computeBoundingSphere();
    batch.boundingSphere.radius += travel;
  }
  return sync;
}

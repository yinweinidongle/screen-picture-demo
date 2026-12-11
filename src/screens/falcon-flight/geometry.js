import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const tau = 2 * Math.PI;
export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export const finish = (color, metalness = 0.26, roughness = 0.54) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
export const luminous = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
export function box(parent, material, x, y, z, w, h, d) {
  return mesh(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
}
export function cylinder(
  parent,
  material,
  bottom,
  top,
  r0,
  r1 = r0,
  x = 0,
  z = 0,
  sides = 36,
  open = false,
) {
  return mesh(
    parent,
    new T.CylinderGeometry(r1, r0, top - bottom, sides, 1, open, -Math.PI),
    material,
    x,
    (top + bottom) / 2,
    z,
  );
}
const up = new T.Vector3(0, 1, 0);
export function beam(parent, material, a, b, width, round = false) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b);
  const dir = end.clone().sub(start);
  const length = dir.length();
  const part = round
    ? cylinder(parent, material, 0, length, width / 2, width / 2, 0, 0, 8)
    : box(parent, material, 0, 0, 0, width, length, width);
  part.position.copy(start.lerp(end, 0.5));
  part.quaternion.setFromUnitVectors(up, dir.normalize());
  return part;
}
export function profile(parent, material, points, segments = 64) {
  return mesh(
    parent,
    new T.LatheGeometry(
      points.map(([y, r]) => new T.Vector2(r, y)),
      segments,
    ),
    material,
  );
}
// Bake transform hierarchies just once. Keep moving subassemblies in separate batches.
export function batch(root) {
  const buckets = new Map();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse((child) => {
    if (!child.isMesh) return;
    const geom = child.geometry;
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, child.matrixWorld));
    if (!buckets.has(child.material)) buckets.set(child.material, []);
    buckets.get(child.material).push(geom);
  });
  root.clear();
  for (const [mat, list] of buckets) {
    if (list.length === 1) {
      mesh(root, list[0], mat);
      continue;
    }
    const geometry = mergeGeometries(list);
    mesh(root, geometry, mat);
    list.forEach((g) => g.dispose());
  }
}
export function paint(width, height, render) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  render(canvas.getContext('2d'), width, height);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
export function release(scene) {
  const meshes = new Set(),
    materials = new Set(),
    textures = new Set();
  scene.traverse((obj) => {
    if (obj.geometry) meshes.add(obj.geometry);
    if (obj.material) materials.add(obj.material);
  });
  for (const mat of materials) {
    if (mat.map) textures.add(mat.map);
    for (const item of Object.values(mat.uniforms ?? {}))
      if (item.value?.isTexture) textures.add(item.value);
    mat.dispose();
  }
  for (const item of [...meshes, ...textures]) item.dispose();
}

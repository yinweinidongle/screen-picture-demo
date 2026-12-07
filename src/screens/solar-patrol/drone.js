/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const metal = (color, metalness, roughness) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
function cabin() {
  const sections = [
    [-0.64, 0.14, 0.13],
    [-0.53, 0.31, 0.19],
    [-0.24, 0.38, 0.225],
    [0.19, 0.385, 0.21],
    [0.48, 0.325, 0.16],
    [0.63, 0.235, 0.11],
    [0.67, 0.1, 0.065],
  ];
  const pos = [],
    indices = [];
  sections.forEach(([z, w, h], i) => {
    for (let j = 0; j <= 24; j++) {
      const a = (j / 24) * Math.PI * 2;
      const pow = (n) => Math.sign(n) * Math.pow(Math.abs(n), 0.59);
      pos.push(pow(Math.cos(a)) * w, 0.09 + pow(Math.sin(a)) * h, z);
      if (i && j) {
        const p = i * 25 + j;
        indices.push(p - 26, p - 25, p, p - 26, p, p - 1);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function propWash() {
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const ctx = c.getContext('2d');
  for (let r = 15; r < 94; r += 1) {
    for (let i = 0; i < 2; i++) {
      const start = i * Math.PI + 0.16 + r / 320;
      ctx.strokeStyle = 'rgba(27,33,39,' + (0.11 + (0.22 * r) / 94) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(96, 96, r, start, start + 2.35);
      ctx.stroke();
    }
  }
  return new T.CanvasTexture(c);
}

export function createDrone() {
  const drone = new T.Group(),
    buckets = new Map();
  const skin = metal(0xe7e7dc, 0.32, 0.29),
    graphite = metal(0x262d33, 0.53, 0.32),
    carbon = metal(0x151d24, 0.48, 0.44),
    silver = metal(0xbcc5c5, 0.88, 0.25),
    gold = metal(0xf2ac2c, 0.45, 0.31),
    rubber = metal(0x101519, 0.08, 0.74);
  const glass = new T.MeshPhysicalMaterial({
    color: 0x123340,
    metalness: 0.5,
    roughness: 0.09,
    clearcoat: 1,
  });
  const led = (color) =>
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3 });
  const red = led(0xff3220),
    green = led(0x55ffc5),
    emitter = led(0xabfff0);
  const helper = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  function part(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    helper.position.set(x, y, z);
    helper.rotation.set(rx, ry, rz);
    helper.scale.setScalar(1);
    helper.updateMatrix();
    geo.applyMatrix4(helper.matrix);
    if (!buckets.has(mat)) buckets.set(mat, []);
    if (geo.index) {
      const copy = geo.toNonIndexed();
      geo.dispose();
      geo = copy;
    }
    for (const key of Object.keys(geo.attributes))
      if (!['position', 'normal'].includes(key)) geo.deleteAttribute(key);
    buckets.get(mat).push(geo);
  }
  function box(mat, x, y, z, w, h, d, round = 0.025, rx = 0, ry = 0, rz = 0) {
    part(new RoundedBoxGeometry(w, h, d, 2, round), mat, x, y, z, rx, ry, rz);
  }
  function cyl(mat, x, y, z, top, bottom, h, rx = 0) {
    part(new T.CylinderGeometry(top, bottom, h, 24), mat, x, y, z, rx);
  }
  function rod(mat, a, b, r, r2 = r) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      delta = end.clone().sub(start);
    const geom = new T.CylinderGeometry(r2, r, delta.length(), 12);
    geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, delta.normalize()));
    const mid = start.lerp(end, 0.5);
    part(geom, mat, mid.x, mid.y, mid.z);
  }
  part(cabin(), skin, 0, 0, 0);
  box(graphite, 0, -0.075, -0.01, 0.69, 0.21, 1.13, 0.085);
  box(graphite, 0, 0.28, -0.14, 0.52, 0.085, 0.64, 0.055);
  box(skin, 0, 0.318, -0.1, 0.46, 0.068, 0.55, 0.038);
  box(gold, 0, 0.353, -0.13, 0.13, 0.012, 0.45, 0.005);
  for (let i = 0; i < 8; i++) {
    box(carbon, -0.13 + i * 0.037, 0.281, 0.31, 0.018, 0.016, 0.12, 0.005, -0.18);
    box(graphite, -0.22 + i * 0.063, 0.1, -0.584, 0.028, 0.16, 0.055, 0.008);
  }
  const hubs = [];
  for (const side of [-1, 1]) {
    box(graphite, side * 0.327, 0.048, 0.02, 0.1, 0.235, 0.85, 0.05);
    for (let j = 0; j < 7; j++)
      box(carbon, side * 0.376, 0.086, 0.12 - j * 0.063, 0.019, 0.095, 0.025, 0.006, 0.35);
    for (const fore of [-1, 1]) {
      const hx = side * (fore > 0 ? 0.93 : 1.04),
        hz = fore * (fore > 0 ? 0.68 : 0.73);
      const root = [side * 0.29, 0.055, fore * 0.36];
      rod(graphite, root, [hx, 0.18, hz], 0.087, 0.063);
      rod(silver, [side * 0.38, 0.103, fore * 0.4], [side * 0.51, 0.13, fore * 0.46], 0.088, 0.08);
      rod(carbon, [side * 0.3, -0.03, fore * 0.22], [hx, 0.14, hz], 0.039, 0.044);
      cyl(carbon, hx, 0.18, hz, 0.11, 0.09, 0.19);
      cyl(silver, hx, 0.273, hz, 0.097, 0.11, 0.035);
      cyl(side < 0 ? red : green, hx, 0.11, hz, 0.091, 0.074, 0.029);
      cyl(carbon, hx, 0.305, hz, 0.06, 0.072, 0.08);
      cyl(silver, hx, 0.316, hz, 0.065, 0.078, 0.025);
      cyl(graphite, hx, 0.362, hz, 0.043, 0.058, 0.064);
      rod(gold, [hx * 0.81, 0.16, hz * 0.83], [hx * 0.86, 0.168, hz * 0.87], 0.069, 0.066);
      hubs.push([hx, 0.369, hz]);
      rod(
        graphite,
        [side * 0.25, -0.125, fore * 0.34],
        [side * 0.45, -0.56, fore * 0.42],
        0.043,
        0.024,
      );
      rod(
        silver,
        [side * 0.28, -0.19, fore * 0.35],
        [side * 0.33, -0.29, fore * 0.38],
        0.043,
        0.038,
      );
      cyl(glass, side * 0.185, 0.082, fore * 0.607, 0.058, 0.068, 0.058, Math.PI / 2);
    }
    rod(rubber, [side * 0.45, -0.56, -0.54], [side * 0.45, -0.56, 0.55], 0.033);
    box(graphite, side * 0.147, -0.235, 0.29, 0.056, 0.28, 0.14, 0.025);
    cyl(silver, side * 0.148, -0.31, 0.29, 0.058, 0.058, 0.075, 0);
  }
  box(carbon, 0, -0.33, 0.3, 0.27, 0.23, 0.25, 0.07);
  cyl(glass, 0, -0.335, 0.425, 0.09, 0.085, 0.075, Math.PI / 2);
  cyl(silver, 0, -0.435, 0, 0.095, 0.11, 0.08);
  cyl(emitter, 0, -0.48, 0, 0.082, 0.08, 0.018);
  for (const side of [-1, 1]) {
    box(skin, side * 0.321, 0.13, 0.31, 0.077, 0.105, 0.27, 0.021, -0.09);
    for (const fore of [-1, 1]) cyl(silver, side * 0.224, 0.256, fore * 0.36, 0.017, 0.017, 0.014);
    cyl(glass, side * 0.092, -0.34, 0.451, 0.04, 0.048, 0.035, Math.PI / 2);
  }
  const badge = document.createElement('canvas');
  badge.width = 256;
  badge.height = 64;
  const ink = badge.getContext('2d');
  ink.fillStyle = '#242b2e';
  ink.fillRect(0, 0, 256, 64);
  ink.fillStyle = '#e3ac36';
  ink.fillRect(5, 5, 12, 54);
  ink.fillStyle = '#e6e9e1';
  ink.font = 'bold 34px sans-serif';
  ink.fillText('HF / 07', 27, 46);
  ink.fillStyle = '#c5c9c2';
  for (let i = 0; i < 7; i++) ink.fillRect(172 + i * 10, 13, 3 + (i % 3), 37);
  const decal = new T.CanvasTexture(badge);
  decal.colorSpace = T.SRGBColorSpace;
  const label = new T.MeshBasicMaterial({ map: decal });
  for (const side of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(0.39, 0.098), label);
    face.rotation.y = (side * Math.PI) / 2;
    face.position.set(side * 0.383, 0.107, -0.089);
    drone.add(face);
  }
  for (const [mat, geoms] of buckets) {
    const merged = mergeGeometries(geoms);
    const mesh = new T.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    drone.add(mesh);
    geoms.forEach((g) => g.dispose());
  }
  const trail = new T.MeshBasicMaterial({
    map: propWash(),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const bladeMat = metal(0x242b30, 0.3, 0.5),
    rotors = [];
  const bladeShape = new T.Shape();
  bladeShape.moveTo(0, -0.021);
  bladeShape.quadraticCurveTo(0.25, -0.095, 0.47, -0.06);
  bladeShape.quadraticCurveTo(0.54, -0.018, 0.535, 0.015);
  bladeShape.lineTo(0.22, 0.046);
  bladeShape.lineTo(0, 0.021);
  bladeShape.closePath();
  const blade = new T.ExtrudeGeometry(bladeShape, { depth: 0.013, bevelEnabled: false });
  blade.rotateX(-Math.PI / 2);
  const bladeColors = [],
    bladeColor = new T.Color(),
    positions = blade.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    bladeColor.setHex(positions.getX(i) > 0.46 ? 0xd7b968 : 0x333b40);
    bladeColors.push(bladeColor.r, bladeColor.g, bladeColor.b);
  }
  blade.setAttribute('color', new T.Float32BufferAttribute(bladeColors, 3));
  bladeMat.color.setHex(0xffffff);
  bladeMat.vertexColors = true;
  bladeMat.side = T.DoubleSide;
  const disc = new T.PlaneGeometry(1.09, 1.09);
  disc.rotateX(-Math.PI / 2);
  for (const [x, y, z] of hubs) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.add(new T.Mesh(blade, bladeMat));
    const second = new T.Mesh(blade, bladeMat);
    second.rotation.y = Math.PI;
    g.add(second);
    const blur = new T.Mesh(disc, trail);
    blur.position.y = 0.016;
    g.add(blur);
    drone.add(g);
    rotors.push(g);
  }
  return {
    drone,
    rotate(time) {
      rotors.forEach((rotor, i) => (rotor.rotation.y = i + time * (i % 2 ? 1 : -1) * 46));
    },
  };
}

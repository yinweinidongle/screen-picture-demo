/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { airframeFinishes } from './finishes.js';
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
  const profile = new T.CatmullRomCurve3(
    sections.map(([z, w, h]) => new T.Vector3(w, h, z)),
    false,
    'centripetal',
  );
  const pos = [],
    indices = [],
    segments = 40,
    rings = 30;
  for (let i = 0; i <= rings; i++) {
    const section = profile.getPoint(i / rings);
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2,
        shape = (n) => Math.sign(n) * Math.abs(n) ** 0.63;
      pos.push(shape(Math.cos(a)) * section.x, 0.09 + shape(Math.sin(a)) * section.y, section.z);
      if (i) {
        const a = (i - 1) * segments + j,
          b = (i - 1) * segments + ((j + 1) % segments);
        indices.push(a, b, b + segments, a, b + segments, a + segments);
      }
    }
  }
  for (const i of [0, rings]) {
    const end = profile.getPoint(i / rings),
      center = pos.length / 3;
    pos.push(0, 0.09, end.z);
    for (let j = 0; j < segments; j++) {
      const a = i * segments + j,
        b = i * segments + ((j + 1) % segments);
      indices.push(center, i === 0 ? b : a, i === 0 ? a : b);
    }
  }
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
  ctx.translate(96, 96);
  ctx.scale(170, 170);
  // Integrate a pair of graphite blades through a short camera exposure.
  for (let sample = 0; sample < 18; sample++)
    for (let blade = 0; blade < 2; blade++) {
      ctx.save();
      ctx.rotate(blade * Math.PI + (1.42 * sample) / 17);
      ctx.beginPath();
      ctx.moveTo(0.012, -0.019);
      ctx.quadraticCurveTo(0.26, -0.078, 0.505, -0.047);
      ctx.quadraticCurveTo(0.55, -0.025, 0.536, 0.017);
      ctx.lineTo(0.21, 0.044);
      ctx.lineTo(0.012, 0.019);
      ctx.closePath();
      ctx.fillStyle = sample === 9 ? 'rgba(27,32,35,.48)' : 'rgba(28,34,38,.10)';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = 'rgba(202,201,180,.07)';
      ctx.fillRect(0.498, -0.08, 0.012, 0.16);
      ctx.restore();
    }
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function createDrone() {
  const drone = new T.Group(),
    buckets = new Map();
  const { paint, carbon: weave } = airframeFinishes();
  const skin = new T.MeshPhysicalMaterial({
    color: 0xbac0bd,
    metalness: 0.12,
    roughness: 0.5,
    roughnessMap: paint.roughness,
    normalMap: paint.normal,
    normalScale: new T.Vector2(0.18, 0.18),
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    ior: 1.48,
    vertexColors: true,
  });
  const graphite = new T.MeshPhysicalMaterial({
    color: 0x414a4e,
    metalness: 0.6,
    roughness: 0.37,
    clearcoat: 0.18,
    clearcoatRoughness: 0.28,
  });
  const carbon = new T.MeshPhysicalMaterial({
    color: 0x343b40,
    metalness: 0.15,
    roughness: 0.66,
    roughnessMap: weave.roughness,
    normalMap: weave.normal,
    normalScale: new T.Vector2(0.55, 0.55),
    clearcoat: 0.38,
    clearcoatRoughness: 0.2,
  });
  const silver = new T.MeshPhysicalMaterial({
    color: 0xbcc4c5,
    metalness: 0.94,
    roughness: 0.3,
    anisotropy: 0.55,
  });
  const gold = metal(0xc89036, 0.44, 0.37),
    rubber = metal(0x242a29, 0.01, 0.83);
  const glass = new T.MeshPhysicalMaterial({
    color: 0x102329,
    metalness: 0.12,
    roughness: 0.07,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
    iridescence: 0.31,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 270,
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
    const position = geo.getAttribute('position'),
      normals = geo.getAttribute('normal');
    const uv = [],
      colors = [];
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const nx = Math.abs(normals.getX(i)),
        ny = Math.abs(normals.getY(i)),
        nz = Math.abs(normals.getZ(i));
      // Use metre-scaled UVs on the merged hardware, including the lofted shell.
      uv.push((nx > nz && nx > ny ? z : x) * 3, (ny > nx && ny > nz ? z : y) * 3);
      if (mat === skin) {
        const batteryDistance = Math.hypot(
          Math.max(0, Math.abs(x) - 0.235),
          Math.max(0, Math.abs(z + 0.12) - 0.27),
          y - 0.28,
        );
        const seal = Math.exp(-Math.pow((y + 0.026) / 0.045, 2));
        const ao = 1 - 0.23 * Math.exp(-batteryDistance * 15) - 0.12 * seal;
        colors.push(ao, ao, ao);
      }
    }
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (colors.length) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    for (const key of Object.keys(geo.attributes))
      if (!['position', 'normal', 'color', 'uv'].includes(key)) geo.deleteAttribute(key);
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
  box(graphite, 0, 0.275, -0.13, 0.5, 0.076, 0.65, 0.037);
  box(graphite, 0, 0.31, -0.13, 0.465, 0.038, 0.61, 0.019);
  for (const z of [-0.355, 0.092])
    for (const x of [-0.18, 0.18]) {
      cyl(silver, x, 0.332, z, 0.013, 0.013, 0.006);
      box(carbon, x, 0.336, z, 0.014, 0.002, 0.003, 0.001);
    }
  for (const x of [-0.165, 0.165]) box(gold, x, 0.332, -0.16, 0.014, 0.004, 0.27, 0.001);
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
      rod(carbon, root, [hx, 0.18, hz], 0.087, 0.063);
      rod(silver, [side * 0.38, 0.103, fore * 0.4], [side * 0.51, 0.13, fore * 0.46], 0.088, 0.08);
      rod(carbon, [side * 0.3, -0.03, fore * 0.22], [hx, 0.14, hz], 0.039, 0.044);
      cyl(carbon, hx, 0.18, hz, 0.11, 0.09, 0.19);
      cyl(silver, hx, 0.273, hz, 0.097, 0.11, 0.035);
      cyl(side < 0 ? red : green, hx, 0.11, hz, 0.091, 0.074, 0.029);
      cyl(carbon, hx, 0.305, hz, 0.06, 0.072, 0.08);
      cyl(silver, hx, 0.316, hz, 0.065, 0.078, 0.025);
      cyl(graphite, hx, 0.362, hz, 0.043, 0.058, 0.064);
      rod(gold, [hx * 0.81, 0.16, hz * 0.83], [hx * 0.86, 0.168, hz * 0.87], 0.069, 0.066);
      for (let k = 0; k < 8; k++) {
        const angle = (k * Math.PI) / 4;
        cyl(
          graphite,
          hx + 0.078 * Math.sin(angle),
          0.29,
          hz + 0.078 * Math.cos(angle),
          0.009,
          0.009,
          0.01,
        );
      }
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
  const label = new T.MeshStandardMaterial({ map: decal, metalness: 0.18, roughness: 0.53 });
  for (const side of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(0.39, 0.098), label);
    face.rotation.y = (side * Math.PI) / 2;
    face.position.set(side * 0.383, 0.107, -0.089);
    drone.add(face);
  }
  // The inspection hatch carries a flush screen-printed service plate.
  const topPlate = new T.Mesh(new T.PlaneGeometry(0.31, 0.086), label);
  topPlate.rotation.x = -Math.PI / 2;
  topPlate.position.set(0, 0.332, -0.14);
  drone.add(topPlate);
  // Flexible harness and the lacquered split line follow the shell profile.
  for (const side of [-1, 1]) {
    const seam = new T.CatmullRomCurve3(
      [
        [-0.52, 0.303],
        [-0.27, 0.372],
        [0.04, 0.383],
        [0.28, 0.365],
        [0.48, 0.314],
        [0.6, 0.247],
      ].map(([z, x]) => new T.Vector3(side * x, 0.095, z)),
    );
    part(new T.TubeGeometry(seam, 30, 0.0065, 6, false), rubber, 0, 0, 0);
    const harness = new T.CatmullRomCurve3(
      [
        [side * 0.24, -0.1, 0.13],
        [side * 0.21, -0.19, 0.21],
        [side * 0.13, -0.24, 0.2],
        [side * 0.1, -0.3, 0.25],
      ].map((a) => new T.Vector3(...a)),
    );
    part(new T.TubeGeometry(harness, 16, 0.012, 6, false), rubber, 0, 0, 0);
    cyl(silver, side * 0.17, 0.075, 0.619, 0.066, 0.061, 0.026, Math.PI / 2);
    cyl(carbon, side * 0.17, 0.075, 0.641, 0.056, 0.06, 0.023, Math.PI / 2);
    cyl(glass, side * 0.17, 0.075, 0.658, 0.042, 0.05, 0.022, Math.PI / 2);
  }
  for (const [mat, geoms] of buckets) {
    const merged = mergeGeometries(geoms);
    const mesh = new T.Mesh(merged, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    drone.add(mesh);
    geoms.forEach((g) => g.dispose());
  }
  const trail = new T.MeshStandardMaterial({
    roughness: 0.61,
    metalness: 0.19,
    map: propWash(),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const rotors = [];
  const bladeShape = new T.Shape();
  bladeShape.moveTo(0.012, -0.019);
  bladeShape.quadraticCurveTo(0.26, -0.078, 0.505, -0.047);
  bladeShape.quadraticCurveTo(0.55, -0.025, 0.536, 0.017);
  bladeShape.lineTo(0.21, 0.044);
  bladeShape.lineTo(0.012, 0.019);
  bladeShape.closePath();
  const blade = new T.ExtrudeGeometry(bladeShape, { depth: 0.008, bevelEnabled: false });
  blade.rotateX(-Math.PI / 2);
  const bladeMaterial = new T.MeshStandardMaterial({
    color: 0x32383b,
    roughness: 0.49,
    metalness: 0.21,
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
  });
  const disc = new T.PlaneGeometry(1.09, 1.09);
  disc.rotateX(-Math.PI / 2);
  for (const [x, y, z] of hubs) {
    const g = new T.Group();
    g.position.set(x, y, z);
    for (const angle of [0, Math.PI]) {
      const foil = new T.Mesh(blade, bladeMaterial);
      foil.rotation.y = angle;
      g.add(foil);
    }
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

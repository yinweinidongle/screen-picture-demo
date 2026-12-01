import * as THREE from 'three';
import { applyWorkshopFinishes } from './surfaceFinishes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const up = new THREE.Vector3(0, 1, 0);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const rods = new Map();
const unitPlane = new THREE.PlaneGeometry(1, 1);
const stationCenters = [-9, 0, 9];
const vector = (xyz) => new THREE.Vector3(...xyz);
const rotation = (rx = 0, ry = 0, rz = 0) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
const identity = new THREE.Quaternion();

function roundBar(sides) {
  if (!rods.has(sides)) rods.set(sides, new THREE.CylinderGeometry(1, 1, 1, sides));
  return rods.get(sides);
}

// Collect static pieces by finish. The independently moving carriers keep local transforms.
class Fabrication {
  constructor(parent, name, shadows = true) {
    this.parts = new Map();
    this.group = new THREE.Group();
    this.group.name = name;
    this.shadows = shadows;
    parent.add(this.group);
  }

  shape(geometry, material, at, scale = [1, 1, 1], orientation = identity) {
    if (!this.parts.has(material)) this.parts.set(material, []);
    const transform = new THREE.Matrix4().compose(vector(at), orientation, vector(scale));
    const part = geometry.clone();
    const period = material.userData.finishPeriod;
    if (period) {
      const texcoord = part.attributes.uv;
      const normal = part.attributes.normal;
      const box = geometry === unitBox;
      const lathe = geometry.type === 'CylinderGeometry';
      const phaseU = at[0] * 0.16 + at[2] * 0.31;
      const phaseV = at[2] * 0.22;
      // Each face retains physical grain density across long rails and small clamps.
      for (let i = 0; i < texcoord.count; i++) {
        const u = texcoord.getX(i),
          v = texcoord.getY(i);
        let extentU = 1,
          extentV = 1;
        if (box) {
          extentU = Math.abs(normal.getX(i)) > 0.5 ? scale[2] : scale[0];
          extentV = Math.abs(normal.getY(i)) > 0.5 ? scale[2] : scale[1];
        } else if (lathe) {
          extentU = Math.abs(normal.getY(i)) > 0.99 ? scale[0] * 2 : scale[0] * 2 * Math.PI;
          extentV = Math.abs(normal.getY(i)) > 0.99 ? scale[2] * 2 : scale[1];
        }
        texcoord.setXY(i, phaseU + (u * extentU) / period, phaseV + (v * extentV) / period);
      }
    }
    this.parts.get(material).push(part.applyMatrix4(transform));
  }

  box(material, x, y, z, width, height, depth, orientation = identity) {
    this.shape(unitBox, material, [x, y, z], [width, height, depth], orientation);
  }

  link(material, a, b, width, depth = width, sides = 0) {
    const direction = vector(b).sub(vector(a));
    const length = direction.length();
    if (length < 0.00001) return;
    const center = vector(a).addScaledVector(direction, 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up, direction.normalize());
    this.shape(
      sides ? roundBar(sides) : unitBox,
      material,
      center.toArray(),
      [width, length, depth],
      q,
    );
  }

  tube(material, points, radius, sides = 6) {
    const path = new THREE.CatmullRomCurve3(points.map(vector), false, 'centripetal');
    const geometry = new THREE.TubeGeometry(path, (points.length - 1) * 4, radius, sides, false);
    this.shape(geometry, material, [0, 0, 0]);
    geometry.dispose();
  }

  finish() {
    for (const [material, pieces] of this.parts) {
      // Custom stamped extrusions and standard solid primitives can share a finish.
      const mixed = pieces.some((geometry) => !!geometry.index !== !!pieces[0].index);
      const geometry = mergeGeometries(
        mixed ? pieces.map((g) => (g.index ? g.toNonIndexed() : g)) : pieces,
      );
      geometry.computeBoundingSphere();
      const part = new THREE.Mesh(geometry, material);
      part.name = material.name;
      part.castShadow = this.shadows && !material.transparent && material.emissiveIntensity < 2;
      part.receiveShadow = !material.transparent;
      this.group.add(part);
      pieces.forEach((piece) => piece.dispose());
    }
    this.parts.clear();
    return this.group;
  }
}

function enamel(name, color, roughness, metalness = 0) {
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  material.name = name;
  return material;
}

function canvasTexture(width, height, draw) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function repeat(texture, x, y) {
  if (texture) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(x, y);
  }
  return texture;
}

function paintedGraphic(name, width, height, draw, options = {}) {
  const map = canvasTexture(width, height, draw);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.75, ...options });
  mat.name = name;
  return mat;
}

function warningLabel() {
  return paintedGraphic('Hazard decals', 256, 80, (ctx, w, h) => {
    ctx.fillStyle = '#edc349';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#24292a';
    ctx.beginPath();
    ctx.moveTo(36, 9);
    ctx.lineTo(63, 63);
    ctx.lineTo(7, 63);
    ctx.fill();
    ctx.fillStyle = '#f3d36d';
    ctx.font = 'bold 37px Arial';
    ctx.fillText('!', 30, 57);
    ctx.fillStyle = '#161e24';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('CAUTION', 78, 35);
    ctx.font = '16px Arial';
    ctx.fillText('AUTOMATIC CELL', 78, 60);
  });
}

function makeMaterials() {
  const p = {
    epoxy: enamel('Polished mineral grey epoxy', 0xa4afaf, 0.48, 0.17),
    iron: enamel('Hot rolled graphite steel', 0x373f42, 0.55, 0.54),
    web: enamel('Zinc primed structural steel', 0x909b9c, 0.53, 0.43),
    plate: enamel('Coated machine bed', 0x576560, 0.55, 0.45),
    skin: enamel('Pearl grey powder coat', 0xc6c9bc, 0.52, 0.17),
    warmGray: enamel('Dove grey architecture', 0xb0b6af, 0.78, 0.07),
    seal: enamel('EPDM rubber and expansion joints', 0x343a39, 0.87, 0.03),
    zinc: enamel('Spun galvanised steel', 0xbdc5c5, 0.38, 0.72),
    bright: enamel('Turned alloy surfaces', 0xcfd5d4, 0.25, 0.85),
    dark: enamel('Black phosphate fasteners', 0x2d3436, 0.47, 0.55),
    ochre: enamel('Safety yellow enamel', 0xe3ac30, 0.6, 0.12),
    line: enamel('Traffic yellow floor paint', 0xddb540, 0.64, 0.03),
    white: enamel('Traffic ivory floor paint', 0xc9cebf, 0.7, 0.04),
    red: enamel('Emergency equipment vermilion', 0xbd3f29, 0.46, 0.17),
    mint: enamel('Machinery blue green', 0x738e8c, 0.54, 0.34),
    bin: enamel('Moulded slate parts totes', 0x4a656b, 0.77, 0.08),
    bed: enamel('Anodized transfer carriage', 0x668081, 0.46, 0.6),
    lamp: enamel('LED diffuser', 0xebf1df, 0.54, 0.13),
    amber: enamel('Amber indicator lens', 0xc38c33, 0.31, 0.2),
    green: enamel('Green indicator lens', 0x6bba86, 0.28, 0.15),
    glass: enamel('Translucent wired glazing', 0xcbd9d9, 0.39, 0.17),
    label: warningLabel(),
  };
  p.lamp.emissive.set(0xfff4d8);
  p.lamp.emissiveIntensity = 3.4;
  p.green.emissive.set(0x4ade8b);
  p.green.emissiveIntensity = 0.85;
  p.glass.emissive.set(0xabc5d0);
  p.glass.emissiveIntensity = 0.61;
  p.glass.map = canvasTexture(128, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e4eded');
    g.addColorStop(0.55, '#ced9d8');
    g.addColorStop(1, '#b6c3c1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = 'rgba(255,255,255,.09)';
      ctx.fillRect(x, 0, 1, h);
    }
  });
  applyWorkshopFinishes(p);
  return p;
}

// European wide-flange sections. Axis is selected explicitly so the flanges keep roll.
function column(f, p, x, z, height, width = 0.38) {
  f.box(p.web, x, height / 2, z, 0.07, height, width);
  for (const sign of [-1, 1])
    f.box(p.web, x, height / 2, z + (sign * width) / 2, width, height, 0.055);
  f.box(p.iron, x, 0.05, z, 0.64, 0.1, 0.66);
  f.box(p.ochre, x, 0.48, z, width + 0.1, 0.85, width + 0.1);
  f.box(p.dark, x, 0.26, z, width + 0.107, 0.105, width + 0.107);
  for (const dx of [-0.242, 0.242])
    for (const dz of [-0.24, 0.24])
      f.link(p.dark, [x + dx, 0.1, z + dz], [x + dx, 0.17, z + dz], 0.044, 0.044, 6);
}

function architecture(root, p) {
  const f = new Fabrication(root, '01 • Building envelope', false);
  f.shape(unitPlane, p.epoxy, [0, -0.007, 0.5], [73, 34, 1], rotation(-Math.PI / 2));
  for (const x of [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30])
    f.box(p.seal, x, 0.0005, 0.5, 0.012, 0.003, 33);
  for (const z of [-12, -6, 0, 6, 12]) f.box(p.seal, 0, 0, z, 72, 0.002, 0.014);
  f.box(p.warmGray, 0, 9.44, 0.5, 72.6, 0.13, 33.5);
  for (let x = -35.5; x < 36; x += 0.8) f.box(p.skin, x, 9.345, 0.5, 0.115, 0.105, 33.2);
  for (const z of [-16, 17]) {
    const face = z < 0 ? 1 : -1;
    f.box(p.warmGray, 0, 1.42, z, 72, 2.84, 0.23);
    f.box(p.iron, 0, 0.21, z + face * 0.14, 72, 0.42, 0.095);
    f.box(p.skin, 0, 8.31, z, 72, 2.22, 0.2);
    for (let i = 0; i < 10; i++) {
      const x = -32.4 + i * 7.2;
      for (let j = 0; j < 4; j++) {
        const cx = x - 2.7 + 1.8 * j;
        f.box(p.glass, cx, 5.03, z, 1.74, 4.28, 0.065);
        f.box(p.web, cx - 0.89, 5.02, z + face * 0.04, 0.065, 4.37, 0.15);
      }
      f.box(p.web, x, 4.94, z + face * 0.05, 7.2, 0.075, 0.145);
      for (const y of [1.0, 1.89]) f.box(p.web, x, y, z + face * 0.118, 7.16, 0.019, 0.018);
    }
    for (const y of [2.84, 7.21]) f.box(p.web, 0, y, z, 72, 0.16, 0.29);
  }
  for (const x of [-36, 36]) {
    const face = x < 0 ? 1 : -1;
    f.box(p.warmGray, x, 4.7, 0.5, 0.22, 9.4, 33);
    f.box(p.iron, x + face * 0.13, 0.21, 0.5, 0.05, 0.42, 33);
    for (let z = -14.9; z <= 16; z += 1.65) {
      f.box(p.glass, x + face * 0.133, 6.13, z, 0.055, 2.94, 1.56);
      f.box(p.web, x + face * 0.19, 6.1, z, 0.09, 0.075, 1.58);
    }
    for (const z of [0.12, 9.5]) {
      f.box(p.iron, x + face * 0.19, 2.13, z, 0.09, 4.26, 4.72);
      f.box(p.web, x + face * 0.25, 2.08, z, 0.09, 4.07, 4.44);
      for (let y = 0.26; y < 4.09; y += 0.245)
        f.box(p.zinc, x + face * 0.31, y, z, 0.034, 0.03, 4.4);
      for (const dz of [-2.52, 2.52])
        f.box(p.ochre, x + face * 0.37, 0.88, z + dz, 0.46, 1.76, 0.25);
    }
  }
  f.finish();
  const steel = new Fabrication(root, '02 • Roof trusses and bracing', false);
  for (let x = -35.1; x <= 35.2; x += 7.8) {
    for (const z of [-15.53, 16.53]) column(steel, p, x, z, 8.76, 0.43);
    for (const y of [7.94, 8.94]) {
      steel.box(p.web, x, y, 0.5, 0.245, 0.18, 32.25);
      steel.box(p.skin, x, y - 0.1, 0.5, 0.32, 0.045, 32.3);
    }
    for (let j = 0; j <= 13; j++) {
      const z = -15.52 + j * 2.46;
      steel.box(p.web, x, 8.44, z, 0.117, 1.02, 0.12);
      if (j < 13) steel.link(p.web, [x, 7.99, z], [x, 8.88, z + 2.46], 0.124, 0.135);
    }
    for (const z of [-14.9, -7.3, 0.5, 8.3, 15.6]) {
      steel.box(p.web, x, 9.07, z, 7.8, 0.23, 0.11);
      steel.box(p.web, x, 9.19, z, 7.8, 0.04, 0.24);
    }
    for (const z of [-15.55, 16.55]) {
      steel.link(p.web, [x, 6.65, z], [x, 7.99, z + (z < 0 ? 2.1 : -2.1)], 0.2, 0.21);
    }
  }
  steel.finish();
}

function services(root, p) {
  const f = new Fabrication(root, '03 • Ventilation, busbars and suspended luminaires', false);
  for (const [z, y, r] of [
    [-6.95, 6.5, 0.32],
    [9.8, 7.18, 0.27],
  ]) {
    f.link(p.zinc, [-35.5, y, z], [35.5, y, z], r, r, 24);
    for (let x = -34.4; x < 35; x += 2.05) {
      f.link(p.web, [x - 0.032, y, z], [x + 0.032, y, z], r + 0.019, r + 0.019, 24);
    }
    for (let x = -32.5; x < 35; x += 6.5) {
      f.box(p.web, x, y - r - 0.09, z, 0.075, 0.07, 2 * r + 0.2);
      for (const dz of [-r - 0.065, r + 0.065])
        f.link(p.iron, [x, y - r - 0.09, z + dz], [x, 8.96, z + dz], 0.011, 0.011, 6);
    }
  }
  // Large rectangular returns, access plates and flange clips over the far cells.
  f.box(p.zinc, 0, 5.71, -10.6, 69.0, 0.62, 1.08);
  for (let x = -34; x < 35; x += 2.1) {
    f.box(p.web, x, 5.71, -10.6, 0.042, 0.69, 1.16);
    if (Math.round((x + 34) / 2.1) % 3 === 0) {
      f.box(p.iron, x + 0.73, 5.69, -10.044, 0.72, 0.29, 0.026);
      for (let j = 0; j < 5; j++)
        f.box(p.web, x + 0.73, 5.58 + j * 0.052, -10.012, 0.68, 0.021, 0.026);
    }
  }
  for (const [z, y] of [
    [-3.95, 4.96],
    [4.49, 6.43],
  ]) {
    for (const dz of [-0.24, 0.24]) f.box(p.web, 0, y, z + dz, 67.2, 0.19, 0.043);
    for (let x = -33; x < 33.5; x += 0.57) f.box(p.web, x, y - 0.084, z, 0.069, 0.043, 0.5);
    for (let i = 0; i < 5; i++) {
      f.link(
        i === 0 ? p.mint : p.seal,
        [-33.45, y + 0.008, z - 0.14 + i * 0.069],
        [33.45, y + 0.008, z - 0.14 + i * 0.069],
        0.039,
        0.039,
        8,
      );
    }
    for (let x = -31.2; x < 34; x += 7.8) {
      f.box(p.iron, x, y - 0.13, z, 0.074, 0.042, 0.66);
      for (const dz of [-0.3, 0.3])
        f.link(p.iron, [x, y - 0.12, z + dz], [x, 8.9, z + dz], 0.01, 0.01, 6);
    }
  }
  for (const [z, y] of [
    [-12.8, 6.06],
    [-2.11, 5.83],
    [3.05, 6.25],
    [12.5, 6.3],
  ]) {
    for (let x = -32.9; x <= 34; x += 5.45) {
      const length = 3.95;
      f.box(p.web, x, y, z, length, 0.095, 0.36);
      for (const d of [-0.09, 0.09])
        f.box(p.lamp, x, y - 0.062, z + d, length - 0.13, 0.043, 0.089);
      for (const dx of [-1.35, 1.35])
        f.link(p.iron, [x + dx, y + 0.05, z], [x + dx, 8.96, z], 0.009, 0.009, 5);
      for (const dx of [-length / 2, length / 2])
        f.box(p.skin, x + dx, y - 0.02, z, 0.045, 0.15, 0.38);
    }
  }
  // Utility feeds run at different diameters, with physical unions at each section.
  for (const [z, y, r, mat] of [
    [-13.45, 4.15, 0.071, p.mint],
    [-13.82, 4.28, 0.1, p.red],
    [-14.05, 4.5, 0.065, p.web],
  ]) {
    f.link(mat, [-35, y, z], [35, y, z], r, r, 12);
    for (let x = -33; x < 35; x += 5.5)
      f.link(p.zinc, [x - 0.033, y, z], [x + 0.033, y, z], r + 0.018, r + 0.018, 12);
  }
  f.finish();
}

function traffic(root, p) {
  const f = new Fabrication(root, '04 • Circulation markings and barriers');
  for (const z of [3.85, 5.92, -4.2, -6.08, 10.85, -12.35])
    f.box(p.line, 0, 0.005, z, 69, 0.005, 0.077);
  for (const x of [-23.6, -13.53, 4.52, 22.52, 31.47]) {
    for (const z of [4.89, -5.12]) {
      for (let j = 0; j < 5; j++) f.box(p.white, x + (j - 2) * 0.32, 0.009, z, 0.158, 0.003, 1.63);
    }
  }
  for (const z of [2.95, -2.95]) {
    // Broken demarcation at cell access points.
    for (const x of [-27, -18, -9, 0, 9, 18, 27]) {
      for (const side of [-1, 1]) {
        f.box(p.line, x + side * 2.82, 0.007, z, 1.1, 0.003, 0.065);
      }
    }
  }
  // Guard rails protect the adjacent parts run while leaving access gates open.
  const guard = (x, z, l) => {
    for (const dx of [-l / 2, 0, l / 2]) {
      f.box(p.iron, x + dx, 0.035, z, 0.22, 0.07, 0.23);
      f.box(p.ochre, x + dx, 0.48, z, 0.082, 0.88, 0.082);
      f.box(p.dark, x + dx, 0.29, z, 0.084, 0.091, 0.084);
    }
    for (const y of [0.52, 0.92])
      f.link(p.ochre, [x - l / 2 - 0.05, y, z], [x + l / 2 + 0.05, y, z], 0.046, 0.046, 12);
  };
  for (const x of [-29, -21, -12.8, -4.5, 4.5, 13.0, 22.8, 31]) guard(x, -6.42, 2.53);
  for (const x of [-28.1, 29.8]) guard(x, 7.7, 3.4);
  f.finish();
}

function rollerBed(root, p, name, centerX, centerZ, length) {
  const f = new Fabrication(root, name);
  const half = length / 2;
  // Rollers support longitudinal runners so that wheel wells and powertrain remain accessible.
  for (const z of [-1.24, 1.24]) {
    f.box(p.iron, 0, 0.416, z, length, 0.265, 0.28);
    for (const y of [0.293, 0.52]) {
      f.box(p.web, 0, y, z, length + 0.1, 0.042, 0.358);
    }
    for (let x = -half + 0.5; x <= half - 0.45; x += 0.68) {
      f.link(p.bright, [x, 0.548, z - 0.245], [x, 0.548, z + 0.245], 0.082, 0.082, 12);
      for (const sign of [-1, 1]) {
        f.box(p.plate, x, 0.493, z + sign * 0.227, 0.125, 0.094, 0.072);
        f.box(p.iron, x, 0.463, z + sign * 0.227, 0.18, 0.032, 0.091);
        f.link(p.iron, [x, 0.548, z + sign * 0.24], [x, 0.548, z + sign * 0.271], 0.05, 0.05, 8);
      }
    }
    f.box(p.web, 0, 0.448, z + Math.sign(z) * 0.225, length - 0.06, 0.127, 0.053);
    f.box(p.iron, 0, 0.471, z + Math.sign(z) * 0.259, length - 0.17, 0.053, 0.022);
    for (let x = -half + 1.02; x <= half - 0.75; x += 2.7) {
      f.box(p.plate, x, 0.181, z, 0.177, 0.32, 0.238);
      f.box(p.iron, x, 0.023, z, 0.36, 0.046, 0.36);
      f.box(p.skin, x, 0.398, z + Math.sign(z) * 0.153, 1.5, 0.13, 0.036);
      f.box(p.ochre, x + 0.65, 0.399, z + Math.sign(z) * 0.175, 0.064, 0.126, 0.015);
      for (const dx of [-0.65, 0.65])
        f.link(
          p.dark,
          [x + dx, 0.4, z + Math.sign(z) * 0.175],
          [x + dx, 0.4, z + Math.sign(z) * 0.202],
          0.026,
          0.026,
          6,
        );
    }
  }
  for (let x = -half + 1.05; x < half - 0.75; x += 2.7)
    f.box(p.plate, x, 0.181, 0, 0.128, 0.122, 2.6);
  for (let x = -half + 3; x < half; x += 9) {
    f.box(p.plate, x, 0.34, -1.54, 0.48, 0.34, 0.54);
    f.link(p.mint, [x - 0.31, 0.31, -1.84], [x + 0.32, 0.31, -1.84], 0.175, 0.175, 16);
    for (let j = 0; j < 8; j++)
      f.link(
        p.web,
        [x - 0.27 + j * 0.075, 0.31, -1.84],
        [x - 0.248 + j * 0.075, 0.31, -1.84],
        0.198,
        0.198,
        12,
      );
    f.box(p.iron, x, 0.5, -1.84, 0.195, 0.13, 0.2);
  }
  const bed = f.finish();
  bed.position.set(centerX, 0, centerZ);
}

function conveyor(root, p) {
  rollerBed(root, p, '05 • Main conveyor and roller drives', 0, 0, 55.5);
  const pallets = [],
    bodySupports = [];
  for (let i = 0; i < 3; i++) {
    const cart = new Fabrication(root, 'Transfer skid ' + (i + 1));
    const w = 1.22,
      length = 4.89;
    for (const side of [-1, 1]) {
      const z = side * w;
      cart.box(p.iron, 0, 0.656, z, length, 0.086, 0.248);
      cart.box(p.bed, 0, 0.738, z, length + 0.07, 0.12, 0.322);
      cart.box(p.bright, 0, 0.805, z, length + 0.09, 0.029, 0.344);
      for (const cx of [-2.24, -1.48, 0, 1.48, 2.24]) {
        cart.box(p.dark, cx, 0.714, z + side * 0.17, 0.142, 0.071, 0.031);
        if (Math.abs(cx) === 1.48)
          cart.box(p.ochre, cx, 0.731, z + side * 0.196, 0.35, 0.121, 0.028);
      }
    }
    for (const x of [-2.0, 2.0]) {
      cart.box(p.plate, x, 0.711, 0, 0.2, 0.118, 2.49);
      for (const z of [-0.69, 0.69]) cart.box(p.ochre, x, 0.779, z, 0.17, 0.08, 0.22);
    }
    // Outboard cylinder barrels leave a clear vertical passage for the wheel modules.
    for (const x of [-0.78, 0.78])
      for (const sign of [-1, 1]) {
        const z = sign * 1.42;
        cart.box(p.bed, x, 0.727, sign * 1.32, 0.2, 0.14, 0.28);
        cart.link(p.plate, [x, 0.508, z], [x, 0.932, z], 0.089, 0.089, 12);
        cart.link(p.ochre, [x, 0.899, z], [x, 0.947, z], 0.098, 0.098, 12);
      }
    const group = cart.finish();
    const supports = new Fabrication(group, 'Body datum clamps • sliding rods');
    for (const x of [-0.78, 0.78])
      for (const sign of [-1, 1]) {
        const z = sign * 1.42;
        supports.link(p.bright, [x, 0.563, z], [x, 0.981, z], 0.057, 0.057, 12);
        supports.box(p.ochre, x, 0.961, sign * 1.133, 0.125, 0.068, 0.625);
        supports.box(p.seal, x, 0.9995, sign * 0.835, 0.159, 0.034, 0.118);
      }
    bodySupports.push(supports.finish());
    group.position.x = stationCenters[i];
    pallets.push(group);
  }
  // Squat hydraulic lift cassette sitting between the two roller tracks.
  const base = new Fabrication(root, 'Body marriage lift • stationary hardware');
  base.box(p.iron, 0, 0.055, 0, 3.48, 0.11, 1.4);
  for (const z of [-0.52, 0.52]) base.box(p.web, 0, 0.093, z, 2.79, 0.055, 0.18);
  base.finish();
  const lift = new Fabrication(root, 'Body marriage lift • guided top carriage');
  lift.box(p.web, 0, 0.485, 0, 3.13, 0.12, 1.32);
  for (const z of [-0.52, 0.52]) {
    lift.box(p.iron, 0, 0.55, z, 3.12, 0.05, 0.15);
    for (const x of [-1.1, 1.1]) {
      lift.box(p.ochre, x, 0.703, z, 0.175, 0.267, 0.13);
      lift.link(p.bright, [x, 0.828, z], [x, 0.909, z], 0.056, 0.056, 12);
      lift.box(p.seal, x, 0.921, z, 0.22, 0.044, 0.17);
    }
  }
  const upper = lift.finish();
  // A slider at each end closes the linkage as the vertical table travels.
  const linkage = new THREE.Group();
  linkage.name = 'Scissor arms • fixed-length linkage';
  root.add(linkage);
  const length = 2.6;
  const arms = [];
  for (const z of [-0.52, 0.52])
    for (const sign of [-1, 1]) {
      const member = new THREE.Mesh(new THREE.BoxGeometry(length, 0.086, 0.093), p.ochre);
      member.name = 'Scissor member';
      member.castShadow = true;
      member.receiveShadow = true;
      member.position.z = z + sign * 0.049;
      linkage.add(member);
      arms.push({ member, sign });
    }
  function alignLift() {
    const bottom = 0.121,
      top = 0.425 + upper.position.y;
    const angle = Math.asin(THREE.MathUtils.clamp((top - bottom) / length, -1, 1));
    for (const { member, sign } of arms) {
      member.rotation.z = sign * angle;
      member.position.y = (top + bottom) * 0.5;
    }
  }
  alignLift();
  return { pallets, bodySupports, lift: upper, alignLift };
}

function stationGraphics(index, door = false) {
  const names = ['BODY IN WHITE · WELDING', 'CHASSIS MARRIAGE', 'OPTICAL METROLOGY'];
  return paintedGraphic(
    door ? 'Door fitment station plate D01' : 'Enamel station plate A-0' + (index + 1),
    768,
    200,
    (ctx, w, h) => {
      ctx.fillStyle = '#e3e5d9';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e3aa31';
      ctx.fillRect(0, 0, 19, h);
      ctx.fillStyle = '#2a3436';
      ctx.font = 'bold 87px Arial';
      ctx.fillText(door ? 'D01' : 'A0' + (index + 1), 39, 100);
      ctx.fillRect(40, 127, w - 80, 3);
      ctx.font = 'bold 29px Arial';
      ctx.fillText(door ? 'DOOR FITMENT  /  车门装配' : names[index], 40, 172);
      ctx.font = 'bold 19px Arial';
      ctx.fillText('WERKRAUM', w - 158, 62);
    },
  );
}

function terminalGraphic() {
  const mat = paintedGraphic('Machine interface display', 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#273638';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#567577';
    ctx.fillRect(9, 8, w - 18, 39);
    ctx.fillStyle = '#e3e6da';
    ctx.font = 'bold 19px Arial';
    ctx.fillText('CELL CONTROL', 19, 35);
    ctx.fillStyle = '#7cae90';
    ctx.fillRect(w - 92, 19, 70, 16);
    ctx.strokeStyle = '#8aa9a9';
    ctx.lineWidth = 3;
    ctx.strokeRect(17, 61, 285, 198);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i === 2 ? '#a5b7ab' : '#5d7375';
      ctx.fillRect(324, 62 + i * 33, 164, 21);
      ctx.fillStyle = '#bdc7b6';
      ctx.fillRect(335, 68 + i * 33, 31 + i * 4, 6);
    }
    ctx.strokeStyle = '#afcbc6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(43, 209);
    ctx.lineTo(77, 186);
    ctx.lineTo(92, 133);
    ctx.lineTo(153, 111);
    ctx.lineTo(207, 129);
    ctx.lineTo(257, 183);
    ctx.lineTo(271, 211);
    ctx.lineTo(43, 211);
    ctx.stroke();
    for (const x of [88, 220]) {
      ctx.beginPath();
      ctx.arc(x, 209, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i === 3 ? '#cca65d' : '#728987';
      ctx.fillRect(17 + i * 96, 278, 81, 23);
    }
  });
  mat.emissive.set(0x3e5751);
  mat.emissiveIntensity = 0.19;
  return mat;
}

function setDressing(root, p) {
  const f = new Fabrication(root, '06 • Field electrical and operator stations');
  const terminal = terminalGraphic();
  function cabinet(x, z, width = 1.2, height = 1.92) {
    f.box(p.iron, x, 0.105, z, width + 0.05, 0.21, 0.58);
    f.box(p.skin, x, height / 2 + 0.16, z, width, height, 0.52);
    f.box(p.web, x, height + 0.165, z, width + 0.045, 0.06, 0.58);
    for (const side of [-1, 1]) {
      const dx = side * width * 0.243;
      f.box(p.web, x + dx, height * 0.5 + 0.15, z + 0.273, width * 0.484, height - 0.083, 0.03);
      f.box(p.skin, x + dx, height * 0.5 + 0.15, z + 0.298, width * 0.468, height - 0.118, 0.038);
      f.box(p.iron, x + side * 0.094, height * 0.54, z + 0.329, 0.035, 0.185, 0.041);
    }
    for (const a of [0.28, 0.72]) {
      for (let j = 0; j < 6; j++)
        f.box(
          p.web,
          x + width * 0.24,
          height * a + j * 0.044,
          z + 0.323,
          width * 0.263,
          0.018,
          0.025,
        );
    }
    f.shape(unitPlane, p.label, [x - width * 0.238, height * 0.7, z + 0.32], [0.216, 0.075, 1]);
    f.link(
      p.iron,
      [x - width * 0.3, height + 0.21, z],
      [x - width * 0.3, height + 0.4, z],
      0.044,
      0.044,
      10,
    );
    for (const [i, mat] of [p.green, p.amber, p.red].entries()) {
      f.link(
        mat,
        [x - width * 0.3, height + 0.39 + i * 0.075, z],
        [x - width * 0.3, height + 0.45 + i * 0.075, z],
        0.052,
        0.052,
        12,
      );
    }
  }
  for (const x of [-26.6, -15.1, -5.66, 3.63, 13.46, 22, 29.6]) cabinet(x, -4.7, 1.19, 1.76);
  for (const x of [-24, -20, 18.9, 28.4]) cabinet(x, x < 0 ? 11.42 : 10.94, 1.44, 1.92);
  for (const x of [-26, -9, 8.5, 25.6]) {
    cabinet(x, -14.3, 1.3, 2.16);
    cabinet(x + 1.4, -14.3, 1.3, 2.16);
  }
  for (const [i, x] of stationCenters.entries()) {
    const sx = x + 3.17,
      sz = -2.99;
    f.box(p.iron, sx, 0.047, sz, 0.51, 0.095, 0.43);
    f.box(p.web, sx, 0.65, sz, 0.14, 1.16, 0.14);
    f.box(p.web, sx, 1.12, sz, 0.43, 0.1, 0.32);
    f.box(p.iron, sx, 1.5, sz, 0.69, 0.51, 0.16);
    f.box(p.web, sx, 1.5, sz + 0.084, 0.65, 0.48, 0.029);
    f.shape(unitPlane, terminal, [sx, 1.52, sz + 0.103], [0.55, 0.35, 1]);
    f.box(p.skin, sx, 1.2, sz + 0.13, 0.71, 0.12, 0.34);
    for (let j = 0; j < 4; j++)
      f.link(
        j === 3 ? p.red : j === 1 ? p.green : p.dark,
        [sx - 0.22 + j * 0.145, 1.25, sz + 0.19],
        [sx - 0.22 + j * 0.145, 1.291, sz + 0.19],
        j === 3 ? 0.049 : 0.03,
        j === 3 ? 0.049 : 0.03,
        12,
      );
    f.tube(
      p.seal,
      [
        [sx + 0.06, 1.31, sz - 0.115],
        [sx + 0.18, 1.17, sz - 0.2],
        [sx + 0.1, 0.62, sz - 0.18],
        [sx + 0.13, 0.16, sz - 0.15],
        [sx + 0.31, 0.052, sz - 0.23],
      ],
      0.02,
    );
    // Standoff-mounted station plate over the cabinet line.
    const label = stationGraphics(i, i === 0),
      lx = x - 0.3,
      lz = -4.34;
    f.box(p.iron, lx, 3.51, lz, 1.66, 0.48, 0.064);
    f.shape(unitPlane, label, [lx, 3.51, lz + 0.034], [1.62, 0.435, 1]);
    for (const dx of [-0.55, 0.55])
      f.link(p.web, [lx + dx, 3.74, lz], [lx + dx, 4.92, lz], 0.021, 0.021, 8);
  }
  f.finish();
}

function fenceMaterial() {
  const map = repeat(
    canvasTexture(32, 32, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#555f60';
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(0, 0, w, 2);
    }),
    32,
    19,
  );
  const mat = new THREE.MeshStandardMaterial({
    color: map ? 0xb4bcba : 0x687176,
    map,
    roughness: 0.62,
    metalness: 0.45,
    side: THREE.DoubleSide,
    alphaTest: map ? 0.28 : 0,
    transparent: !map,
    opacity: map ? 1 : 0.14,
  });
  mat.name = 'Welded wire machine guard';
  return mat;
}

function pressedSide() {
  // A deep drawn side aperture panel in a transport rack; the wheel arches and
  // two glazing apertures are punched out of a single thin stamping.
  const s = new THREE.Shape();
  s.moveTo(-1.96, 0.05);
  s.lineTo(-1.94, 0.57);
  s.quadraticCurveTo(-1.65, 0.77, -1.33, 0.82);
  s.lineTo(-0.91, 1.32);
  s.quadraticCurveTo(-0.8, 1.44, -0.48, 1.46);
  s.lineTo(0.51, 1.45);
  s.quadraticCurveTo(0.74, 1.43, 0.89, 1.27);
  s.lineTo(1.33, 0.82);
  s.quadraticCurveTo(1.61, 0.79, 1.93, 0.66);
  s.lineTo(1.99, 0.07);
  s.lineTo(1.75, 0.055);
  s.bezierCurveTo(1.73, 0.62, 1.02, 0.63, 1.02, 0.055);
  s.lineTo(-1.0, 0.055);
  s.bezierCurveTo(-1.04, 0.62, -1.75, 0.62, -1.77, 0.055);
  s.closePath();
  const rear = new THREE.Path();
  rear.moveTo(-1.14, 0.835);
  rear.lineTo(-0.75, 1.29);
  rear.lineTo(-0.61, 1.34);
  rear.lineTo(-0.11, 1.34);
  rear.lineTo(-0.13, 0.85);
  rear.closePath();
  const front = new THREE.Path();
  front.moveTo(0.015, 0.85);
  front.lineTo(0.052, 1.345);
  front.lineTo(0.56, 1.34);
  front.lineTo(0.69, 1.28);
  front.lineTo(1.13, 0.85);
  front.closePath();
  s.holes.push(rear, front);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.036,
    curveSegments: 5,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.008,
    bevelSegments: 1,
  });
}

function adjacentCells(root, p) {
  const f = new Fabrication(root, '07 • Subassembly cells, presses and racks');
  const fence = fenceMaterial(),
    stamping = pressedSide();
  function partRack(x, z, count) {
    f.box(p.plate, x, 0.15, z, 4.39, 0.21, 1.36);
    for (const dx of [-2.1, 2.1]) {
      for (const dz of [-0.63, 0.63]) {
        f.box(p.mint, x + dx, 1.02, z + dz, 0.087, 1.92, 0.088);
        f.box(p.ochre, x + dx, 2.01, z + dz, 0.106, 0.08, 0.107);
        f.box(p.iron, x + dx, 0.049, z + dz, 0.18, 0.087, 0.18);
      }
      f.box(p.mint, x + dx, 1.72, z, 0.079, 0.079, 1.29);
    }
    for (const dz of [-0.62, 0.62]) f.box(p.mint, x, 0.49, z + dz, 4.29, 0.094, 0.083);
    for (let i = 0; i < count; i++)
      f.shape(
        stamping,
        p.zinc,
        [x, 0.45, z + (i - (count - 1) / 2) * 0.141],
        [1, 1, 1],
        rotation(0.083),
      );
  }
  partRack(-12.3, -9.15, 7);
  partRack(6.48, -9.16, 7);
  partRack(19.4, -9.33, 5);
  partRack(-22.5, 11.94, 6);
  function press(x, z) {
    f.box(p.iron, x, 0.17, z, 3.47, 0.34, 2.05);
    f.box(p.mint, x, 0.55, z, 3.35, 0.49, 1.98);
    for (const dx of [-1.48, 1.48]) {
      for (const dz of [-0.81, 0.81]) {
        f.box(p.web, x + dx, 1.92, z + dz, 0.19, 2.33, 0.19);
        f.link(
          p.bright,
          [x + dx * 0.8, 0.72, z + dz],
          [x + dx * 0.8, 2.88, z + dz],
          0.056,
          0.056,
          12,
        );
      }
      f.box(p.skin, x + dx * 1.03, 2.01, z, 0.31, 2.48, 1.63);
      f.box(p.iron, x + dx * 1.03, 1.93, z + 0.85, 0.15, 0.62, 0.047);
      f.box(p.ochre, x + dx * 1.03, 1.93, z + 0.881, 0.055, 0.51, 0.022);
    }
    f.box(p.mint, x, 3.07, z, 3.39, 0.55, 2.0);
    f.box(p.skin, x, 3.41, z, 3.47, 0.14, 2.08);
    for (const dx of [-0.78, 0.78]) {
      f.link(p.dark, [x + dx, 2.52, z], [x + dx, 2.82, z], 0.14, 0.14, 16);
      f.link(p.bright, [x + dx, 2.23, z], [x + dx, 2.54, z], 0.093, 0.093, 16);
      f.link(p.mint, [x + dx, 3.49, z], [x + dx, 3.94, z], 0.24, 0.24, 16);
    }
    f.box(p.web, x, 2.16, z, 2.58, 0.19, 1.32);
    f.box(p.iron, x, 2.025, z, 2.31, 0.113, 1.21);
    f.box(p.web, x, 0.872, z, 2.85, 0.14, 1.58);
    f.box(p.iron, x, 1.051, z, 1.96, 0.22, 1.04);
    f.shape(unitPlane, p.label, [x, 3.08, z + 1.009], [0.45, 0.155, 1]);
    f.tube(
      p.seal,
      [
        [x + 0.87, 3.92, z],
        [x + 1.13, 4.09, z - 0.36],
        [x + 1.7, 3.65, z - 0.58],
        [x + 1.75, 1.28, z - 0.79],
      ],
      0.038,
      8,
    );
  }
  for (const x of [-28.3, -19.6, -3.06, 12.72, 26.32]) press(x, -9.45);
  function binShelf(x, z) {
    for (const dx of [-1.95, 1.95])
      for (const dz of [-0.62, 0.62]) f.box(p.web, x + dx, 1.48, z + dz, 0.092, 2.96, 0.092);
    for (let row = 0; row < 3; row++) {
      const y = 0.24 + row * 0.97;
      f.box(p.plate, x, y, z, 4.02, 0.105, 1.28);
      for (const dz of [-0.65, 0.65]) f.box(p.ochre, x, y + 0.01, z + dz, 4.0, 0.135, 0.049);
      for (let n = 0; n < 3; n++) {
        const xx = x + (n - 1) * 1.26;
        if (row === 2 && n === 2) continue;
        f.box(p.bin, xx, y + 0.36, z, 1.115, 0.53, 0.94);
        f.box(p.web, xx, y + 0.645, z, 1.17, 0.082, 1.01);
        f.box(p.skin, xx - 0.28, y + 0.44, z + 0.474, 0.34, 0.16, 0.012);
        f.box(p.iron, xx, y + 0.54, z + 0.476, 0.21, 0.047, 0.018);
        for (const dx of [-0.52, -0.13, 0.13, 0.52])
          f.box(p.bin, xx + dx, y + 0.36, z + 0.486, 0.043, 0.49, 0.037);
      }
    }
  }
  for (const x of [-29, -21, -13, 0, 12.5, 20.5, 29]) binShelf(x, -13.55);
  for (const x of [-28, -13.5, -5, 4.2, 12.4, 25]) binShelf(x, 14.1);
  for (const x of [-28.52, -19.59, -3.08, 12.7, 26.28]) {
    for (const dx of [-2.48, 2.48]) {
      for (const dz of [-1.37, 1.38]) {
        f.box(p.iron, x + dx, 0.99, -9.45 + dz, 0.069, 1.98, 0.069);
        f.box(p.web, x + dx, 0.034, -9.45 + dz, 0.17, 0.068, 0.17);
      }
      for (const y of [0.14, 1.93]) f.box(p.web, x + dx, y, -9.45, 0.052, 0.055, 2.76);
      f.shape(unitPlane, fence, [x + dx, 0.998, -9.45], [2.69, 1.74, 1], rotation(0, Math.PI / 2));
    }
  }
  stamping.dispose();
  f.finish();
}

function materialHandling(root, p) {
  const f = new Fabrication(root, '08 • Intralogistics, wheel supply and overhead carriers');
  const tire = enamel('Uncured black tyre compound', 0x282a29, 0.86, 0.035);
  const tread = enamel('Sidewall mould lines', 0x373a38, 0.79, 0.05);
  const bufferLabel = paintedGraphic('Buffer inlet identifier', 512, 128, (c, w, h) => {
    c.fillStyle = '#d7dcd2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#485553';
    c.fillRect(0, 0, 13, h);
    c.font = 'bold 53px Arial';
    c.fillText('BUFFER', 26, 74);
    c.font = '20px Arial';
    c.fillText('TRANSFER SECTION', 28, 111);
  });
  for (const sign of [-1, 1]) {
    const x = sign * 27.8;
    // Opaque transfer vestibule conceals the adjacent hall and the recirculating skids.
    for (const z of [-1.87, 1.87]) {
      f.box(p.skin, x, 1.76, z, 8.65, 3.52, 0.16);
      f.box(p.web, x, 0.23, z, 8.66, 0.43, 0.22);
      for (let j = -4; j < 5; j++)
        f.box(p.web, x + j, 1.77, z + Math.sign(z) * 0.088, 0.038, 3.53, 0.028);
      f.box(p.iron, x, 3.43, z + 0.01, 8.75, 0.12, 0.22);
    }
    f.box(p.skin, x, 3.52, 0, 8.78, 0.16, 3.9);
    f.box(p.plate, sign * 32.13, 1.77, 0, 0.15, 3.55, 3.89);
    f.box(p.web, sign * 23.47, 3.39, 0, 0.2, 0.36, 3.91);
    for (const z of [-1.74, 1.74]) {
      f.box(p.web, sign * 23.47, 1.67, z, 0.26, 3.34, 0.21);
      f.box(p.ochre, sign * 23.32, 0.63, z, 0.083, 1.18, 0.25);
      for (const y of [0.38, 0.76]) f.box(p.dark, sign * 23.271, y, z, 0.024, 0.13, 0.25);
    }
    f.shape(
      unitPlane,
      bufferLabel,
      [sign * 23.355, 3.39, 0],
      [1.03, 0.258, 1],
      rotation(0, (-sign * Math.PI) / 2),
    );
  }
  // A powered overhead transfer beam serves the narrower stamping line.
  const railZ = -7.34;
  for (const x of [-26, -18, -10, -2, 6, 14, 22, 30]) {
    f.box(p.iron, x, 0.055, railZ - 0.99, 0.42, 0.1, 0.42);
    f.box(p.web, x, 2.16, railZ - 0.99, 0.143, 4.28, 0.175);
    f.box(p.web, x, 4.27, railZ - 0.42, 0.153, 0.146, 1.3);
    f.link(p.web, [x, 3.64, railZ - 0.99], [x, 4.18, railZ - 0.25], 0.094, 0.098);
  }
  for (const y of [4.205, 4.055]) f.box(p.web, 1, y, railZ, 61.5, 0.043, 0.194);
  f.box(p.iron, 1, 4.13, railZ, 61.5, 0.13, 0.052);
  const side = pressedSide();
  for (const x of [-22.2, -14.3, -8.08, 2.12, 17.69, 27.22]) {
    for (const dx of [-0.98, 0.98]) {
      f.box(p.ochre, x + dx, 3.97, railZ, 0.29, 0.16, 0.17);
      f.link(
        p.dark,
        [x + dx - 0.087, 4.035, railZ - 0.11],
        [x + dx - 0.087, 4.035, railZ + 0.11],
        0.068,
        0.068,
        12,
      );
      f.link(p.web, [x + dx, 3.91, railZ], [x + dx, 3.2, railZ], 0.026, 0.026, 8);
      f.link(p.iron, [x + dx, 3.21, railZ], [x + 1.41 * Math.sign(dx), 2.36, railZ], 0.03, 0.03, 8);
    }
    f.box(p.plate, x, 3.2, railZ, 2.19, 0.083, 0.091);
    f.shape(side, p.zinc, [x, 1.55, railZ - 0.022]);
    f.box(p.ochre, x - 1.42, 2.31, railZ, 0.134, 0.142, 0.099);
    f.box(p.ochre, x + 1.42, 2.31, railZ, 0.134, 0.142, 0.099);
  }
  side.dispose();

  // Small autonomous tow vehicles and component dollies form an independent logistics lane.
  const tyreProfile = [
    [0.225, -0.103],
    [0.276, -0.122],
    [0.319, -0.119],
    [0.351, -0.092],
    [0.36, -0.074],
    [0.356, -0.069],
    [0.36, -0.061],
    [0.36, -0.028],
    [0.353, -0.024],
    [0.36, -0.02],
    [0.36, 0.015],
    [0.354, 0.022],
    [0.36, 0.028],
    [0.36, 0.062],
    [0.355, 0.069],
    [0.36, 0.075],
    [0.351, 0.092],
    [0.319, 0.119],
    [0.276, 0.122],
    [0.225, 0.103],
    [0.225, -0.103],
  ];
  const profile = tyreProfile.map(([x, y]) => new THREE.Vector2(x, y));
  const casing = new THREE.LatheGeometry(profile, 32);
  const innerCasing = new THREE.LatheGeometry(
    [0, 1, 2, 3, 4, 8, 9, 10, 14, 16, 17, 18, 19, 20].map((i) => profile[i]),
    24,
  );
  const trim = new THREE.TorusGeometry(0.229, 0.008, 4, 28);
  const bead = new THREE.TorusGeometry(0.319, 0.0025, 3, 28);
  const wheels = (x, y, z, inside = false) => {
    f.shape(inside ? innerCasing : casing, tire, [x, y, z], [1, 1, 1], rotation(Math.PI / 2));
    if (inside) return;
    f.link(p.dark, [x, y, z - 0.09], [x, y, z + 0.075], 0.231, 0.231, 32);
    f.link(p.zinc, [x, y, z + 0.069], [x, y, z + 0.111], 0.061, 0.061, 18);
    f.shape(trim, p.bright, [x, y, z + 0.104]);
    f.shape(bead, tread, [x, y, z + 0.119]);
    for (let i = 0; i < 5; i++) {
      const theta = i * Math.PI * 0.4;
      const point = (r, angle, d) => [x + r * Math.cos(angle), y + r * Math.sin(angle), z + d];
      f.link(p.zinc, point(0.046, theta, 0.095), point(0.215, theta + 0.16, 0.101), 0.031, 0.028);
    }
  };
  const sled = (x, z, len) => {
    f.box(p.iron, x, 0.148, z, len - 0.15, 0.19, 1.08);
    f.box(p.ochre, x, 0.283, z, len, 0.16, 1.24);
    f.box(p.plate, x, 0.385, z, len - 0.06, 0.067, 1.19);
    for (const dx of [-len * 0.36, len * 0.36])
      for (const dz of [-0.515, 0.515]) {
        f.link(tire, [x + dx, 0.14, z + dz - 0.06], [x + dx, 0.14, z + dz + 0.06], 0.13, 0.13, 14);
        f.link(
          p.web,
          [x + dx, 0.14, z + dz],
          [x + dx, 0.14, z + dz + Math.sign(dz) * 0.077],
          0.06,
          0.06,
          12,
        );
      }
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        f.box(p.seal, x + dx * (len / 2 - 0.08), 0.235, z + dz * 0.57, 0.17, 0.15, 0.148);
        f.box(p.green, x + dx * (len / 2 - 0.21), 0.301, z + dz * 0.623, 0.113, 0.046, 0.018);
      }
  };
  for (const [x, z] of [
    [-20.75, -5.36],
    [-8.02, -5.49],
    [10.14, -5.42],
    [24.43, 10.14],
  ]) {
    sled(x, z, 2.7);
    for (const dx of [-1.21, 1.21])
      for (const dz of [-0.45, 0.45]) {
        f.box(p.web, x + dx, 1.28, z + dz, 0.062, 1.76, 0.061);
        f.box(p.dark, x + dx, 2.17, z + dz, 0.071, 0.035, 0.071);
      }
    for (const y of [0.47, 1.29, 2.08]) {
      for (const dz of [-0.42, 0.42]) f.box(p.web, x, y, z + dz, 2.49, 0.061, 0.061);
      for (const dx of [-1.19, 1.19]) f.box(p.web, x + dx, y, z, 0.055, 0.055, 0.88);
    }
    for (const y of [0.844, 1.664]) {
      for (const dx of [-0.78, 0, 0.78]) {
        wheels(x + dx, y, z + 0.21);
        wheels(x + dx, y, z - 0.18, true);
      }
    }
  }
  casing.dispose();
  innerCasing.dispose();
  trim.dispose();
  bead.dispose();
  for (const x of [-27, -17.47, -1.07, 16.75]) {
    const z = -5.4;
    sled(x, z, 2.0);
    f.box(p.bed, x + 0.1, 0.55, z, 1.24, 0.28, 0.94);
    f.box(p.skin, x - 0.31, 0.79, z, 0.48, 0.2, 0.79);
    for (const dz of [-0.24, 0.24]) {
      f.link(p.dark, [x + 0.48, 0.72, z + dz], [x + 0.48, 0.72, z + dz + 0.14], 0.229, 0.229, 16);
      for (let j = 0; j < 6; j++)
        f.link(
          p.zinc,
          [x + 0.48, 0.72, z + dz + 0.027 * j],
          [x + 0.48, 0.72, z + dz + 0.027 * j + 0.009],
          0.242,
          0.242,
          16,
        );
    }
    f.tube(
      p.ochre,
      [
        [x - 0.15, 0.95, z + 0.31],
        [x + 0.03, 1.02, z + 0.35],
        [x + 0.26, 0.99, z + 0.29],
        [x + 0.37, 0.85, z + 0.23],
      ],
      0.026,
    );
    f.link(p.iron, [x - 0.74, 0.411, z - 0.34], [x - 0.74, 0.8, z - 0.34], 0.053, 0.053, 10);
    f.link(p.amber, [x - 0.74, 0.8, z - 0.34], [x - 0.74, 0.88, z - 0.34], 0.064, 0.064, 12);
  }
  // Recessed utility trenches and flexible power, data and pneumatic feeds.
  for (const sign of [-1, 1]) {
    const z = sign * 3.39;
    f.box(p.iron, 0, 0.01, z, 40.62, 0.011, 0.246);
    for (let x = -19.8; x < 20; x += 0.855) {
      f.box(p.web, x, 0.018, z, 0.837, 0.014, 0.214);
      f.box(p.dark, x + 0.291, 0.026, z, 0.064, 0.004, 0.031);
    }
    for (const station of stationCenters) {
      const x = station + (sign > 0 ? -1.68 : 1.28);
      for (let i = 0; i < 3; i++) {
        const dx = 0.084 * i;
        f.tube(
          i === 2 ? p.mint : p.seal,
          [
            [x + 0.21 + dx, 0.14, sign * 2.81],
            [x + 0.34 + dx, 0.082, sign * 2.92],
            [x + 0.38 + dx, 0.042, sign * 3.03],
            [x + 0.28 + dx, 0.034, sign * 3.19],
            [x + 0.16 + dx, 0.041, sign * 3.26],
            [x + 0.14 + dx, 0.021, sign * 3.36],
          ],
          i === 2 ? 0.014 : 0.027,
        );
      }
      f.box(p.iron, x + 0.2, 0.035, z, 0.38, 0.031, 0.15);
    }
  }
  for (const x of [-23.4, -14.4, -5.4, 3.6, 12.6, 21.6]) {
    const z = -3.98;
    f.tube(
      p.seal,
      [
        [x, 4.97, z],
        [x + 0.17, 4.82, z + 0.01],
        [x + 0.22, 4.49, z + 0.02],
        [x + 0.18, 3.93, z + 0.02],
        [x + 0.2, 3.46, z],
      ],
      0.024,
    );
    // Yellow retractile air hose; low segment count retains the coil silhouette.
    const points = [];
    for (let j = 0; j <= 62; j++) {
      const u = j / 62,
        angle = u * Math.PI * 17;
      points.push(
        new THREE.Vector3(
          x + 0.23 + 0.088 * Math.sin(angle),
          3.53 - u * 0.79,
          z + 0.088 * Math.cos(angle),
        ),
      );
    }
    const coil = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 65, 0.013, 5, false);
    f.shape(coil, p.ochre, [0, 0, 0]);
    coil.dispose();
    f.link(p.iron, [x + 0.23, 2.75, z - 0.085], [x + 0.23, 2.6, z - 0.085], 0.022, 0.022, 8);
  }
  f.finish();
}

function weldTransferLine(root, p) {
  const lineZ = 8.8;
  rollerBed(root, p, 'W01 • Body-in-white transfer conveyor', -1, lineZ, 46);
  const f = new Fabrication(root, 'W01 • Weld-cell screens and extraction');
  const filter = enamel('Amber weld-protection glazing', 0x82542d, 0.34, 0.27);
  // A shallow back-lit amber window is set into each opaque steel enclosure.
  // Side skirts and roof conceal skids travelling between halls.
  for (const cx of [-18.5, 13.9]) {
    const len = cx > 0 ? 15.8 : 7.7,
      half = len / 2;
    for (const sign of [-1, 1]) {
      const z = lineZ + sign * 1.89;
      f.box(p.plate, cx, 0.6, z, len, 1.2, 0.11);
      f.box(p.iron, cx, 1.92, z, len, 1.48, 0.098);
      f.box(p.skin, cx, 2.94, z, len, 0.57, 0.12);
      for (let j = 0; j < 4; j++) {
        const x = cx + (j - 1.5) * (len / 4);
        f.box(p.dark, x, 1.91, z + sign * 0.054, 1.75, 1.28, 0.048);
        f.box(filter, x, 1.91, z + sign * 0.083, 1.65, 1.19, 0.027);
        const handleX = x + 0.74;
        f.link(
          p.bright,
          [handleX, 1.23, z + sign * 0.094],
          [handleX, 1.39, z + sign * 0.094],
          0.023,
          0.023,
          8,
        );
      }
      for (let k = 0; k <= 4; k++) {
        const x = cx - half + (k * len) / 4;
        f.box(p.web, x, 1.61, z + sign * 0.09, 0.075, 3.21, 0.11);
        f.box(p.iron, x, 0.037, z, 0.21, 0.075, 0.25);
      }
      f.box(p.web, cx, 3.21, z, len + 0.1, 0.12, 0.17);
      f.box(p.web, cx, 0.1, z + sign * 0.072, len, 0.2, 0.046);
      f.shape(
        unitPlane,
        p.label,
        [cx - half + 1.04, 0.82, z + sign * 0.072],
        [0.36, 0.14, 1],
        rotation(0, sign < 0 ? Math.PI : 0),
      );
    }
    f.box(p.skin, cx, 3.25, lineZ, len + 0.11, 0.13, 3.91);
    for (const dx of [-half, half]) {
      f.box(p.iron, cx + dx, 3.11, lineZ, 0.145, 0.22, 3.9);
      for (const sign of [-1, 1]) {
        const z = lineZ + sign * 1.8;
        f.box(p.ochre, cx + dx, 0.63, z, 0.18, 1.21, 0.149);
        for (const y of [0.42, 0.75]) f.box(p.dark, cx + dx, y, z, 0.19, 0.115, 0.16);
      }
    }
  }
  // Frustum-shaped extraction hoods capture fumes above each seam from the roof service run.
  const hood = unitBox.clone();
  const vertices = hood.attributes.position;
  for (let i = 0; i < vertices.count; i++)
    if (vertices.getY(i) > 0) {
      vertices.setX(i, vertices.getX(i) * 0.36);
      vertices.setZ(i, vertices.getZ(i) * 0.41);
    }
  hood.computeVertexNormals();
  for (const x of [-10.12, -7.92]) {
    f.shape(hood, p.zinc, [x, 4.69, lineZ], [1.94, 0.61, 1.83]);
    f.box(p.iron, x, 4.37, lineZ, 1.98, 0.083, 1.86);
    for (let j = 0; j < 9; j++) f.box(p.web, x, 4.322, lineZ + (j - 4) * 0.193, 1.9, 0.025, 0.062);
    f.box(p.web, x, 5.06, lineZ, 0.69, 0.14, 0.73);
    f.link(p.zinc, [x, 5.13, lineZ], [x, 5.78, lineZ], 0.238, 0.238, 24);
    f.tube(
      p.zinc,
      [
        [x, 5.74, lineZ],
        [x, 6.01, lineZ + 0.034],
        [x, 6.28, lineZ + 0.36],
        [x, 6.49, lineZ + 0.91],
        [x, 6.76, lineZ + 1.0],
        [x, 7.06, lineZ + 1.0],
      ],
      0.223,
      16,
    );
    for (const y of [5.21, 5.58, 5.76])
      f.link(p.web, [x, y, lineZ], [x, y + 0.039, lineZ], 0.254, 0.254, 20);
    for (const sign of [-1, 1])
      f.link(
        p.iron,
        [x + sign * 0.81, 4.42, lineZ - 0.73],
        [x + sign * 0.81, 8.78, lineZ - 0.73],
        0.014,
        0.014,
        6,
      );
  }
  hood.dispose();
  const sx = -9.66,
    sz = lineZ - 2.41;
  f.box(p.iron, sx, 3.34, sz, 1.66, 0.48, 0.065);
  f.shape(unitPlane, stationGraphics(0), [sx, 3.34, sz + 0.035], [1.62, 0.436, 1]);
  for (const dx of [-0.57, 0.57])
    f.link(p.web, [sx + dx, 3.56, sz], [sx + dx, 8.94, sz], 0.021, 0.021, 8);
  // Weld-controller power and air enter through low steel floor enclosures.
  for (const sign of [-1, 1]) {
    const x = -9 + (sign > 0 ? -1.68 : 1.28),
      z = lineZ + sign * 2.65;
    f.box(p.iron, x + 0.82, 0.04, z + sign * 0.53, 0.42, 0.08, 0.27);
    for (let i = 0; i < 3; i++)
      f.tube(
        i === 2 ? p.mint : p.seal,
        [
          [x + 0.19 + i * 0.07, 0.16, z + sign * 0.16],
          [x + 0.34 + i * 0.064, 0.06, z + sign * 0.29],
          [x + 0.49 + i * 0.047, 0.041, z + sign * 0.3],
          [x + 0.67 + i * 0.04, 0.05, z + sign * 0.49],
        ],
        i === 2 ? 0.016 : 0.029,
      );
  }
  f.finish();
}

function paintHousing(root, p) {
  const z0 = 8.8,
    half = 3.77;
  const f = new Fabrication(root, 'P01 • Filtered coating booth and down-draught plenum');
  const clean = enamel('Bake enamel booth lining', 0xc8d1cf, 0.4, 0.19);
  const stainless = enamel('Cleanroom brushed stainless', 0x899698, 0.34, 0.67);
  const seal = enamel('Blue booth gasket', 0x30484f, 0.65, 0.13);
  const glazing = new THREE.MeshStandardMaterial({
    name: 'Low-iron inspection window',
    color: 0xcee4e0,
    roughness: 0.13,
    metalness: 0.11,
    transparent: true,
    opacity: 0.052,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const panel = paintedGraphic('Coating cell identifier', 588, 120, (c, w, h) => {
    c.fillStyle = '#dce7e4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#22848a';
    c.fillRect(0, 0, 13, h);
    c.fillStyle = '#273a40';
    c.font = 'bold 58px Arial';
    c.fillText('P01', 25, 68);
    c.font = 'bold 24px Arial';
    c.fillText('BASECOAT', 156, 55);
    c.font = '17px Arial';
    c.fillText('ELECTROSTATIC ROTARY BELL', 156, 86);
  });
  f.box(p.iron, 0, 0.026, z0, half * 2, 0.052, 4.95);
  // Slotted modular floor over the extraction plenum, including the centre gap between skids.
  for (let i = -7; i < 8; i++) {
    const x = i * 0.49;
    for (const [z, w] of [
      [z0 - 1.93, 0.84],
      [z0, 1.82],
      [z0 + 1.93, 0.84],
    ]) {
      f.box(p.dark, x, 0.068, z, 0.467, 0.041, w);
      for (let j = 0; j < 8; j++)
        f.box(stainless, x + (j - 3.5) * 0.057, 0.099, z, 0.028, 0.043, w);
      for (const d of [-1, 1]) f.box(p.web, x, 0.102, z + d * w * 0.48, 0.47, 0.04, 0.028);
    }
  }
  for (const side of [-1, 1]) {
    const z = z0 + side * 2.47;
    f.box(clean, 0, 0.4, z, half * 2, 0.8, 0.117);
    f.box(p.iron, 0, 0.077, z + side * 0.049, half * 2, 0.15, 0.097);
    f.box(clean, 0, 3.61, z, half * 2, 1.03, 0.13);
    f.box(stainless, 0, 3.091, z, half * 2, 0.079, 0.133);
    f.box(stainless, 0, 0.81, z, half * 2, 0.068, 0.133);
    if (side < 0) {
      // Banks of flush work lights sit in removable doors along the rear wall.
      f.box(clean, 0, 1.95, z, half * 2, 2.26, 0.097);
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.98;
        f.box(seal, x + 0.47, 1.95, z + 0.061, 0.019, 2.25, 0.025);
        f.box(stainless, x, 2.23, z + 0.065, 0.18, 1.44, 0.037, rotation(0, 0, -0.2));
        f.box(p.lamp, x, 2.23, z + 0.1, 0.102, 1.36, 0.029, rotation(0, 0, -0.2));
        f.box(p.iron, x + 0.305, 1.26, z + 0.082, 0.022, 0.118, 0.045);
      }
    } else {
      // Flush bonded panes keep the robot's working envelope observable from the gallery.
      f.shape(unitPlane, glazing, [0, 1.951, z], [half * 2 - 0.09, 2.19, 1]);
      for (const x of [-half, half]) {
        f.box(stainless, x, 1.961, z, 0.065, 2.29, 0.135);
        f.box(seal, x, 1.961, z + 0.077, 0.023, 2.28, 0.024);
      }
      f.shape(unitPlane, panel, [-2.37, 3.59, z + 0.073], [1.6, 0.327, 1]);
    }
    for (const x of [-half, half]) {
      f.box(stainless, x, 2.08, z, 0.157, 4.13, 0.193);
    }
    // Enclosed overhead seventh axes carry the compact paint manipulators.
    const rz = z0 + side * 1.84;
    f.box(p.web, 0, 3.31, rz, 6.93, 0.21, 0.243);
    f.box(p.iron, 0, 3.197, rz, 6.83, 0.045, 0.168);
    for (const dz of [-0.106, 0.106])
      f.link(p.bright, [-3.43, 3.2, rz + dz], [3.43, 3.2, rz + dz], 0.024, 0.024, 12);
    for (const x of [-3.16, -1.57, 0, 1.57, 3.16]) {
      f.box(stainless, x, 3.73, rz, 0.11, 0.68, 0.139);
      f.box(p.web, x, 4.012, rz, 0.225, 0.055, 0.3);
    }
  }
  f.box(clean, 0, 4.16, z0, 7.76, 0.19, 5.13);
  for (const sign of [-1, 1]) {
    const z = z0 + sign * 1.17;
    f.box(stainless, 0, 4.029, z, 7.06, 0.095, 0.52);
    for (const dz of [-0.119, 0.119]) f.box(p.lamp, 0, 3.974, z + dz, 6.89, 0.033, 0.108);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.36;
    f.box(p.web, x, 4.049, z0, 1.27, 0.043, 1.24);
    for (let k = -4; k <= 4; k++) f.box(p.skin, x + k * 0.132, 4.022, z0, 0.065, 0.033, 1.16);
  }
  for (const x of [-half, half]) {
    // Gantry frame leaves clearance above a 2.40 m body and around datum clamps.
    f.box(stainless, x, 3.57, z0, 0.18, 1.03, 4.99);
    for (const sign of [-1, 1]) {
      f.box(clean, x, 1.55, z0 + sign * 2.16, 0.16, 3.03, 0.59);
      f.box(seal, x, 1.55, z0 + sign * 1.843, 0.171, 3.03, 0.035);
    }
  }
  for (const x of [-2.34, 2.34]) {
    f.box(p.web, x, 4.37, z0, 1.3, 0.26, 1.16);
    f.link(p.zinc, [x, 4.48, z0], [x, 5.47, z0], 0.32, 0.32, 24);
    f.tube(
      p.zinc,
      [
        [x, 5.38, z0],
        [x, 5.7, z0],
        [x, 5.91, z0 - 0.18],
        [x, 6.03, z0 - 0.59],
        [x, 6.07, z0 - 1.05],
      ],
      0.31,
      18,
    );
    f.link(p.zinc, [x, 6.07, z0 - 1.04], [x, 6.07, 6.05], 0.31, 0.31, 20);
  }
  f.finish();
}

function ambientContacts(root, pallets) {
  const map = canvasTexture(128, 128, (ctx, w, h) => {
    const rg = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.5);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.38, 'rgba(255,255,255,.78)');
    rg.addColorStop(0.72, 'rgba(255,255,255,.25)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  });
  if (!map) return;
  const mat = new THREE.MeshBasicMaterial({
    color: 0x1c2528,
    map,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  mat.name = 'Diffuse contact occlusion';
  const staticShadows = new Fabrication(root, '08 • Ground contact');
  const flat = rotation(-Math.PI / 2);
  const stamp = (batch, x, z, sx, sz) =>
    batch.shape(unitPlane, mat, [x, 0.012, z], [sx, sz, 1], flat);
  for (let x = -25.8; x < 28; x += 3.2) stamp(staticShadows, x, 0, 6.6, 3.1);
  for (let x = -22.7; x < 21.6; x += 3.2) stamp(staticShadows, x, 8.8, 6.6, 3.1);
  for (const x of [-28.3, -19.6, -12.3, -3.06, 6.48, 12.72, 19.4, 26.32])
    stamp(staticShadows, x, -9.4, 5.75, 3.9);
  for (const x of [-26.6, -15.1, -5.66, 3.63, 13.46, 22, 29.6])
    stamp(staticShadows, x, -4.7, 2.09, 1.46);
  staticShadows.finish();
  for (const pallet of pallets) {
    const carrierShadow = new Fabrication(pallet, 'Moving contact occlusion');
    stamp(carrierShadow, 0, 0, 5.54, 2.88);
    carrierShadow.finish();
  }
}

export function buildHall(scene) {
  const root = new THREE.Group();
  root.name = 'WERKRAUM • Assembly hall';
  scene.add(root);
  const p = makeMaterials();
  architecture(root, p);
  services(root, p);
  traffic(root, p);
  const { pallets, bodySupports, lift, alignLift } = conveyor(root, p);
  setDressing(root, p);
  adjacentCells(root, p);
  materialHandling(root, p);
  weldTransferLine(root, p);
  paintHousing(root, p);
  ambientContacts(root, pallets);
  return {
    root,
    pallets,
    bodySupports,
    lift,
    update(t) {
      alignLift();
      p.green.emissiveIntensity = 0.78 + 0.12 * Math.sin(t * 3.14);
    },
  };
}

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ORANGE = 0xee6b20;
const ORANGE_EDGE = 0xff8239;
const CAST = 0xb54818;
const MOTOR = 0x303841;
const BLACK = 0x20272d;
const RUBBER = 0x212529;
const BRIGHT = 0xb1b8bb;
const IRON = 0x637078;
const COPPER = 0xc68050;
const FIRST = 1.36;
const SECOND = 1.45;
const SHOULDER_HEIGHT = 0.82;
const SHOULDER_OFFSET = 0.13;
const TOOL_LENGTH = [0.721, 0.51, 0.42];
// Optical foci land on the formed roof rain rail of the Blender body in white.
const WELDS = [
  [
    [0.14, 2.1514, 0.6495],
    [-0.08, 2.1723, 0.6651],
    [-0.32, 2.1913, 0.6798],
    [-0.53, 2.2021, 0.6896],
    [-0.75, 2.2059, 0.6957],
  ],
  [
    [-1.44, 2.17, 0.6911],
    [-1.2, 2.1892, 0.6958],
    [-0.94, 2.2026, 0.6976],
    [-0.66, 2.2053, 0.6937],
    [-0.39, 2.1956, 0.6835],
  ],
];
const PI = Math.PI;
const TURN = PI * 2;
const CLAMP = THREE.MathUtils.clamp;
const UP = new THREE.Vector3(0, 1, 0);

const paint = new THREE.MeshStandardMaterial({
  name: 'Satin baked enamel and machine fittings',
  vertexColors: true,
  roughness: 0.39,
  metalness: 0.39,
});

function roundedPath(points, factor = 0.16) {
  const path = new THREE.Shape();
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];
    const x = p[0] + (before[0] - p[0]) * factor;
    const y = p[1] + (before[1] - p[1]) * factor;
    if (i === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
    path.quadraticCurveTo(
      p[0],
      p[1],
      p[0] + (after[0] - p[0]) * factor,
      p[1] + (after[1] - p[1]) * factor,
    );
  }
  path.closePath();
  return path;
}

// Bake an articulated body's rigid details into a single indexed draw.
class Casting {
  constructor() {
    this.parts = [];
  }
  solid(geometry, color, x = 0, y = 0, z = 0, rotation) {
    if (rotation) geometry.applyQuaternion(rotation);
    geometry.translate(x, y, z);
    const n = geometry.attributes.position.count;
    const c = new THREE.Color(color);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 3) {
      colors[i] = c.r;
      colors[i + 1] = c.g;
      colors[i + 2] = c.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.deleteAttribute('uv');
    if (!geometry.index) geometry.setIndex(Array.from({ length: n }, (_, i) => i));
    this.parts.push(geometry);
  }
  box(color, x, y, z, w, h, d) {
    this.solid(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }
  cyl(color, x, y, z, radius, depth, axis = 'z', segments = 20, radius2 = radius) {
    const cylinder = new THREE.CylinderGeometry(radius, radius2, depth, segments);
    if (axis === 'z') cylinder.rotateX(PI / 2);
    if (axis === 'x') cylinder.rotateZ(-PI / 2);
    this.solid(cylinder, color, x, y, z);
  }
  profile(color, points, depth, z = 0, bevel = 0.018, holes = []) {
    const path = roundedPath(points);
    for (const poly of holes) path.holes.push(roundedPath(poly));
    const geometry = new THREE.ExtrudeGeometry(path, {
      depth,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelThickness: bevel,
      bevelSize: bevel,
      curveSegments: 3,
    });
    this.solid(geometry, color, 0, 0, z - depth / 2);
  }
  hose(color, points, radius) {
    const path = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    this.solid(new THREE.TubeGeometry(path, 18, radius, 6, false), color);
  }
  rod(color, p, q, radius, sides = 10) {
    const a = new THREE.Vector3(...p),
      b = new THREE.Vector3(...q);
    const d = b.clone().sub(a);
    const mid = b.add(a).multiplyScalar(0.5);
    this.solid(
      new THREE.CylinderGeometry(radius, radius, d.length(), sides),
      color,
      mid.x,
      mid.y,
      mid.z,
      new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()),
    );
  }
  hub(x, y, z, r, side, count = 8) {
    this.cyl(BLACK, x, y, z, r, 0.043);
    this.cyl(ORANGE_EDGE, x, y, z + side * 0.027, r * 0.93, 0.025);
    this.cyl(IRON, x, y, z + side * 0.046, r * 0.65, 0.021);
    this.cyl(MOTOR, x, y, z + side * 0.064, r * 0.52, 0.019);
    for (let i = 0; i < count; i++) {
      const a = (TURN * i) / count;
      this.cyl(
        BRIGHT,
        x + r * 0.77 * Math.cos(a),
        y + r * 0.77 * Math.sin(a),
        z + side * 0.05,
        0.014,
        0.015,
        'z',
        6,
      );
    }
  }
  finish() {
    const geometry = mergeGeometries(this.parts, false);
    for (const g of this.parts) g.dispose();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function foundation() {
  const b = new Casting();
  b.box(IRON, 0, 0.03, 0, 1.12, 0.06, 1.02);
  b.box(BLACK, 0, 0.077, 0, 0.91, 0.035, 0.88);
  b.cyl(CAST, 0, 0.127, 0, 0.435, 0.08, 'y', 32, 0.451);
  b.cyl(ORANGE, 0, 0.214, 0, 0.36, 0.12, 'y', 32, 0.426);
  b.cyl(BLACK, 0, 0.291, 0, 0.354, 0.04, 'y', 40);
  b.cyl(IRON, 0, 0.316, 0, 0.348, 0.018, 'y', 40);
  for (const x of [-0.47, 0.47])
    for (const z of [-0.416, 0.416]) {
      b.cyl(IRON, x, 0.063, z, 0.053, 0.012, 'y', 16);
      b.cyl(BRIGHT, x, 0.084, z, 0.033, 0.032, 'y', 6);
    }
  for (let i = 0; i < 12; i++) {
    const a = (i * TURN) / 12;
    b.cyl(BLACK, 0.396 * Math.sin(a), 0.173, 0.396 * Math.cos(a), 0.019, 0.017, 'y', 6);
  }
  return b.finish();
}
function turret() {
  const b = new Casting();
  b.cyl(ORANGE, 0, 0.366, 0, 0.351, 0.09, 'y', 32, 0.36);
  b.cyl(ORANGE, 0, 0.424, 0, 0.305, 0.045, 'y', 32, 0.352);
  const cheek = [
    [-0.295, 0.385],
    [0.273, 0.39],
    [0.35, 0.51],
    [0.352, 0.89],
    [0.26, 1.017],
    [0.08, 1.055],
    [-0.077, 1.004],
    [-0.18, 0.81],
    [-0.314, 0.59],
  ];
  for (const s of [-1, 1]) {
    b.profile(ORANGE, cheek, 0.085, s * 0.202, 0.027);
    b.hub(SHOULDER_OFFSET, SHOULDER_HEIGHT, s * 0.275, 0.235, s, 10);
    b.cyl(BLACK, -0.175, 0.565, s * 0.261, 0.035, 0.032);
  }
  b.box(CAST, -0.064, 0.507, 0, 0.47, 0.19, 0.4);
  b.cyl(MOTOR, -0.149, 0.586, -0.27, 0.131, 0.29);
  for (let i = 0; i < 6; i++) b.cyl(IRON, -0.149, 0.586, -0.29 - i * 0.016, 0.134, 0.007);
  b.box(MOTOR, -0.278, 0.502, 0.072, 0.15, 0.18, 0.162);
  b.box(IRON, -0.36, 0.5, 0.071, 0.012, 0.135, 0.118);
  return b.finish();
}
function upperLink() {
  const b = new Casting();
  const p = [
    [-0.19, -0.11],
    [-0.11, -0.225],
    [0.2, -0.233],
    [0.42, -0.132],
    [0.94, -0.115],
    [1.15, -0.172],
    [1.4, -0.155],
    [1.51, -0.068],
    [1.53, 0.085],
    [1.43, 0.177],
    [1.18, 0.189],
    [0.99, 0.151],
    [0.44, 0.166],
    [0.19, 0.236],
    [-0.06, 0.225],
    [-0.18, 0.134],
  ];
  b.profile(ORANGE, p, 0.29, 0, 0.027);
  const scallop = [
    [0.18, -0.137],
    [0.33, -0.142],
    [0.5, -0.076],
    [1.03, -0.059],
    [1.15, -0.098],
    [1.21, -0.047],
    [1.14, 0.069],
    [0.63, 0.1],
    [0.42, 0.105],
    [0.21, 0.171],
  ];
  for (const s of [-1, 1]) {
    b.profile(CAST, scallop, 0.009, s * 0.158, 0.006);
    b.profile(
      ORANGE,
      [
        [0.27, -0.071],
        [0.48, -0.05],
        [0.98, -0.012],
        [1.09, 0.037],
        [0.54, 0.065],
        [0.3, 0.108],
      ],
      0.01,
      s * 0.168,
      0.008,
    );
    b.hub(1.36, 0, s * 0.166, 0.174, s);
    for (const x of [0.36, 1.06]) b.cyl(BLACK, x, 0.091, s * 0.184, 0.011, 0.012, 'z', 6);
  }
  // The elbow harness is clamped along the back of the first casting.
  for (const z of [-0.072, 0.013, 0.09]) {
    b.hose(
      RUBBER,
      [
        [0.035, 0.228, z],
        [0.24, 0.282, z],
        [0.47, 0.264, z],
        [0.86, 0.216, z],
        [1.13, 0.247, z],
        [1.34, 0.288, z],
        [1.48, 0.216, z],
      ],
      0.032,
    );
  }
  for (const x of [0.39, 0.91]) {
    b.box(MOTOR, x, 0.226, 0, 0.057, 0.055, 0.235);
    b.box(IRON, x, 0.257, 0, 0.029, 0.012, 0.238);
  }
  return b.finish();
}
function forearm() {
  const b = new Casting();
  // Offset the transmission around the elbow so its end cover sits proud of A2.
  b.cyl(ORANGE, 0, 0, 0.013, 0.218, 0.448, 'z', 28);
  b.cyl(BLACK, 0, 0, -0.236, 0.176, 0.047, 'z', 28);
  b.cyl(MOTOR, 0, 0, -0.331, 0.14, 0.156, 'z', 24);
  for (let i = 0; i < 7; i++) b.cyl(IRON, 0, 0, -0.279 - i * 0.017, 0.144, 0.007, 'z', 24);
  b.cyl(BLACK, 0, 0, -0.415, 0.115, 0.023, 'z', 20);
  b.hub(0, 0, 0.242, 0.192, 1, 9);
  const outer = [
    [-0.105, -0.135],
    [0.125, -0.184],
    [0.342, -0.136],
    [1.094, -0.086],
    [1.36, -0.1],
    [1.45, -0.07],
    [1.49, 0.055],
    [1.4, 0.115],
    [1.08, 0.115],
    [0.53, 0.181],
    [0.218, 0.199],
    [-0.085, 0.149],
  ];
  b.profile(ORANGE, outer, 0.216, 0, 0.019);
  for (const s of [-1, 1]) {
    const panel = [
      [0.228, 0.009],
      [0.345, -0.077],
      [0.974, -0.049],
      [1.13, 0.008],
      [1.079, 0.062],
      [0.576, 0.1],
      [0.312, 0.131],
    ];
    b.profile(CAST, panel, 0.008, s * 0.119, 0.006);
    b.profile(
      ORANGE_EDGE,
      [
        [0.3, 0.026],
        [0.38, -0.025],
        [0.89, -0.009],
        [1.007, 0.032],
        [0.66, 0.062],
        [0.375, 0.09],
      ],
      0.008,
      s * 0.128,
      0.005,
    );
    for (const x of [0.305, 0.984]) b.cyl(IRON, x, 0.075, s * 0.136, 0.009, 0.009, 'z', 6);
  }
  for (const z of [-0.048, 0.035]) {
    b.hose(
      RUBBER,
      [
        [-0.161, 0.158, z],
        [-0.1, 0.326, z],
        [0.13, 0.349, z],
        [0.41, 0.221, z],
        [0.78, 0.172, z],
        [1.12, 0.15, z],
        [1.32, 0.116, z],
      ],
      0.028,
    );
  }
  b.box(MOTOR, 0.477, 0.2, 0, 0.054, 0.054, 0.181);
  b.box(IRON, 0.477, 0.23, 0, 0.019, 0.009, 0.175);
  b.box(MOTOR, 1.025, 0.14, 0, 0.047, 0.039, 0.178);
  b.cyl(MOTOR, 1.3, 0, 0, 0.119, 0.14, 'x', 24);
  b.cyl(IRON, 1.385, 0, 0, 0.121, 0.035, 'x', 24);
  return b.finish();
}
function wristFork() {
  const b = new Casting();
  b.cyl(ORANGE, -0.053, 0, 0, 0.128, 0.146, 'x', 24);
  for (const s of [-1, 1]) {
    b.profile(
      ORANGE,
      [
        [-0.094, -0.105],
        [0.035, -0.105],
        [0.102, -0.046],
        [0.103, 0.049],
        [0.035, 0.105],
        [-0.092, 0.105],
      ],
      0.045,
      s * 0.079,
      0.012,
    );
    b.cyl(IRON, 0, 0, s * 0.115, 0.067, 0.017);
    b.cyl(BLACK, 0, 0, s * 0.125, 0.043, 0.008);
  }
  return b.finish();
}
function wristBend() {
  const b = new Casting();
  b.cyl(MOTOR, 0, 0, 0, 0.068, 0.122, 'z');
  b.cyl(ORANGE, 0.091, 0, 0, 0.078, 0.155, 'x', 20, 0.074);
  b.cyl(BLACK, 0.164, 0, 0, 0.081, 0.018, 'x', 20);
  b.cyl(BRIGHT, 0.181, 0, 0, 0.082, 0.019, 'x', 20);
  return b.finish();
}
function toolGeometry(station) {
  const b = new Casting();
  b.cyl(MOTOR, 0.202, 0, 0, 0.084, 0.039, 'x', 20);
  for (let i = 0; i < 6; i++) {
    const a = (i * TURN) / 6;
    b.cyl(BRIGHT, 0.22, 0.067 * Math.sin(a), 0.067 * Math.cos(a), 0.009, 0.012, 'x', 6);
  }
  if (station === 0) {
    // Remote laser welding head with copper tip, collimator, and side services.
    b.box(IRON, 0.302, 0, 0, 0.165, 0.119, 0.111);
    b.box(BLACK, 0.309, 0.073, 0, 0.123, 0.048, 0.09);
    b.cyl(MOTOR, 0.421, 0, 0, 0.056, 0.109, 'x', 20);
    b.cyl(COPPER, 0.492, 0, 0, 0.053, 0.031, 'x', 20);
    b.cyl(IRON, 0.537, 0, 0, 0.033, 0.069, 'x', 20, 0.048);
    b.cyl(BLACK, 0.574, 0, 0, 0.032, 0.012, 'x', 20);
    b.cyl(0x345061, 0.58, 0, 0, 0.022, 0.002, 'x', 20);
    for (const z of [-0.032, 0.032])
      b.hose(
        RUBBER,
        [
          [0.145, 0.068, z],
          [0.226, 0.139, z],
          [0.317, 0.138, z],
          [0.343, 0.088, z],
        ],
        0.014,
      );
  } else if (station === 1) {
    b.cyl(IRON, 0.291, 0, 0, 0.071, 0.136, 'x', 16);
    for (let i = 0; i < 5; i++) b.cyl(MOTOR, 0.24 + i * 0.022, 0, 0, 0.074, 0.009, 'x', 16);
    b.cyl(CAST, 0.376, 0, 0, 0.057, 0.042, 'x', 16);
    b.cyl(BRIGHT, 0.432, 0, 0, 0.028, 0.084, 'x', 16);

    b.hose(
      RUBBER,
      [
        [0.15, 0.063, 0],
        [0.188, 0.115, 0],
        [0.259, 0.13, 0],
        [0.31, 0.076, 0],
      ],
      0.016,
    );
  } else {
    b.box(IRON, 0.249, 0, 0, 0.063, 0.139, 0.197);
    b.box(MOTOR, 0.314, 0, 0, 0.11, 0.135, 0.192);
    b.box(BLACK, 0.375, 0, 0, 0.018, 0.114, 0.171);
    for (const z of [-0.052, 0.052]) {
      b.cyl(IRON, 0.395, 0, z, 0.032, 0.037, 'x', 20);
      b.cyl(0x28546c, 0.418, 0, z, 0.024, 0.008, 'x', 20);
    }
    b.box(0x63dfff, 0.411, 0.043, 0, 0.009, 0.009, 0.075);
  }
  return b.finish();
}

function spindleSocket() {
  const b = new Casting();
  b.cyl(IRON, 0.482, 0, 0, 0.021, 0.018, 'x', 16);
  b.cyl(BLACK, 0.499, 0, 0, 0.017, 0.022, 'x', 6);
  return b.finish();
}

function labelMaterial() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#272d30';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#e4e3de';
  g.font = 'italic bold 54px Arial';
  g.fillText('AXIS', 20, 74);
  g.fillStyle = '#fd8c43';
  g.fillRect(180, 23, 4, 78);
  g.fillStyle = '#d5d8d6';
  g.font = 'bold 23px monospace';
  g.fillText('KR 210', 205, 58);
  g.font = '14px monospace';
  g.fillText('SERVO SYSTEM', 205, 86);
  let x = 398;
  for (const w of [3, 6, 2, 4, 8, 3, 5, 2, 7, 2, 4, 6]) {
    g.fillRect(x, 30, w, 58);
    x += w + 3;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    name: 'Manipulator type plate',
    map: tex,
    roughness: 0.54,
    metalness: 0.16,
  });
}

function segment(name, geometry, parent) {
  const o = new THREE.Mesh(geometry, paint);
  o.name = name;
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}

function buildSparks(scene, armIndex) {
  // A fixed GPU pool reconstructs individual ejections analytically. Spawns
  // follow tool contacts, with 0.5*g*t² curvature and finite cooling times.
  const geom = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geom.setAttribute('position', quad.getAttribute('position'));
  geom.setAttribute('uv', quad.getAttribute('uv'));
  geom.setIndex(quad.index);
  const count = 50;
  const motion = new Float32Array(count * 4);
  const data = new Float32Array(count * 4);
  let seed = 108 + armIndex * 197;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const a = TURN * rand(),
      speed = 0.65 + rand() ** 1.8 * 3.35;
    const y = -0.35 + rand() * 1.18,
      flat = Math.sqrt(1 - y * y);
    motion.set(
      [Math.cos(a) * flat * speed, y * speed, Math.sin(a) * flat * speed, 0.12 + rand() * 0.36],
      i * 4,
    );
    data.set([rand() * 0.075, 0.0017 + rand() * 0.0025, 0.016 + rand() * 0.022, rand()], i * 4);
  }
  geom.setAttribute('ejection', new THREE.InstancedBufferAttribute(motion, 4));
  geom.setAttribute('grain', new THREE.InstancedBufferAttribute(data, 4));
  geom.instanceCount = count;
  const uniforms = { age: { value: -1 } };
  const mat = new THREE.ShaderMaterial({
    name: 'Analytic weld spatter',
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 ejection;
      attribute vec4 grain;
      uniform float age;
      varying vec2 vUv;
      varying float vLife;
      void main() {
        vUv=uv; float t=age-grain.x;
        vLife=clamp(t/ejection.w,0.,1.);
        vec3 v=ejection.xyz;
        vec3 p=v*t+vec3(0.,-4.905*t*t,0.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 axis=(mat3(modelViewMatrix)*(v+vec3(0.,-9.81*t,0.))).xy;
        float speed=length(axis); axis/=max(speed,.01);
        mv.xy+=axis*position.x*max(.008,speed*grain.z)+vec2(-axis.y,axis.x)*position.y*grain.y*2.;
        gl_Position=projectionMatrix*mv;
        if(t<0. || t>ejection.w) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv; varying float vLife;
      void main() {
        float width=1.-abs(vUv.y*2.-1.);
        float tap=1.-pow(abs(vUv.x*2.-1.),2.);
        float a=width*tap*(1.-vLife*vLife);
        vec3 hot=mix(vec3(8.,4.,1.45),vec3(2.6,.40,.035),vLife);
        gl_FragColor=vec4(hot,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sparks = new THREE.Mesh(geom, mat);
  sparks.name = 'Weld spatter';
  sparks.frustumCulled = false;
  sparks.visible = false;
  scene.add(sparks);
  const pulseMaterial = new THREE.ShaderMaterial({
    name: 'Weld arc',
    uniforms: { strength: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*.22;gl_Position=projectionMatrix*c;}`,
    fragmentShader: `varying vec2 vUv;uniform float strength;void main(){vec2 d=(vUv-.5)*2.;float r=dot(d,d);float core=exp(-r*160.);float glow=exp(-r*13.);gl_FragColor=vec4(mix(vec3(2.,4.,9.),vec3(10.),core),(core+glow*.45)*strength);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const pulse = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pulseMaterial);
  pulse.name = 'Laser weld focal spot';
  pulse.visible = false;
  pulse.frustumCulled = false;
  scene.add(pulse);
  return { sparks, pulse, uniforms, born: -1000, lastEvent: -1, light: null };
}

function scanProjector(tool) {
  // A texture gobo illuminates the actual bodywork, with its folds, glazing
  // and wheel openings all receiving the scan through the material BRDF.
  const width = 128,
    pixels = new Uint8Array(width * 4);
  for (let x = 0; x < width; x++) {
    const d = (x + 0.5) / width - 0.5;
    const value = Math.round(255 * Math.exp(-d * d * 1350));
    pixels.set([value, value, value, 255], x * 4);
  }
  const texture = new THREE.DataTexture(pixels, width, 1);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const light = new THREE.SpotLight(0x3abaff, 0, 0.95, 0.61, 0.25, 2);
  light.name = 'Structured light projector';
  light.shadow.camera.near = 0.015;
  light.map = texture;
  light.position.set(TOOL_LENGTH[2], 0, 0);
  light.target.position.set(TOOL_LENGTH[2] + 1, 0, 0);
  tool.add(light, light.target);
  return light;
}

function smooth(a, b, x) {
  const u = CLAMP((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

function createArm(scene, common, type, side) {
  const stationX = (type - 1) * 9;
  const stationZ = type === 0 ? 8.8 : 0;
  const baseX = stationX + (side > 0 ? -1.68 : 1.28);
  const root = new THREE.Group();
  root.name = `IR-${type + 1}${side > 0 ? 'B' : 'A'} · ${['welding', 'assembly', 'metrology'][type]}`;
  root.position.set(baseX, 0, stationZ + side * 2.65);
  scene.add(root);
  segment('Pedestal', common.base, root);
  const yaw = segment('A1 · turning column', common.turret, root);
  const upper = segment('A2 · main arm', common.upper, yaw);
  upper.position.set(SHOULDER_OFFSET, SHOULDER_HEIGHT, 0);
  const fore = segment('A3 · articulated forearm', common.forearm, upper);
  fore.position.x = FIRST;
  const roll = segment('A4 · wrist roll', common.fork, fore);
  roll.position.x = SECOND;
  const bend = segment('A5 · wrist pitch', common.bend, roll);
  const tool = segment('A6 · tool flange', common.tools[type], bend);
  const spindle = type === 1 ? segment('Torque spindle', common.socket, tool) : null;
  const tip = new THREE.Object3D();
  tip.name = 'Tool center point';
  tip.position.x = TOOL_LENGTH[type];
  tool.add(tip);
  if (common.label)
    for (const s of [-1, 1]) {
      const label = new THREE.Mesh(common.labelQuad, common.label);
      label.name = 'Type plate';
      label.position.set(0.727, 0.01, s * 0.184);
      label.rotation.y = s < 0 ? PI : 0;
      upper.add(label);
    }
  const effects = type === 0 ? buildSparks(scene, side > 0 ? 1 : 0) : null;
  const scanner = type === 2 && side > 0 ? scanProjector(tool) : null;
  return {
    scanner,
    spindle,
    id: root.name.split(' ')[0],
    station: type,
    root,
    yaw,
    upper,
    fore,
    roll,
    bend,
    tool,
    tip,
    side,
    stationX,
    stationZ,
    baseX,
    effects,
    joints: new Float32Array(6),
    tcp: new THREE.Vector3(),
    engaged: false,
  };
}

const work = new THREE.Vector3(),
  park = new THREE.Vector3(),
  axis = new THREE.Vector3();
function solve(arm, cycle, t) {
  const { station: k, side: s, stationX: x, baseX: bx } = arm;
  const seq = cycle + (s > 0 ? 0.004 : 0);
  const workBlend = smooth(0.008, 0.096, cycle) * (1 - smooth(0.622, 0.718, cycle));
  const u = CLAMP((seq - 0.096) / 0.51, 0, 0.999999);
  const f = u * 4,
    index = Math.floor(f),
    intra = f - index;
  const waypoint = index + smooth(0.55, 1, intra);
  const orientationX = k === 0 ? 0.14 : k === 1 ? 0 : 0.29;
  const torque = CLAMP((seq - 0.391) / (0.607 - 0.391), 0, 0.999999) * 5;
  const bolt = Math.floor(torque),
    boltPhase = torque - bolt;
  if (k === 0) {
    // Programmed seams along the upper door aperture, alternating long/short dwell.
    const path = WELDS[s > 0 ? 1 : 0];
    const a = path[index],
      b = path[index + 1],
      fraction = waypoint - index;
    const retreat = 0.042 * Math.sin(Math.PI * fraction);
    work.set(
      x + THREE.MathUtils.lerp(a[0], b[0], fraction),
      THREE.MathUtils.lerp(a[1], b[1], fraction),
      s * (THREE.MathUtils.lerp(a[2], b[2], fraction) + retreat),
    );
  } else if (k === 1) {
    // Track the lifting wheel without touching it. After the lift seats, the
    // nutrunner verifies the five existing lug bolts in a star sequence.
    const axle = s > 0 ? -1.42 : 1.46;
    const hubY = 0.351 + Math.max(0.58, 0.82 - 0.255 * (1 - smooth(0.065, 0.391, cycle)));
    const start = (TURN * ((bolt * 2) % 5)) / 5;
    const end = bolt === 4 ? start : (TURN * (((bolt + 1) * 2) % 5)) / 5;
    const move = smooth(0.56, 0.93, boltPhase);
    const withdraw = 0.048 * Math.sin(PI * move) + 0.09 * (1 - smooth(0.37, 0.395, cycle));
    const xBolt = 0.058 * THREE.MathUtils.lerp(Math.cos(start), Math.cos(end), move);
    const yBolt = 0.058 * THREE.MathUtils.lerp(Math.sin(start), Math.sin(end), move);
    work.set(x + axle + xBolt, hubY + yBolt, s * (0.966 + withdraw));
  } else {
    const sweep = 0.5 - 0.5 * Math.cos(u * PI);
    work.set(
      x + (s > 0 ? -1.51 : 1.42) + (s > 0 ? 1 : -1) * sweep * 2.15,
      1.71 + 0.32 * Math.sin(sweep * PI),
      s * 1.22,
    );
  }
  park.set(bx + (s > 0 ? 0.42 : -0.35), 2.09 + (k === 2 ? 0.13 : 0), s * 1.81);
  work.lerp(park, 1 - workBlend);
  work.z += arm.stationZ;
  const dY = THREE.MathUtils.lerp(-0.58, k === 1 ? 0 : k === 0 ? -0.28 : -0.39, workBlend);
  // Approach the nutrunner obliquely before straightening onto its bolt axis.
  // This keeps the two wrist rolls clear of the coaxial A5 singularity.
  const entrySkew = k === 1 ? -0.49 * Math.sin(workBlend * PI) : 0;
  axis.set(s * (orientationX + entrySkew), dY, -s).normalize();
  const toolLength = TOOL_LENGTH[k];
  const dx = work.x - bx - axis.x * toolLength;
  const dz = work.z - arm.root.position.z - axis.z * toolLength;
  const a1 = Math.atan2(-dz, dx);
  const reach = Math.sqrt(dx * dx + dz * dz) - SHOULDER_OFFSET;
  const rise = work.y - axis.y * toolLength - SHOULDER_HEIGHT;
  const cosElbow = CLAMP(
    (reach * reach + rise * rise - FIRST * FIRST - SECOND * SECOND) / (2 * FIRST * SECOND),
    -1,
    1,
  );
  const a3 = -Math.acos(cosElbow);
  const a2 =
    Math.atan2(rise, reach) - Math.atan2(SECOND * Math.sin(a3), FIRST + SECOND * Math.cos(a3));
  // Solve the spherical wrist in the elbow's coordinate frame. The Z pitch
  // and two X rolls can align a tool even when its axis leaves the base plane.
  const ca = Math.cos(a1),
    sa = Math.sin(a1),
    ab = a2 + a3;
  const radial = ca * axis.x - sa * axis.z,
    lateral = sa * axis.x + ca * axis.z;
  const localX = Math.cos(ab) * radial + Math.sin(ab) * axis.y;
  const localY = -Math.sin(ab) * radial + Math.cos(ab) * axis.y;
  const a5 = Math.acos(CLAMP(localX, -1, 1));
  const a4 = Math.atan2(lateral, localY);
  const a6 = -a4 + (k === 1 ? 0 : 0.12 * Math.sin(u * PI));
  if (arm.spindle) arm.spindle.rotation.x = TURN * (bolt + smooth(0.09, 0.46, boltPhase)) * 0.8;
  arm.yaw.rotation.y = a1;
  arm.upper.rotation.z = a2;
  arm.fore.rotation.z = a3;
  arm.roll.rotation.x = a4;
  arm.bend.rotation.z = a5;
  arm.tool.rotation.x = a6;
  arm.joints[0] = a1;
  arm.joints[1] = a2;
  arm.joints[2] = a3;
  arm.joints[3] = a4;
  arm.joints[4] = a5;
  arm.joints[5] = a6;
  arm.tip.getWorldPosition(arm.tcp);
  arm.engaged = cycle >= 0.096 && cycle < 0.607 && (k === 2 || intra < 0.55);
  if (k === 1)
    arm.engaged = cycle >= 0.395 && cycle < 0.607 && boltPhase >= 0.09 && boltPhase <= 0.46;
  if (arm.scanner) arm.scanner.intensity = arm.engaged ? 5.4 : 0;
  if (arm.effects) {
    const fx = arm.effects;
    // Two short pulses per stationary weld. Never attach cooling grains to
    // the moving nozzle: each burst owns its world-space contact position.
    const sub = intra >= 0.29 ? 1 : 0;
    const event = index * 2 + sub;
    const triggered = arm.engaged && intra >= (sub ? 0.29 : 0.07);
    if (triggered && event !== fx.lastEvent) {
      fx.born = t;
      fx.lastEvent = event;
      fx.sparks.position.copy(arm.tcp);
      fx.pulse.position.copy(arm.tcp);
    }
    if (cycle < 0.07 || cycle > 0.73 || t < fx.born) {
      fx.lastEvent = -1;
      fx.born = -1000;
    }
    const age = t - fx.born;
    fx.uniforms.age.value = age;
    fx.sparks.visible = age >= 0 && age < 0.56;
    fx.pulse.visible = age >= 0 && age < 0.061;
    fx.pulse.material.uniforms.strength.value = Math.exp(-56 * Math.max(age, 0));
  }
}

export function buildRobotics(scene) {
  const common = {
    base: foundation(),
    turret: turret(),
    upper: upperLink(),
    forearm: forearm(),
    fork: wristFork(),
    bend: wristBend(),
    socket: spindleSocket(),
    tools: [0, 1, 2].map(toolGeometry),
    label: labelMaterial(),
    labelQuad: new THREE.PlaneGeometry(0.43, 0.1075),
  };
  const arms = [];
  for (let i = 0; i < 3; i++)
    for (const side of [-1, 1]) arms.push(createArm(scene, common, i, side));
  // Both weld heads share the short-range bounced arc light. The brighter
  // current pulse owns it while grains from either head continue cooling.
  const arcLight = new THREE.PointLight(0x9ecfff, 0, 1.15, 2);
  arcLight.name = 'Welding arc spill';
  scene.add(arcLight);
  function update(t, cycle) {
    for (const arm of arms) solve(arm, cycle, t);
    const a = arms[0].effects,
      b = arms[1].effects;
    const latestArm = a.born > b.born ? arms[0] : arms[1];
    const latest = latestArm.effects;
    const age = t - latest.born;
    arcLight.intensity = age >= 0 && age < 0.11 ? 5.2 * Math.exp(-age * 55) : 0;
    arcLight.position.copy(latest.pulse.position);
    arcLight.position.z += latestArm.side * 0.06;
  }
  update(0, 0);
  return { update, arms, robotCount: arms.length };
}

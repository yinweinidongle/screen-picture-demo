import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const X = -9;
const FAR_COLUMN_Z = 4.38;
const AXIS_Y = 3.92;
const RACK_YAW = -0.24;
const OPEN_ANGLE = THREE.MathUtils.degToRad(58);
const RACK = new THREE.Vector3(-10.68, 1.035, 3.26);
const WRIST = new THREE.Vector3(-0.54, 0.61, 0.398);
const STOW = new THREE.Vector3(0.22, 0.17, 0.32);
const RACK_GAP = 0.376;
const PI = Math.PI;
const UP = new THREE.Vector3(0, 1, 0);
const orient = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const unit = new THREE.Quaternion();
const color = (name, c, r = 0.42, m = 0.4) =>
  new THREE.MeshStandardMaterial({ name, color: c, roughness: r, metalness: m });

function materials() {
  return {
    structure: color('Gantry • dove grey enamel', 0xa5b1ae, 0.47, 0.38),
    drive: color('Gantry • marine drive enamel', 0x517678, 0.48, 0.39),
    dark: color('Gantry • black oxide', 0x273136, 0.47, 0.6),
    alu: color('Gantry • milled aluminum', 0xb6c3c6, 0.31, 0.76),
    signal: color('Gantry • signal amber', 0xe4a535, 0.44, 0.23),
    pad: color('Bellows • conductive silicone', 0x333c3e, 0.76, 0.05),
    vacuum: color('Vacuum manifold and seals', 0x347b88, 0.4, 0.32),
  };
}

class Fabrication {
  constructor(name) {
    this.name = name;
    this.parts = new Map();
  }
  add(mat, geom, at, q = unit) {
    geom.applyQuaternion(q);
    geom.translate(...at);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(geom);
  }
  box(mat, x, y, z, w, h, d) {
    this.add(mat, new THREE.BoxGeometry(w, h, d), [x, y, z]);
  }
  cyl(mat, x, y, z, r, h, axis = 'y', n = 16, r2 = r) {
    this.add(
      mat,
      new THREE.CylinderGeometry(r, r2, h, n),
      [x, y, z],
      axis === 'x' ? orient(0, 0, -PI / 2) : axis === 'z' ? orient(PI / 2, 0, 0) : unit,
    );
  }
  rod(mat, a, b, width, depth = width, circular = false) {
    const p = new THREE.Vector3(...a),
      q = new THREE.Vector3(...b);
    const d = q.clone().sub(p);
    const g = circular
      ? new THREE.CylinderGeometry(width, width, d.length(), 10)
      : new THREE.BoxGeometry(width, d.length(), depth);
    this.add(
      mat,
      g,
      p.lerp(q, 0.5).toArray(),
      new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()),
    );
  }
  tube(mat, p, r) {
    const path = new THREE.CatmullRomCurve3(p.map((a) => new THREE.Vector3(...a)));
    this.add(mat, new THREE.TubeGeometry(path, 16, r, 6, false), [0, 0, 0]);
  }
  finish(parent) {
    const node = new THREE.Group();
    node.name = this.name;
    parent.add(node);
    for (const [mat, pieces] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = mat.name;
      node.add(mesh);
      for (const g of pieces) g.dispose();
    }
    return node;
  }
}

function makePortal(root, m) {
  const f = new Fabrication('D01 • cantilever runway');
  for (const x of [-12.18, -6.91]) {
    f.box(m.dark, x, 0.043, FAR_COLUMN_Z, 0.49, 0.086, 0.47);
    for (const dx of [-0.178, 0.178])
      for (const dz of [-0.169, 0.169])
        f.cyl(m.alu, x + dx, 0.104, FAR_COLUMN_Z + dz, 0.026, 0.035, 'y', 6);
    f.box(m.structure, x, 2.085, FAR_COLUMN_Z, 0.218, 4.13, 0.235);
    for (const dx of [-0.106, 0.106])
      f.box(m.structure, x + dx, 2.07, FAR_COLUMN_Z, 0.049, 4.11, 0.33);
    f.box(m.signal, x, 0.51, FAR_COLUMN_Z, 0.258, 0.82, 0.336);
    f.box(m.dark, x, 0.31, FAR_COLUMN_Z, 0.262, 0.078, 0.34);
    f.box(m.structure, x, 4.17, 2.62, 0.188, 0.324, 3.76);
    for (const y of [4.0, 4.34]) f.box(m.alu, x, y, 2.62, 0.242, 0.037, 3.76);
    f.rod(m.structure, [x, 3.1, FAR_COLUMN_Z], [x, 4.02, 3.28], 0.124, 0.13);
    for (const z of [0.81, 4.1]) f.box(m.dark, x, 4.38, z, 0.25, 0.055, 0.24);
  }
  const mid = (-12.65 - 6.52) * 0.5;
  for (const z of [0.81, 4.1]) {
    f.box(m.drive, mid, 4.48, z, 6.13, 0.212, 0.17);
    f.box(m.alu, mid, 4.601, z, 6.19, 0.044, 0.078);
    f.box(m.dark, mid, 4.422, z + 0.089, 6.01, 0.041, 0.018);
    for (let x = -12.35; x < -6.7; x += 0.42)
      f.cyl(m.alu, x, 4.482, z + 0.098, 0.012, 0.015, 'z', 6);
  }
  f.box(m.dark, -12.27, 4.56, 4.23, 0.42, 0.214, 0.208);
  for (let i = 0; i < 6; i++) f.box(m.alu, -12.42 + i * 0.05, 4.56, 4.34, 0.017, 0.177, 0.024);
  return f.finish(root);
}

function makeAxes(root, m) {
  const xf = new Fabrication('X1 • longitudinal bridge');
  xf.box(m.structure, 0, 4.707, 2.45, 0.19, 0.168, 3.6);
  for (const x of [-0.086, 0.086]) xf.box(m.alu, x, 4.802, 2.45, 0.045, 0.051, 3.63);
  for (const z of [0.81, 4.1]) {
    xf.box(m.drive, 0, 4.7, z, 0.53, 0.151, 0.31);
    for (const dx of [-0.18, 0.18]) xf.cyl(m.dark, dx, 4.637, z, 0.063, 0.17, 'z');
  }
  xf.box(m.drive, 0, 4.812, 3.97, 0.28, 0.135, 0.22);
  const xNode = xf.finish(root);
  const zf = new Fabrication('Z1 • cross slide');
  zf.box(m.dark, 0, 4.81, 0, 0.344, 0.116, 0.32);
  zf.box(m.drive, 0, 4.69, 0, 0.39, 0.135, 0.326);
  // The mast rides beside the cross beam; a yoke transfers load to both rails.
  zf.box(m.alu, 0.186, 4.49, 0, 0.12, 0.37, 0.25);
  zf.box(m.structure, 0.056, 4.316, 0, 0.34, 0.14, 0.297);
  zf.box(m.drive, 0, 4.11, 0, 0.257, 0.416, 0.229);
  zf.box(m.dark, 0, 3.924, 0, 0.279, 0.045, 0.255);
  for (const sign of [-1, 1]) zf.cyl(m.alu, sign * 0.097, 4.145, 0.119, 0.018, 0.018, 'z', 6);
  const zNode = zf.finish(xNode);
  const stages = [];
  // Three fixed-length telescopic sleeves overlap over the full stroke.
  for (const [i, w] of [0.189, 0.146, 0.105].entries()) {
    const mast = new Fabrication('Y' + (i + 1) + ' • nested lift sleeve');
    mast.box(i === 0 ? m.alu : m.structure, 0, -0.404, 0, w, 0.808, w);
    mast.box(m.dark, 0, -0.785, 0, w + 0.015, 0.046, w + 0.015);
    mast.box(m.alu, w * 0.51, -0.399, 0, 0.012, 0.707, w * 0.46);
    stages.push(mast.finish(zNode));
  }
  return { xNode, zNode, stages };
}

function makeGripper(root, m, door) {
  // Surface samples set the depth of each compliant cup to the actual panel
  // curvature. This works with both the side skin and revised door stampings.
  const sample = door.clone();
  sample.position.set(0, 0, 0);
  sample.quaternion.identity();
  sample.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const backward = new THREE.Vector3(0, 0, -1);
  const frame = new Fabrication('A • vacuum handling wrist');
  frame.cyl(m.dark, 0, 0.069, 0, 0.102, 0.137, 'y', 24);
  frame.cyl(m.drive, 0, -0.025, 0, 0.11, 0.07, 'y', 24);
  frame.cyl(m.alu, 0, -0.081, 0, 0.096, 0.038, 'y', 24);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    frame.cyl(m.dark, 0.078 * Math.cos(a), -0.104, 0.078 * Math.sin(a), 0.011, 0.012, 'y', 6);
  }
  frame.box(m.signal, 0, -0.235, 0, 0.112, 0.255, 0.103);
  frame.rod(m.alu, [-0.015, -0.205, -0.009], [-0.26, -0.55, -0.153], 0.061, 0.076);
  frame.rod(m.alu, [0.015, -0.205, -0.009], [0.26, -0.55, -0.153], 0.061, 0.076);
  frame.box(m.drive, 0, -0.563, -0.154, 0.618, 0.071, 0.076);
  frame.box(m.alu, 0, -0.675, -0.151, 0.068, 0.26, 0.073);
  frame.box(m.drive, 0, -0.798, -0.152, 0.451, 0.062, 0.073);
  for (const [px, py] of [
    [-0.249, -0.556],
    [0.243, -0.556],
    [-0.173, -0.799],
    [0.174, -0.799],
  ]) {
    const x = WRIST.x + px,
      y = WRIST.y + py;
    ray.set(new THREE.Vector3(x, y, 1.5), backward);
    const surface = ray.intersectObject(sample, true)[0];
    const face = (surface?.point.z ?? 0.042) - WRIST.z;
    const span = Math.max(0.035, -0.154 - face - 0.054);
    frame.cyl(m.alu, px, py, -0.154 - span / 2, 0.021, span, 'z');
    frame.cyl(m.dark, px, py, face + 0.05, 0.025, 0.021, 'z', 6);
    for (let i = 0; i < 3; i++)
      frame.cyl(m.pad, px, py, face + 0.014 + i * 0.012, 0.043 - i * 0.004, 0.012, 'z', 20);
    frame.cyl(m.vacuum, px, py, face + 0.004, 0.049, 0.008, 'z', 24, 0.038);
    frame.cyl(m.dark, px, py, -0.115, 0.015, 0.012, 'z', 6);
    frame.tube(
      m.vacuum,
      [
        [px * 0.4, -0.298, 0.019],
        [px * 0.83, -0.381, 0.035],
        [px * 0.91, py + 0.041, -0.109],
        [px, py + 0.017, -0.166],
      ],
      0.008,
    );
  }
  return frame.finish(root);
}

function makeMagazine(root, m, layout) {
  const f = new Fabrication('D01 • sequenced door magazine');
  // These coordinates belong to the cassette. Positive local Z is the pick face.
  for (const x of [-1.08, 0.04]) {
    f.box(m.dark, x, 0.075, -0.31, 0.23, 0.15, 0.22);
    f.box(m.drive, x, 0.164, -0.32, 0.133, 0.127, 1.05);
  }
  for (const z of [-0.804, 0.126]) {
    f.box(m.drive, -0.51, 0.178, z, 1.55, 0.126, 0.094);
    f.box(m.alu, -0.51, 0.252, z, 1.53, 0.029, 0.094);
  }
  for (let j = 0; j < 3; j++) {
    const z = -j * RACK_GAP;
    for (const x of [-0.82, -0.26]) {
      const seatY = RACK.y + layout.minY - 0.025;
      f.box(m.alu, x, (seatY + 0.22) / 2, z, 0.1, seatY - 0.22, 0.14);
      f.box(m.pad, x, seatY, z, 0.151, 0.062, 0.15);
      f.box(m.signal, x, seatY + 0.045, z - 0.081, 0.148, 0.14, 0.025);
    }
  }
  const rack = f.finish(root);
  rack.position.set(RACK.x, 0, RACK.z);
  rack.rotation.y = RACK_YAW;
  return rack;
}

const smooth = (p, a, b) => THREE.MathUtils.smootherstep(p, a, b);

export function buildDoorCell(scene, carriers, assets) {
  const doorName = 'FR_LH_door';
  const installed = carriers[0].body.getObjectByName(doorName);
  if (!installed)
    throw new Error('Door assembly requires FR_LH_door with an authored hinge datum.');
  const hinge = installed.position.clone();
  const group = new THREE.Group();
  group.name = 'D01 • Front door assembly';
  scene.add(group);
  const mat = materials();
  makePortal(group, mat);
  const axes = makeAxes(group, mat);
  const wrist = makeGripper(group, mat, installed);
  const sample = installed.clone();
  sample.position.set(0, 0, 0);
  const bounds = new THREE.Box3().setFromObject(sample);
  const rack = makeMagazine(group, mat, { minY: bounds.min.y });
  const stock = Array.from({ length: 2 }, (_, i) => {
    const piece = assets.createDoor();
    piece.name = 'Door cassette reserve ' + (i + 1);
    group.add(piece);
    piece.rotation.y = RACK_YAW;
    return piece;
  });
  const rest = RACK.clone().add(STOW);
  const dock = new THREE.Vector3(X + hinge.x, 0.82 + hinge.y, hinge.z);
  const doorWorld = new THREE.Vector3(),
    toolHinge = new THREE.Vector3(),
    offset = new THREE.Vector3();
  const staged = new THREE.Vector3(),
    rackVector = new THREE.Vector3();
  const lifts = [
    new THREE.Vector3(0, 0.31, 0),
    new THREE.Vector3(-0.06, 0.25, 0.25),
    new THREE.Vector3(0, 0.055, 0.035),
  ];
  const doors = carriers.map((c) => c.body.getObjectByName(doorName));
  const parentPos = new THREE.Vector3();
  function update(t, p) {
    const round = Math.floor(t / 24);
    let active = null,
      index = -1;
    for (let i = 0; i < carriers.length; i++) {
      const c = carriers[i],
        d = doors[i];
      const slot = THREE.MathUtils.euclideanModulo(c.startSlot + round + 3, carriers.length) - 3;
      d.visible = slot >= -1;
      if (slot === -1) {
        active = c;
        index = i;
      } else {
        d.position.copy(hinge);
        d.rotation.y = 0;
      }
    }
    // The cassette indexes during the conveyor transfer. Its leading reserve
    // occupies the exact pose used by the next payload's physical door.
    const feed = smooth(p, 0.76, 0.97);
    stock.forEach((item, i) => {
      rackVector.set(0, 0, -RACK_GAP * (i + 1 - feed)).applyAxisAngle(UP, RACK_YAW);
      item.position.copy(RACK).add(rackVector);
    });

    // One rigid door moves from its cassette all the way to the latch. Until
    // index motion begins the active body remains stationary at X = -9 m.
    const lift = smooth(p, 0.129, 0.229),
      transport = smooth(p, 0.229, 0.443);
    const seat = smooth(p, 0.443, 0.516),
      closing = smooth(p, 0.535, 0.653);
    doorWorld.copy(RACK).addScaledVector(lifts[0], lift);
    staged.copy(dock).add(lifts[1]);
    doorWorld.lerp(staged, transport);
    staged.copy(dock).add(lifts[2]);
    doorWorld.lerp(staged, seat);
    doorWorld.lerp(dock, smooth(p, 0.516, 0.535));
    let yaw = THREE.MathUtils.lerp(RACK_YAW, OPEN_ANGLE, transport) * (1 - closing);
    const activeDoor = doors[index];
    if (p < 0.653) {
      active.body.getWorldPosition(parentPos);
      activeDoor.position.copy(doorWorld).sub(parentPos);
      activeDoor.rotation.y = yaw;
    } else {
      activeDoor.position.copy(hinge);
      activeDoor.rotation.y = 0;
    }
    toolHinge.copy(doorWorld);
    if (p < 0.125) {
      toolHinge.copy(rest).lerp(RACK, smooth(p, 0.013, 0.105));
    } else if (p > 0.653) {
      const off = smooth(p, 0.657, 0.717);
      toolHinge.copy(dock);
      toolHinge.y += 0.16 * off;
      toolHinge.z += 0.38 * off;
      const home = smooth(p, 0.717, 0.952);
      toolHinge.lerp(rest, home);
      yaw = THREE.MathUtils.lerp(0, RACK_YAW, home);
    }
    offset.copy(WRIST).applyAxisAngle(UP, yaw);
    wrist.position.copy(toolHinge).add(offset);
    wrist.rotation.y = yaw;
    axes.xNode.position.x = wrist.position.x;
    axes.zNode.position.z = wrist.position.z;
    const gap = AXIS_Y - (wrist.position.y + 0.138);
    const step = Math.max(0, (gap - 0.808) / 2);
    for (let i = 0; i < 3; i++) axes.stages[i].position.y = AXIS_Y - step * i;
    group.userData.doorPhase =
      p < 0.105
        ? 'approach'
        : p < 0.229
          ? 'pick'
          : p < 0.443
            ? 'transfer'
            : p < 0.535
              ? 'locate'
              : p < 0.653
                ? 'close'
                : p < 0.717
                  ? 'release'
                  : 'reset';
  }
  return { group, rack, wrist, stock, update, station: X };
}

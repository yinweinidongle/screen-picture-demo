import * as THREE from 'three';
import { buildDoorCell } from './doorCell.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { PITCH, CYCLE_SECONDS as PERIOD, transferFraction } from './cadence.js';
const SKIDS = 6;
const BODY_DATUM = 0.82;
const WAITING_CHASSIS = 0.58;
const LIFT_PARK = -0.255;

// The upper skids carry the painted body at its rocker datums. A second level
// holds the unbolted chassis on tyre rollers. Its open centre leaves a clear
// path for the fixed lift to engage the four battery-pack contact points.
function buildWheelSaddles() {
  const assembly = new THREE.Group();
  assembly.name = 'Lower skid • tyre saddles';
  const iron = new THREE.MeshStandardMaterial({
    name: 'Cradle steel',
    color: 0x47505a,
    roughness: 0.52,
    metalness: 0.66,
  });
  const zinc = new THREE.MeshStandardMaterial({
    name: 'Zinc roller',
    color: 0x9dabb3,
    roughness: 0.31,
    metalness: 0.78,
  });
  const batches = new Map([
    [iron, []],
    [zinc, []],
  ]);
  const cube = new THREE.BoxGeometry();
  const roller = new THREE.CylinderGeometry(1, 1, 1, 12);
  const matrix = new THREE.Matrix4();
  const axis = new THREE.Vector3(0, 1, 0);
  function place(geometry, material, center, size, quaternion = new THREE.Quaternion()) {
    matrix.compose(center, quaternion, size);
    batches.get(material).push(geometry.clone().applyMatrix4(matrix));
  }
  function box(center, size) {
    place(cube, iron, new THREE.Vector3(...center), new THREE.Vector3(...size));
  }
  function strut(from, to) {
    const start = new THREE.Vector3(...from),
      end = new THREE.Vector3(...to);
    const run = end.clone().sub(start);
    const size = new THREE.Vector3(0.076, run.length(), 0.11);
    place(
      cube,
      iron,
      start.lerp(end, 0.5),
      size,
      new THREE.Quaternion().setFromUnitVectors(axis, run.normalize()),
    );
  }
  const rollerRotation = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    Math.PI / 2,
  );
  for (const axle of [-1.42, 1.46]) {
    const end = Math.sign(axle);
    for (const z of [-0.817, 0.817]) {
      const y = WAITING_CHASSIS - 0.072;
      // Each fork hangs from the nearest skid cross-member, inside the fixed track.
      strut([end * 1.985, 0.68, z], [axle + end * 0.22, y, z]);
      box([axle, y, z], [0.515, 0.055, 0.217]);
      for (const dx of [-0.136, 0.136]) {
        const rollerY = WAITING_CHASSIS + 0.351 - Math.sqrt(0.351 ** 2 - dx ** 2) - 0.034;
        place(
          roller,
          zinc,
          new THREE.Vector3(axle + dx, rollerY, z),
          new THREE.Vector3(0.034, 0.19, 0.034),
          rollerRotation,
        );
        for (const side of [-1, 1])
          box([axle + dx, y + 0.023, z + side * 0.105], [0.071, 0.099, 0.023]);
      }
    }
  }
  for (const [material, geometries] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.name = material.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    assembly.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
  cube.dispose();
  roller.dispose();
  return assembly;
}

export function buildProduction({ scene, hall, robotics, assets, contactPatch, reflection }) {
  const saddles = buildWheelSaddles();
  const carriers = Array.from({ length: SKIDS }, (_, i) => {
    const startSlot = i - 3;
    const root = new THREE.Group();
    root.name = 'Skid payload ' + (i + 1);
    scene.add(root);
    // These stations receive kitted, pre-painted bodies. The same glazing and
    // sheet-metal meshes travel through all three operations.
    const body = assets.createCar('marriage');
    const chassis = assets.createChassis();
    root.add(body, chassis);
    const pallet = Math.abs(startSlot) <= 1 ? hall.pallets[startSlot + 1] : hall.pallets[0].clone();
    if (!pallet.parent) hall.root.add(pallet);
    pallet.name = 'Transfer skid ' + (i + 1);
    // Later clones may inherit an already installed saddle assembly.
    if (!pallet.getObjectByName(saddles.name)) pallet.add(saddles.clone());
    const support = pallet.children.find((child) => child.name.startsWith('Body datum clamps'));
    root.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.metalness > 0.3 || m.isMeshPhysicalMaterial) {
          m.envMap = reflection;
          m.envMapIntensity = 0.84;
        }
      }
    });
    contactPatch(root, 5.5, 2.7);
    return { root, body, chassis, pallet, support, startSlot, x: startSlot * PITCH };
  });

  const doorCell = buildDoorCell(scene, carriers, assets);

  function update(t) {
    const round = Math.floor(t / PERIOD);
    const p = THREE.MathUtils.euclideanModulo(t, PERIOD) / PERIOD;
    const step = THREE.MathUtils.smoothstep;
    const index = transferFraction(p);
    const raise = step(p, 0.065, 0.391);
    const retract = step(p, 0.606, 0.708);
    const upHeight = LIFT_PARK * (1 - raise);
    // The table travels 15 mm before picking up the pack. After the fasteners
    // seat, retract independently while the bolted chassis stays with its body.
    hall.lift.position.y = upHeight + LIFT_PARK * retract;
    for (const carrier of carriers) {
      const slot = THREE.MathUtils.euclideanModulo(carrier.startSlot + round + 3, SKIDS) - 3;
      const x = (slot + index) * PITCH;
      carrier.root.position.x = x;
      carrier.pallet.position.x = x;
      carrier.body.position.y = BODY_DATUM;
      if (carrier.support) carrier.support.position.y = 0;
      const datum =
        slot < 0
          ? WAITING_CHASSIS
          : slot > 0
            ? BODY_DATUM
            : Math.max(WAITING_CHASSIS, BODY_DATUM + upHeight);
      carrier.chassis.position.y = datum;
    }
    hall.update(t, p);
    robotics.update(t, p);
    doorCell.update(t, p);
    return p;
  }
  return { carriers, doorCell, update };
}

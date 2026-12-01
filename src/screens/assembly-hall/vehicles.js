import { Group, Vector3, DoubleSide } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DEEP_JADE = '#176a70';
const HINGE = new Vector3(0.923, 0.71, 0.89);
const DOOR = 'FR_LH_door';

async function readModel(loader, url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Vehicle asset HTTP ' + response.status);
  let bytes = await response.arrayBuffer();
  const signature = new Uint8Array(bytes, 0, 2);
  if (signature[0] === 31 && signature[1] === 139) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = await new Response(stream).arrayBuffer();
  }
  signal.throwIfAborted();
  return loader.parseAsync(bytes, '');
}

function coating(source, stage, color) {
  const material = source.clone();
  material.userData.vehiclePaint = true;
  material.name = stage === 'body' ? 'Bodycoat_BareAlloy' : 'Bodycoat_DeepJade';
  material.color.set(stage === 'body' ? '#acb6b7' : color);
  if (stage === 'body') {
    material.metalness = 0.82;
    material.roughness = 0.355;
    if (material.isMeshPhysicalMaterial) material.clearcoat = 0.015;
  }
  return material;
}

export function loadVehicleAssets(urls, signal) {
  const loader = new GLTFLoader();
  return Promise.all(
    [urls.vehicle, urls.chassis].map((url) => readModel(loader, url, signal)),
  ).then(([vehicle, platform]) => {
    const batches = [];
    let sourceCoat;
    for (const asset of [vehicle, platform]) {
      asset.scene.updateMatrixWorld(true);
      asset.scene.traverse((node) => {
        if (!node.isMesh) return;
        const material = node.material;
        const glazing = material.name.startsWith('Solar laminated');
        node.castShadow = !glazing;
        node.receiveShadow = true;
        if (glazing) {
          material.transparent = true;
          // Each glass piece retains the native material’s measured tint.
          material.depthWrite = false;
          material.side = DoubleSide;
          material.forceSinglePass = true;
          material.envMapIntensity = 0.72;
          node.renderOrder = 2;
        }
        if (material.name.startsWith('Bodycoat')) sourceCoat = material;
        if (asset === vehicle) {
          batches.push({ mesh: node, section: node.name.split('__')[0] });
        }
      });
    }

    function copyBatch(source, parent, material, isDoor) {
      const mesh = source.clone(false);
      source.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
      if (source.material === sourceCoat) mesh.material = material;
      if (isDoor) mesh.position.sub(HINGE);
      parent.add(mesh);
    }

    function makeDoor(stage, material) {
      const door = new Group();
      door.name = DOOR;
      door.position.copy(HINGE);
      door.userData.hingeAxis = [0, 1, 0];
      for (const { mesh, section } of batches) {
        if (!section.startsWith('Door')) continue;
        if ((stage === 'body' || stage === 'paint') && section !== 'DoorSkin') continue;
        copyBatch(mesh, door, material, true);
      }
      return door;
    }

    function createChassis() {
      const chassis = platform.scene.clone();
      chassis.name = 'Rolling chassis';
      return chassis;
    }

    function createCar(stage = 'inspection', options = {}) {
      const color = typeof options === 'string' ? options : options?.color || DEEP_JADE;
      const material = coating(sourceCoat, stage, color);
      const car = new Group();
      car.name = `EV_${stage}`;
      car.userData.paintColor = color;
      car.userData.frontLeftDoor = DOOR;
      car.userData.doorHinge = HINGE.toArray();
      car.userData.cockpit = {
        eye: [-0.098, 1.22, 0.367],
        look: [0.703, 0.88, 0.044],
        verticalFov: 60,
      };
      const bare = stage === 'body' || stage === 'paint';
      for (const { mesh, section } of batches) {
        if (section.startsWith('Door') || (bare && section !== 'Shell')) continue;
        copyBatch(mesh, car, material, false);
      }
      car.add(makeDoor(stage, material));
      if (stage === 'inspection') car.add(createChassis());
      return car;
    }

    // Closes in vehicle coordinates. Rotate +Y to swing outward on the driver side.
    function createDoor(options = {}) {
      const color = typeof options === 'string' ? options : options?.color || DEEP_JADE;
      return makeDoor('inspection', coating(sourceCoat, 'inspection', color));
    }
    return { createCar, createDoor, createChassis };
  });
}

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GATES } from './structures.js';
import { gateAttachment } from './radial-gates.js';

const DECK_Y = 58.55;
const DECK_Z = -9.35;
const BLOCK_CLEVIS = 0.44;
const DRUM_RADIUS = 0.65;
const UPPER_Y = 5.23;
const UPPER_Z = 2.45;
const closed = gateAttachment(0);
const restingLength = Math.hypot(
  UPPER_Y - (closed[0] + BLOCK_CLEVIS - DECK_Y),
  closed[1] - DECK_Z - UPPER_Z,
);

/** The three instances share Blender geometry; each gate gets an independent drive. */
export function installHoists(scene, { url, pickables, onReady }) {
  const slots = [];
  const openings = [0, 0, 0];
  let disposed = false;
  const controller = new AbortController();

  function pose(slot, opening) {
    const [elevation, downstream] = gateAttachment(opening);
    const y = elevation + BLOCK_CLEVIS - DECK_Y;
    const z = downstream - DECK_Z;
    const drop = UPPER_Y - y;
    const offset = z - UPPER_Z;
    const length = Math.hypot(drop, offset);
    const tilt = Math.atan2(-offset, drop);
    for (const side of slot.sides) {
      side.block.position.y = y;
      side.block.position.z = z;
      side.ropes.rotation.x = tilt;
      side.ropes.scale.y = length;
      // Two working falls on each sheave shorten as the winding drum turns.
      side.drum.rotation.x = ((restingLength - length) * 2) / DRUM_RADIUS;
    }
  }

  function releaseModel(model) {
    const geometries = new Set(),
      materials = new Set();
    model.traverse((node) => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) for (const mat of [].concat(node.material)) materials.add(mat);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  }

  async function load() {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('Hoist model HTTP ' + response.status);
    const { scene: model } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
    if (disposed) {
      releaseModel(model);
      return;
    }
    for (const [i, x] of GATES.entries()) {
      const instance = i === 0 ? model : model.clone(true);
      instance.name = 'Cable hoist ' + (i + 1);
      instance.userData.select = 'hoist';
      instance.position.set(x, DECK_Y, DECK_Z);
      instance.traverse((node) => {
        if (node.isMesh) node.castShadow = node.receiveShadow = true;
      });
      const sides = ['L', 'R'].map((side) => ({
        drum: instance.getObjectByName('Drum_' + side),
        block: instance.getObjectByName('Lower_' + side),
        ropes: instance.getObjectByName('Ropes_' + side),
      }));
      const slot = { instance, sides };
      slots.push(slot);
      scene.add(instance);
      pickables.push(instance);
      pose(slot, openings[i]);
    }
    onReady?.();
  }
  if (url)
    load().catch((error) => {
      if (!disposed) console.warn('启闭机模型加载失败', error);
    });
  return {
    update(values) {
      for (let i = 0; i < GATES.length; i++) {
        if (values[i] === openings[i]) continue;
        openings[i] = values[i];
        if (slots[i]) pose(slots[i], openings[i]);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      controller.abort();
      for (const { instance } of slots) {
        const index = pickables.indexOf(instance);
        if (index >= 0) pickables.splice(index, 1);
        instance.removeFromParent();
      }
      if (slots.length) releaseModel(slots[0].instance);
      slots.length = 0;
    },
  };
}

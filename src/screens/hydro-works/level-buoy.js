import * as T from 'three';
import { sampleReservoir, buoyMooring } from './reservoir-waves.js';

// A moored measuring buoy gives the forebay a fixed scale and follows the same
// long-wave elevation and slopes as the surrounding water.
export function installLevelBuoy(scene) {
  const buoy = new T.Group();
  const paint = new T.MeshStandardMaterial({ color: 0xd5942e, roughness: 0.53, metalness: 0.18 });
  const black = new T.MeshStandardMaterial({ color: 0x263330, roughness: 0.75 });
  const steel = new T.MeshStandardMaterial({ color: 0xb3b8ad, roughness: 0.33, metalness: 0.65 });
  const panel = new T.MeshStandardMaterial({ color: 0x233e51, roughness: 0.34, metalness: 0.36 });
  function part(geometry, material, x, y, z) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    buoy.add(item);
    return item;
  }
  part(new T.CylinderGeometry(0.94, 0.63, 0.52, 32), paint, 0, 0.16, 0);
  part(new T.CylinderGeometry(0.96, 0.96, 0.11, 32), black, 0, 0.24, 0);
  part(new T.CylinderGeometry(0.7, 0.91, 0.22, 32), paint, 0, 0.51, 0);
  for (const x of [-0.32, 0.32])
    for (const z of [-0.26, 0.26])
      part(new T.CylinderGeometry(0.03, 0.038, 1.36, 6), steel, x, 1.25, z);
  const bracket = part(new T.BoxGeometry(1.27, 0.08, 0.85), steel, 0, 1.95, 0);
  bracket.rotation.x = -0.28;
  const solar = part(new T.BoxGeometry(1.18, 0.028, 0.76), panel, 0, 2.014, 0);
  solar.rotation.x = bracket.rotation.x;
  part(new T.CylinderGeometry(0.025, 0.042, 0.78, 8), steel, 0, 2.39, 0.25);
  part(new T.CylinderGeometry(0.095, 0.095, 0.15, 12), paint, 0, 2.79, 0.25);
  buoy.position.set(buoyMooring.x, 53, buoyMooring.z);
  const surface = new T.Vector3();
  scene.add(buoy);
  return function update(level, time) {
    sampleReservoir(buoy.position.x, buoy.position.z, time, surface);
    buoy.position.y = level + surface.y;
    buoy.rotation.set(Math.atan(surface.z) * -0.87, 0, Math.atan(surface.x) * 0.87);
  };
}

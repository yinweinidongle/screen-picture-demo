import { PITCH, CYCLE_SECONDS, transferFraction } from './cadence.js';
import * as THREE from 'three';
import { buildPaintCell, fitCoating, PAINT_LINE_Z } from './paintCell.js';

export function buildWeldBranch(scene, hall, assets, contactPatch) {
  const paint = buildPaintCell(scene);
  const carriers = Array.from({ length: 4 }, (_, index) => {
    const id = index + 1;
    const root = new THREE.Group();
    root.name = 'Body-in-white carrier ' + id;
    const coating = fitCoating(assets.createCar('body'), id);
    const pallet = hall.pallets[0].clone();
    const saddle = pallet.children.find((o) => o.name.startsWith('Lower skid'));
    if (saddle) pallet.remove(saddle);
    pallet.name = 'Weld and paint fixture ' + id;
    pallet.position.set(0, 0, 0);
    root.add(coating.datum, pallet);
    scene.add(root);
    contactPatch(root, 5.35, 2.7);
    return { root, pallet, coating, slot: index - 2 };
  });

  function update(time) {
    const p = THREE.MathUtils.euclideanModulo(time, CYCLE_SECONDS) / CYCLE_SECONDS;
    const travel = transferFraction(p);
    const round = Math.floor(time / CYCLE_SECONDS);
    for (let i = 0; i < carriers.length; i++) {
      const carrier = carriers[i];
      carrier.slot = THREE.MathUtils.euclideanModulo(i + round, carriers.length) - 2;
      const x = (carrier.slot + travel) * PITCH;
      carrier.root.position.set(x, 0, PAINT_LINE_Z);
      carrier.coating.origin.x = x;
      if (carrier.slot === 0) paint.current = carrier;
      else carrier.coating.progress.setScalar(carrier.slot > 0 ? 1 : 0);
    }
    paint.update(time, paint.current.coating);
    paint.current.coating.progress.copy(paint.state.progress);
  }
  update(0);
  update.paint = paint;
  update.carriers = carriers;
  hall.paint = paint;
  hall.branchCarriers = carriers;
  return update;
}

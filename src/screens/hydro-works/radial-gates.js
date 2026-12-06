import * as T from 'three';
import {
  BAY_WIDTH,
  GATE_RADIUS as radius,
  GATE_PIVOT_Y as pivotY,
  GATE_PIVOT_Z as pivotZ,
  GATE_LIP_ANGLE as lipAngle,
  GATE_TOP_ANGLE as topAngle,
  gateRotation,
} from './site.js';
export { gateRotation } from './site.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function gateAttachment(opening) {
  const angle = 0.012 + gateRotation(opening);
  return [pivotY + radius * Math.sin(angle), pivotZ - radius * Math.cos(angle)];
}
export function radialGate(x, steel, skin) {
  const group = new T.Group();
  group.position.set(x, pivotY, pivotZ);
  group.userData.select = 'spillway';
  group.name = 'Radial gate trunnion';
  const panels = [],
    frames = [];
  function member(a, b, r) {
    const begin = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const geo = new T.CylinderGeometry(r, r, end.distanceTo(begin), 8);
    geo.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        end.clone().sub(begin).normalize(),
      ),
    );
    const mid = begin.lerp(end, 0.5);
    geo.translate(mid.x, mid.y, mid.z);
    frames.push(geo);
  }
  const point = (side, angle, r = radius) => [side, r * Math.sin(angle), -r * Math.cos(angle)];
  const skinGeo = new T.PlaneGeometry(BAY_WIDTH - 0.03, 1, 1, 24);
  const p = skinGeo.attributes.position,
    uv = skinGeo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = T.MathUtils.lerp(lipAngle, topAngle, uv.getY(i));
    p.setXYZ(i, ...point(p.getX(i), a));
  }
  skinGeo.computeVertexNormals();
  panels.push(skinGeo);
  for (let j = 0; j <= 6; j++) {
    const a = T.MathUtils.lerp(lipAngle, topAngle, j / 6);
    const rib = new T.BoxGeometry(13.18, 0.18, j === 0 ? 0.72 : 0.42);
    rib.rotateX(a);
    rib.translate(0, (radius - 0.23) * Math.sin(a), -(radius - 0.23) * Math.cos(a));
    frames.push(rib);
  }
  for (const side of [-5.5, 5.5]) {
    // Bottom, intermediate and crown arms transfer the pressure to a common trunnion.
    for (const a of [lipAngle + 0.04, -0.11, topAngle - 0.035])
      member([side, 0, 0], point(side, a, radius - 0.45), 0.23);
    const lower = point(side, lipAngle + 0.04, radius - 0.45),
      upper = point(side, topAngle - 0.035, radius - 0.45);
    const span = (points, t) => [side, points[1] * t, points[2] * t];
    member(span(lower, 0.4), span(upper, 0.75), 0.125);
    member(span(upper, 0.75), span(lower, 0.95), 0.125);
    const hub = new T.CylinderGeometry(0.65, 0.65, 1.0, 24);
    hub.rotateZ(Math.PI * 0.5);
    hub.translate(side, 0, 0);
    frames.push(hub);
  }
  for (const [geos, material] of [
    [panels, skin],
    [frames, steel],
  ]) {
    const mesh = new T.Mesh(mergeGeometries(geos), material);
    mesh.castShadow = mesh.receiveShadow = true;
    if (geos === panels) mesh.name = 'Radial gate skin';
    group.add(mesh);
    geos.forEach((g) => g.dispose());
  }
  return group;
}

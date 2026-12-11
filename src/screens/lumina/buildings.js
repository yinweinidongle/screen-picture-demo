import * as T from 'three';
import { Kit, outline, texture } from './kit.js';
import { towers, levelHeight as H } from './plan.js';

const pearl = 0xd5e7ec,
  silver = 0x899eae,
  charcoal = 0x273949,
  frost = 0xa0f5ff,
  lamp = 0xffdd9f;
export function buildings(scene, { solid, facade, stamp }, lights) {
  const kit = new Kit(),
    xyz = [],
    ns = [],
    uv = [],
    groups = [],
    indices = [];
  const anchors = [];
  function glass(x, z, w, d, r, low, height, id) {
    const points = outline(w, d, r, 10);
    let dist = 0;
    for (let j = 0; j <= points.length; j++) {
      const [a, b, nx, nz] = points[j % points.length],
        start = xyz.length / 3;
      if (j) {
        const prev = points[j - 1];
        dist += Math.hypot(prev[0] - a, prev[1] - b);
        indices.push(start - 2, start - 1, start, start, start - 1, start + 1);
      }
      xyz.push(x + a, low, z + b, x + a, low + height, z + b);
      ns.push(nx, 0, nz, nx, 0, nz);
      uv.push(dist / 1.53, 0, dist / 1.53, height / H);
      groups.push(id, id);
    }
  }
  const sign = texture(1024, 170, (ctx, w, h) => {
    ctx.fillStyle = '#dbffff';
    ctx.font = 'bold 148px Arial';
    ctx.letterSpacing = '16px';
    ctx.fillText('LUMINA', 188, 139);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#24eadb', '#94ffff', '#32adc8'][i];
      ctx.beginPath();
      let x = 5 + 49 * i,
        y = 56 - 20 * i;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 38, y - 14);
      ctx.lineTo(x + 38, 127);
      ctx.lineTo(x, 141);
      ctx.fill();
    }
  });
  const logo = new T.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false });
  function nameplate(x, y, z, width, angle = 0) {
    const obj = new T.Mesh(new T.PlaneGeometry(width, (width * 170) / 1024), logo);
    obj.position.set(x, y, z);
    obj.rotation.y = angle;
    scene.add(obj);
  }
  towers.forEach(({ x, z, w, d, r, n }, id) => {
    const h = H * n,
      front = z + d / 2;
    const tower = (y, ext, thickness, height, color, e = 0) =>
      kit.ring(x, y, z, w + ext * 2, d + ext * 2, r + ext, thickness, height, color, e, 10);
    const pad = (y, ext, height, color, f = 0) =>
      kit.round(x, y, z, w + ext * 2, height, d + ext * 2, r + ext, color, f, 10);
    pad(0.29, 1.9, 0.28, 0xb5c7cb, 3);
    pad(0.475, 1, 0.16, 0xc7d1da);
    glass(x, z, w, d, r, 0.55, h - 0.55, id);
    for (let i = 1; i < n; i++) {
      const rib = id === 2 || i % 4 === 0 || i < 2 || i === n - 1;
      if (rib) {
        tower(i * H, 0.42, 0.5, 0.32, pearl);
        tower(i * H - 0.23, 0.42, 0.13, 0.085, i % 8 === 0 || i === 1 ? lamp : 0x5ea0b4, 1);
      }
    }
    // Paired upright fins, set outside the glazing, cast a second silhouette at the corners.
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const X = x + a * (w / 2 - r),
          Z = z + b * (d / 2 - r);
        for (const t of [0, 0.34, 0.68, 1]) {
          const u = a * Math.sin((t * Math.PI) / 2),
            v = b * Math.cos((t * Math.PI) / 2);
          const rot = Math.atan2(u, v);
          kit.box(
            X + u * (r + 0.14),
            h / 2 + 0.48,
            Z + v * (r + 0.14),
            0.24,
            h - 0.2,
            0.45,
            pearl,
            rot,
          );
          if (t === 0 || t === 1)
            kit.box(
              X + u * (r + 0.39),
              h / 2 + 2,
              Z + v * (r + 0.39),
              0.124,
              h - 3,
              0.062,
              id === 1 ? lamp : 0x7fdaef,
              rot,
              1,
            );
        }
      }
    // A set-back mechanical level with recessed light troughs and perforated screens.
    pad(h, 0.48, 0.7, charcoal);
    tower(h + 0.38, 0.54, 0.62, 0.28, pearl);
    tower(h + 0.62, 0.45, 0.28, 0.18, frost, 1);
    const crown = id === 0 ? 4.35 : 2.5;
    tower(h + 0.48 + crown / 2, 0.02, 0.66, crown, 0x284253);
    tower(h + crown + 0.5, 0.42, 0.64, 0.32, pearl);
    tower(h + crown + 0.32, 0.45, 0.14, 0.16, id === 1 ? lamp : 0xb5f9ff, 1);
    for (let j = 0; j < 5; j++)
      tower(h + 0.94 + (j * (crown - 0.9)) / 5, 0.05, 0.11, 0.065, 0x557587);
    for (let i = -1; i <= 1; i += 2) {
      for (let j = -1; j <= 1; j += 2) {
        const X = x + (w / 2 - 5) * i,
          Z = z + (d / 2 - 3) * j;
        kit.cylinder(X, h + crown + 1.01, Z, 0.1, 0.85, charcoal);
        lights.push([X, h + crown + 1.45, Z, 2.6, 0xff5325]);
      }
    }
    kit.round(x, h + 0.46, z, w - 2, 0.35, d - 2, r - 1, 0x70899c, 3);
    kit.round(x, h + 2, z - 2, 16, 3.2, 10, 1, 0x667c8c);
    kit.round(x, h + 3.68, z - 2, 16.6, 0.22, 10.6, 1, 0xc0cdd4);
    for (let c = -1; c <= 1; c++) {
      kit.box(x + c * 4.7, h + 4.13, z - 2, 4.25, 0.93, 7, 0x96aebb);
      for (let q of [-1, 1]) {
        kit.cylinder(x + c * 4.7, h + 4.68, z - 2 + 1.72 * q, 1.45, 0.17, 0x243543);
        kit.circle(x + c * 4.7, h + 4.79, z - 2 + 1.72 * q, 1, 0.09, 0.04, silver, 0, 5);
      }
    }
    for (let j = 0; j < 5; j++) {
      kit.box(x, h + 1.2 + j * 0.47, z + 3.1, 15, 0.28, 0.23, 0x304455);
    }
    for (let j = 0; j < 3; j++) {
      kit.box(x, h + 0.92, front - 3.5 - j * 0.89, 20, 0.68, 0.72, 0x274968);
      for (let q = -4; q <= 4; q++)
        kit.box(x + q * 2.2, h + 1.28, front - 3.5 - j * 0.89, 0.068, 0.036, 0.72, silver);
    }
    if (id === 0) {
      kit.cylinder(x - 9, h + 6, z - 5, 0.15, 11, silver);
      kit.cylinder(x - 9, h + 13, z - 5, 0.055, 5.5, silver);
      lights.push([x - 9, h + 15.8, z - 5, 4, 0xff3821]);
      nameplate(x, h + 2.54, front + 0.11, 16.8);
      nameplate(x + w / 2 + 0.11, h + 2.54, z, 15, Math.PI / 2);
    }
    anchors.push([x, h + crown + 0.95, z + 1]);
    // Recessed canopies and a lit threshold.
    const awning = id === 2 ? 4 : 5;
    kit.round(x, 4.56, front + awning / 2, 17, 0.46, awning + 0.9, 0.68, charcoal);
    kit.round(x, 4.84, front + awning / 2, 17.2, 0.16, awning + 1, 0.76, pearl);
    kit.ring(x, 4.31, front + awning / 2, 16.8, awning + 0.75, 0.65, 0.21, 0.095, lamp, 1);
    for (let a = -3; a <= 3; a++) {
      kit.box(x + a * 2.33, 2.36, front + 0.11, 0.21, 3.9, 0.28, 0x786552);
      if (Math.abs(a) === 3)
        kit.cylinder(x + a * 2.33, 2.25, front + awning - 0.7, 0.21, 4.31, silver);
      kit.box(x + a * 2.32, 4.3, front + awning / 2, 0.092, 0.1, awning - 0.1, lamp, 0, 1);
    }
    stamp(x, front + 3, 14, 7, 0.74, 1);
    for (let a = -2; a <= 2; a += 2) lights.push([x + 3 * a, 4.15, front + awning, 5, 0xffb05a]);
  });
  glass(12, -14, 21.15, 6.8, 0.42, 20.5, H, 4);
  for (const y of [20.38, 24.77]) {
    kit.box(12, y, -14, 21.3, 0.41, 7.5, pearl);
    for (const s of [-1, 1]) kit.box(12, y, -14 + s * 3.78, 21.4, 0.13, 0.07, 0xc4fbff, 0, 1);
  }
  for (let i = 0; i < 10; i++)
    for (const side of [-10.45, -17.55]) {
      kit.beam(
        [1.5 + 2.1 * i, i % 2 ? 20.6 : 24.6, side],
        [3.6 + 2.1 * i, i % 2 ? 24.6 : 20.6, side],
        0.18,
        silver,
      );
    }
  stamp(12, -14, 12, 6);
  kit.mesh(scene, solid);
  const geometry = new T.BufferGeometry();
  for (const [k, v, n] of [
    ['position', xyz, 3],
    ['normal', ns, 3],
    ['uv', uv, 2],
    ['building', groups, 1],
  ])
    geometry.setAttribute(k, new T.Float32BufferAttribute(v, n));
  geometry.setIndex(indices);
  const walls = new T.Mesh(geometry, facade);
  scene.add(walls);
  return { anchors, walls, nameplate };
}

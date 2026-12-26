/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { clamp, seed, smooth } from '../../shared/voyage/math.js';

// World units are kilometres. Keep measurements in the original vertical datum.
export const rise = 1.18;
export const sunshine = new T.Vector3(0.94, 0.485, -0.342).normalize();

// Lift only the camera on a close pass. Lifting the target as well can
// send the aircraft or a selected sample below the frame on steep slopes.
export function clearRidges(dem, pose, lockTarget) {
  const [x, y, z, yaw, pitch, distance] = pose;
  const range = distance * Math.cos(pitch);
  const dx = Math.sin(yaw) * range,
    dz = Math.cos(yaw) * range;
  const start = Math.max(y, dem.elevation(x, z) * rise + 0.06);
  const steps = clamp(Math.ceil(range / dem.cell), 18, 160);
  const dy = distance * Math.sin(pitch);
  let lift = 0;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    const gap = dem.elevation(x + k * dx, z + k * dz) * rise + 0.055 - start - k * dy;
    lift = Math.max(lift, lockTarget ? gap / k : gap);
  }
  pose[1] = start;
  if (!lockTarget) pose[1] += lift;
  else if (lift > 0) {
    pose[4] = Math.atan2(dy + lift, range);
    pose[5] = Math.hypot(range, dy + lift);
  }
}

// Normals at the native DEM spacing survive even on a decimated surface.
// A single east-to-west horizon sweep computes the occluder height one
// column to the east, interpolated along the direction of the sun.
export function lightField({ grid, n, cell }) {
  const bytes = new Uint8Array(n * n * 4);
  const horizon = new Float32Array(n * n);
  const drop = (cell * sunshine.y) / (rise * sunshine.x);
  const shift = -sunshine.z / sunshine.x;
  for (let x = n - 1; x >= 0; x--) {
    for (let z = 0; z < n; z++) {
      const i = z * n + x,
        l = i * 4,
        h = grid[i],
        left = x ? i - 1 : i,
        right = x === n - 1 ? i : i + 1;
      const dx = ((grid[left] - grid[right]) * rise) / (2 * cell);
      const dz = ((grid[z ? i - n : i] - grid[z < n - 1 ? i + n : i]) * rise) / (2 * cell);
      const inv = 1 / Math.hypot(dx, dz, 1);
      bytes[l] = Math.round(127.5 * (dx * inv + 1));
      bytes[l + 1] = Math.round(127.5 * (dz * inv + 1));
      // Multiscale concavity takes some skylight out of gullies.
      let valley = 0;
      if (x > 18 && x < n - 19 && z > 18 && z < n - 19) {
        for (let s = 2; s <= 18; s *= 3) {
          const offsets = grid[i - s] + grid[i + s] + grid[i - s * n] + grid[i + s * n] - 4 * h;
          valley += clamp(offsets / (s * cell), -0.23, 1.5);
        }
      }
      bytes[l + 2] = Math.round(255 * clamp(0.926 - 0.176 * valley, 0.265, 1));
      const blocker =
        x === n - 1 || !z
          ? h - 0.055
          : horizon[i + 1] * (1 - shift) + horizon[i + 1 - n] * shift - drop;
      horizon[i] = Math.max(blocker, h);
      bytes[l + 3] = Math.round(255 * smooth(-0.027, 0.007, h - blocker));
    }
  }
  return bytes;
}
function createTexture(data, n, tile = false) {
  const tex = new T.DataTexture(data, n, n, T.RGBAFormat);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  if (tile) tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
export function terrain(ctx, dem, options, fragmentShader) {
  const data = createTexture(lightField(dem), dem.n);
  const rand = seed(8234);
  const rock = createTexture(
    Uint8Array.from({ length: 256 * 256 * 4 }, () => Math.floor(rand() * 256)),
    256,
    true,
  );
  const n = ctx.cheap || ctx.embedded ? 256 : 384;
  const g = new T.PlaneGeometry(dem.span, dem.span, n, n);
  g.rotateX(-Math.PI / 2);
  const attr = g.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i);
    attr.setY(i, dem.elevation(x, z) * rise);
  }
  g.computeBoundingBox();
  const uniforms = {
    ...options,
    stone: { value: rock },
    relief: { value: data },
    sun: { value: sunshine },
    rise: { value: rise },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader,
  });
  const surface = new T.Mesh(g, material);
  ctx.scene.add(surface);
  // Horizontal ground-intersection by stepping through the actual height field.
  // Finish at sub-cell precision and return the first crossing in front of the eye.
  const point = new T.Vector3();
  const limits = g.boundingBox;
  return (ray) => {
    const r = ray.ray;
    if (!r.intersectBox(limits, point)) return null;
    let lo = limits.containsPoint(r.origin) ? 0 : r.origin.distanceTo(point);
    for (let j = 0; j < 1500; j++) {
      const hi = lo + dem.cell * 0.75;
      r.at(hi, point);
      if (
        Math.max(Math.abs(point.x), Math.abs(point.z)) > dem.span * 0.5 ||
        point.y < limits.min.y - 0.05
      )
        return null;
      if (point.y <= dem.elevation(point.x, point.z) * rise) {
        let end = hi;
        for (let i = 0; i < 9; i++) {
          const mid = 0.5 * (end + lo);
          r.at(mid, point);
          if (point.y > dem.elevation(point.x, point.z) * rise) lo = mid;
          else end = mid;
        }
        r.at(end, point);
        return dem.inspect(point.x, point.z);
      }
      lo = hi;
    }
    return null;
  };
}

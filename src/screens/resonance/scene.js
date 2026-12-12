/* SPDX-License-Identifier: MIT */
import { T, mount, pose, mesh, lit, V } from '../../shared/prism/objects.js';
import { hall } from './hall.js';
import { rowCount, colCount, seatAt, source } from './acoustics.js';
export function create(ctx) {
  hall(ctx);
  const { scene } = ctx;
  Object.assign(ctx.settings, {
    threshold: 0.97,
    bloom: 0.272,
    exposure: 1.08,
    ao: 0.84,
    vignette: 1.13,
  });
  const paths = mount(scene);
  const U = { phase: { value: 0 }, alpha: { value: 1 } };
  const rays = Array.from({ length: 6 }, (_, i) => {
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { ...U, direct: { value: +!i } },
      vertexShader: `varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float phase,alpha,direct;varying float v;
     void main(){float k=fract(v*3.-phase);vec3 c=mix(vec3(.1,.58,.95),vec3(1.6,.78,.105),direct);
       gl_FragColor=vec4(c,(.51+direct*.35+3.2*pow(k,12.))*mix(alpha,1.,direct));}`,
    });
    return mesh(paths, new T.BufferGeometry(), material, 0, 0, 0, false);
  });
  const spot = mesh(paths, new T.SphereGeometry(0.19, 20, 12), lit(0x67fcff, 2.42));
  const spiral = mesh(paths, new T.TorusGeometry(0.39, 0.024, 6, 44), lit(0x56eef1, 2.14));
  spiral.rotation.x = 1.57;
  const marker = mesh(scene, new T.RingGeometry(0.32, 0.396, 40), lit(0xf8bc61, 2.3));
  let last = -1;
  const seats = [];
  for (let i = 0; i < rowCount; i++)
    for (let j = 0; j < colCount; j++) {
      const x = V(seatAt(i, j));
      x.y -= 0.26;
      seats.push([x, i * colCount + j]);
    }
  return {
    camera(s, m) {
      const a = Math.sin(s.t * 0.12);
      return [
        pose([a * 0.8, 6.41, 11.84], [0, 5.12, -9.8], 62),
        pose(m.ear, [0, 2.26, -10], 58),
        pose([-1.63, 4.35, -4.43], [0, 2.81, -9.58], 42),
        pose([-7.67, 10.12, 9.42], [1, 3.42, -4.71], 59),
        pose([-3.6, 4.41, -9.47], [1, 4.36, 4.3], 68),
      ][s.view];
    },
    limits: () => [-0.77, 1.28],
    fit: () => 1,
    dissolve: () => true,
    pick(r, s) {
      if (s.view === 2) return;
      let hit = 1e3,
        chosen = -1;
      for (const [pt, n] of seats) {
        const d = pt.distanceTo(r.ray.origin);
        if (d > 0.64 && d < hit && r.ray.distanceToPoint(pt) < 0.48) {
          chosen = n;
          hit = d;
        }
      }
      if (chosen >= 0) return 'seat:' + chosen;
    },
    frame(s, m) {
      paths.visible = s.view === 3;
      marker.visible = s.view === 0 || s.view === 4;
      marker.position.set(...m.ear);
      marker.position.y += 0.37;
      marker.quaternion.copy(ctx.cam.quaternion);
      U.phase.value = s.t * 0.93;
      U.alpha.value = (1 - m.absorption) * s.wet * 0.0128;
      if (!paths.visible) return;
      const k = s.row * colCount + s.column;
      if (k === last) return;
      last = k;
      spot.position.set(...m.ear);
      spiral.position.copy(spot.position);
      for (const [i, r] of rays.entries()) {
        const nodes = [V(source), ...(i ? [V(m.rays[i - 1].point)] : []), V(m.ear)];
        const curve = new T.CurvePath();
        for (let j = 1; j < nodes.length; j++) curve.add(new T.LineCurve3(nodes[j - 1], nodes[j]));
        r.geometry.dispose();
        r.geometry = new T.TubeGeometry(curve, 96, i === 0 ? 0.037 : 0.026, 6, false);
      }
    },
  };
}

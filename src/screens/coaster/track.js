/* SPDX-License-Identifier: MIT */
import { CatmullRomCurve3, Vector3, Matrix4, Quaternion } from 'three';
import { tau, smooth, mix, mod, clamp } from '../../shared/voyage/math.js';

const up = new Vector3(0, 1, 0),
  right = new Vector3(0, 0, 1),
  g = 9.80665;
const dots = 2048;
export function railway() {
  const pts = [
    [-106, 48, 7],
    [-93, 44, 7],
    [-79, 29, 7],
    [-65, 14, 7],
    [-49, 6.9, 7],
    [-33, 5.3, 7],
    [-22, 5.3, 7],
    [-15, 5.3, 7],
  ];
  const start = pts.length;
  for (let i = 0; i <= 56; i++) {
    const u = i / 56,
      t = u * tau,
      c = Math.cos(t);
    // Integrate a positive, angle-dependent radius of curvature. The
    // larger entry radius eases the load at speed and tightens near the crown.
    const r = 17.36,
      k = 0.39;
    const x = r * (Math.sin(t) + k * (0.5 * (t - Math.PI) + 0.25 * Math.sin(2 * t)));
    const y = 5.3 + r * (1 - c + 0.5 * k * (1 - c * c));
    pts.push([x, y, 7 - 14 * smooth(0.03, 0.97, u)]);
  }
  const end = pts.length - 1;
  pts.push(
    [15, 5.3, -7],
    [24, 6.5, -7],
    [39, 13, -7],
    [54, 19, -7],
    [69, 20, -7],
    [85, 15, -9],
    [96, 10, -17],
    [102, 7, -31],
    [102, 6, -46],
    [94, 8, -61],
    [77, 16, -70],
    [58, 22, -70],
    [40, 18, -65],
    [20, 8, -59],
    [0, 6, -61],
    [-19, 14, -68],
    [-39, 18, -77],
    [-58, 13, -79],
    [-78, 6.8, -77],
    [-93, 5.5, -75],
    [-114, 5.5, -75],
    [-139, 5.5, -75],
    [-162, 5.5, -73],
    [-181, 5.5, -63],
    [-192, 5.66, -45],
    [-194, 5.95, -27],
    [-188, 7.2, -10],
    [-176, 10, 2],
    [-163, 16, 6.67],
    [-149, 26, 7],
    [-133, 37.8, 7],
    [-118, 45.7, 7],
  );
  const path = new CatmullRomCurve3(
    pts.map((p) => new Vector3(...p)),
    true,
    'centripetal',
  );
  path.arcLengthDivisions = 8192;
  const length = path.getLength(),
    ds = length / dots,
    at = (u) => path.getPointAt(mod(u));
  const ends = path.getLengths(pts.length * 72);
  const station = (i) => ends[i * 72] / ends.at(-1);
  const enter = station(start),
    leave = station(end);
  const brake = station(end + 17),
    lift = station(end + 26);
  const floor = station(end + 20),
    crown = station(start + 28);
  const zones = [
    [enter - 0.043, '首坡俯冲'],
    [leave, '垂直回环'],
    [station(end + 5), '驼峰爬升'],
    [station(end + 10), '倾侧弯道'],
    [brake, '连续起伏'],
    [floor, '制动区'],
    [lift, '回站弯道'],
    [1, '链条提升'],
  ];
  const turn = new Matrix4(),
    times = [0];
  const frames = Array.from({ length: dots }, (_, i) => {
    const u = i / dots,
      p = at(u);
    // Mechanical head with an illustrative rolling loss, followed by a
    // controlled brake and tow. Values describe a demonstration car.
    const vFree = Math.sqrt(Math.max(16, 121 + 2 * g * (48 - p.y) - u * 174));
    let v = mix(vFree, 6, smooth(brake, floor, u));
    if (u > floor) v = 6 + 5 * smooth(0.935, 1, u);
    if (i) times.push(times.at(-1) + ds / v);
    const tangent = at(u + 0.001)
      .sub(at(u - 0.001))
      .normalize();
    const lateral = (u > enter && u < leave ? right.clone() : tangent.clone().cross(up))
      .projectOnPlane(tangent)
      .normalize();
    const normal = lateral.clone().cross(tangent);
    const k = 4 / length;
    const curve = at(u + k)
      .add(at(u - k))
      .addScaledVector(p, -2)
      .multiplyScalar(1 / 16);
    const bank =
      u < leave || u > lift ? 0 : clamp(Math.atan2(curve.dot(lateral) * v * v, g), -1.17, 1.17);
    return { p, tangent, lateral, normal, curve, v, bank };
  });
  times.push(times.at(-1) + ds / frames[0].v);
  const duration = times.at(-1);
  for (let i = 0; i < dots; i++) {
    const f = frames[i];
    let a = 0;
    for (let j = -36; j <= 36; j++)
      a += (frames[mod(i + j, dots)].bank * (37 - Math.abs(j))) / (37 * 37);
    f.normal.applyAxisAngle(f.tangent, a);
    f.lateral.crossVectors(f.tangent, f.normal);
    f.quat = new Quaternion().setFromRotationMatrix(turn.makeBasis(f.tangent, f.normal, f.lateral));
    f.gForce = f.normal.y + (f.curve.dot(f.normal) * f.v * f.v) / g;
  }
  function position(u) {
    const x = mod(u) * dots,
      i = Math.floor(x),
      w = x - i,
      a = frames[i],
      b = frames[(i + 1) % dots];
    const quat = a.quat.clone().slerp(b.quat, w);
    const p = a.p.clone().lerp(b.p, w);
    const forward = new Vector3(1, 0, 0).applyQuaternion(quat),
      normal = up.clone().applyQuaternion(quat),
      lateral = right.clone().applyQuaternion(quat);
    const offset = (x = 0, y = 0, z = 0) =>
      p.clone().addScaledVector(forward, x).addScaledVector(normal, y).addScaledVector(lateral, z);
    return {
      p,
      forward,
      normal,
      lateral,
      quat,
      offset,
      v: mix(a.v, b.v, w),
      gForce: mix(a.gForce, b.gForce, w),
    };
  }
  function timeAt(u) {
    const v = mod(u) * dots,
      k = Math.floor(v);
    return mix(times[k], times[k + 1], v - k);
  }
  function advance(time) {
    const v = mod(time, duration);
    let lo = 0,
      hi = dots;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (times[mid] <= v) lo = mid;
      else hi = mid;
    }
    return (lo + (v - times[lo]) / (times[hi] - times[lo])) / dots;
  }
  return {
    position,
    timeAt,
    advance,
    length,
    duration,
    frames,
    zones,
    enter,
    leave,
    crown,
    brake,
    lift,
  };
}

export const track = railway();
export function ride(s) {
  const progress = track.advance(s.seconds),
    pose = track.position(progress);
  const location = track.zones.find(([end]) => end >= progress)?.[1];
  return {
    progress,
    pose,
    location,
    distance: progress * track.length,
    velocity: pose.v * 3.6,
    gForce: pose.gForce,
    altitude: pose.p.y,
  };
}

// A compressed cinematic replay, with position and velocity in the same reference frame.
// Columns: simulated seconds, height (m), climb (m/s), downrange (m), ground speed (m/s).
// Illustrative control points, independent of any particular mission's telemetry.
const flight = [
  [0, 0, 0, 0, 0],
  [8, 146, 38, 0, 0],
  [30, 2300, 167, 280, 32],
  [70, 13300, 395, 4980, 237],
  [115, 36100, 620, 26200, 765],
  [155, 66300, 865, 75500, 1760],
  [180, 85000, 630, 119300, 1740],
  [240, 107000, 95, 222900, 1710],
  [254, 107680, 0, 246800, 1700],
  [300, 98400, -417, 324400, 1670],
  [366, 51200, -1010, 432900, 1590],
  [386, 35100, -646, 458100, 970],
  [415, 19200, -475, 478500, 487],
  [460, 3660, -218, 490400, 90],
  [480, 820, -97, 491380, 18],
  [490, 138, -38, 491468, 3],
  [495, 18, -10, 491475, 0.24],
  [499, 0, 0, 491475.4, 0],
];

// Screen seconds → mission clock. The two long coasts run faster than contact events.
const edit = [
  [0, -2.4, 0.8],
  [3, 0, 0.8],
  [10, 5.5, 0.95],
  [14, 12, 3],
  [23, 70, 7.8],
  [32, 135, 7],
  [37, 155, 1.3],
  [42, 162, 2],
  [48, 188, 7],
  [55, 254, 11],
  [66, 366, 3.4],
  [73, 386, 3],
  [81, 442, 6.5],
  [87, 480, 3.5],
  [93, 491, 1.25],
  [102, 499, 0.9],
  [108, 504, 0.8],
];
export const duration = edit.at(-1)[0];
export const stagingPitch = Math.atan2(1760, 865);
export const chapters = [
  [0, '点火升空', 'Liftoff'],
  [23, '最大动压', 'Max Q'],
  [37, '级间分离', 'Stage separation', 39.15],
  [48, '一级调姿', 'Reorientation'],
  [66, '再入点火', 'Entry burn'],
  [87, '着陆点火', 'Landing burn'],
  [102, '海上回收', 'Touchdown'],
];
export const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
export function smooth(lo, hi, x) {
  const u = clamp((x - lo) / (hi - lo));
  return u * u * (3 - 2 * u);
}
export const pulse = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));

// Cubic Hermite basis and its time derivative keep the HUD coherent under scrubbing.
function interpolate(rows, time, column) {
  let i = 1;
  while (i < rows.length - 1 && time > rows[i][0]) i++;
  const a = rows[i - 1],
    b = rows[i],
    span = b[0] - a[0],
    u = clamp((time - a[0]) / span);
  // Land exactly on clock boundaries, especially the countdown crossing zero.
  if (u === 0) return [a[column], a[column + 1]];
  if (u === 1) return [b[column], b[column + 1]];
  const change = b[column] - a[column],
    m = a[column + 1] * span,
    n = b[column + 1] * span;
  const p = 3 * change - 2 * m - n,
    q = m + n - 2 * change;
  return [a[column] + u * (m + u * (p + u * q)), (m + 2 * p * u + 3 * q * u * u) / span];
}
export function flightAt(elapsed) {
  const t = clamp(elapsed, 0, duration);
  const [met] = interpolate(edit, t, 1);
  const [height, climb] = interpolate(flight, met, 1);
  const [range, across] = interpolate(flight, met, 3);
  const phase = chapters.findLastIndex(([start]) => t >= start);
  const launch = pulse(0.65, 2.55, 36, 36.8, t) * (1 - 0.23 * pulse(19, 22.8, 24, 27, t));
  const entry = pulse(65.55, 66.26, 72.2, 73, t);
  const landing = pulse(86.55, 87.4, 101.7, 102, t) * (1 - 0.52 * smooth(91, 101, t));
  const engines = launch > 0 ? 9 : entry > 0 ? 3 : landing > 0 ? 1 : 0;
  const speed = Math.hypot(climb, across);
  const tilt = met < 155 ? Math.atan2(across, Math.max(0, climb)) : stagingPitch;
  const flip = smooth(40, 53, t);
  const retro = -Math.atan2(across, Math.max(-climb, 600));
  const pitch = (1 - flip) * tilt + flip * retro;
  const fuel =
    100 - 88.6 * clamp(met / 155) - 5.6 * clamp((met - 366) / 20) - 4.3 * clamp((met - 480) / 19);
  const fins = smooth(47, 51, t),
    legs = smooth(93.6, 99.8, t);
  return {
    t,
    met,
    height: Math.max(0, height),
    climb,
    range,
    speed,
    phase,
    launch,
    entry,
    landing,
    engines,
    pitch,
    fuel,
    fins,
    legs,
    throttle: launch + entry + landing,
    heat: pulse(64, 70.5, 73.8, 80, t),
    separation: Math.max(0, t - 37),
    upperBurn: smooth(39.3, 39.8, t),
    contact: t >= 102,
  };
}
export function missionClock(met) {
  const s = met < 0 ? Math.ceil(-met) : Math.floor(met + 0.00001);
  return (
    (met < 0 ? 'T−' : 'T+') +
    [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
      .map((v) => String(v).padStart(2, '0'))
      .join(':')
  );
}

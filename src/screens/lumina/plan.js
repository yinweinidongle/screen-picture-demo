// Coordinates are in metres. All readings describe a fictional campus.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const towers = [
  { id: 'A', name: '总部大厦', x: -17, z: -18, w: 37, d: 31, r: 5, n: 20, pop: 1864 },
  { id: 'B', name: '研发中心', x: 40, z: -15, w: 35, d: 30, r: 4, n: 14, pop: 1257 },
  { id: 'C', name: '会议中心', x: -46, z: 17, w: 39, d: 26, r: 5, n: 8, pop: 605 },
];
export const levelHeight = 4.1;
export const modes = ['园区总览', '楼层透视', '安防监控', '生态绿化', '交通管理'];
export const cameras = [
  { name: '南门入口', eye: [22, 10, 54], at: [0, 3, 43], fov: 55 },
  { name: '中央水庭', eye: [-19, 9, 10], at: [3, 2, 23], fov: 62 },
  { name: '东区停车场', eye: [69, 12, 4], at: [45, 0, 27], fov: 62 },
  { name: '空中连廊', eye: [9, 32, 14], at: [10, 23, -14], fov: 57 },
];
export const gardens = [
  { name: '水庭花园', point: [-16, 1, 29], temp: 23.4, water: 53, air: 18 },
  { name: '东南绿地', point: [28, 1, 39], temp: 23.9, water: 48, air: 21 },
  { name: '西侧林荫道', point: [-72, 1, -28], temp: 22.7, water: 61, air: 16 },
];
export const roads = [
  { name: '南门主路', point: [1, 0, 52] },
  { name: '地面停车场', point: [47, 0, 24] },
  { name: '东侧环路', point: [84, 0, -12] },
];
export const carParks = [
  { name: '地面停车场', max: 48, used: 34 },
  { name: '地下 B1 层', max: 196, used: 151 },
  { name: '地下 B2 层', max: 176, used: 103 },
];
// Difference of rounded cumulative shares preserves every person, even on
// smaller floors where independently rounding four room counts would drift.
function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  let subtotal = 0,
    assigned = 0;
  return weights.map((w) => {
    subtotal += w;
    const next = Math.round((total * subtotal) / sum);
    const value = next - assigned;
    assigned = next;
    return value;
  });
}
export function floorPlan(tower, level) {
  const n = level === 1 ? 0 : (level + tower.n) % 3;
  const layouts = [
    ['接待大厅', '访客中心', '服务台', '等候区'],
    ['开放办公区', '多功能厅', '休闲区', '洽谈室'],
    ['联合工位', '项目会议室', '茶水区', '研发工位'],
    ['协作办公区', '培训室', '会客厅', '独立办公室'],
  ];
  const k = level === 1 ? 0 : n + 1;
  const total = Math.round(tower.w * tower.d - 112);
  const weights = Array.from(
    { length: tower.n },
    (_, i) => 0.69 + (((i + 1) * 7 + tower.n) % 9) * 0.075,
  );
  const people = allocate(allocate(tower.pop, weights)[level - 1], [54, 15, 8, 23]);
  const rooms = layouts[k].map((name, i) => ({
    name,
    id: tower.id + String(level).padStart(2, '0') + '0' + (i + 1),
    area: Math.round(total * [0.34, 0.22, 0.16, 0.14][i]),
    people: people[i],
    temp: (22.3 + ((level * 7 + i * 13 + tower.n) % 27) / 10).toFixed(1),
  }));
  return { total, rooms, k };
}
// Distance-parameterised rounded circuit. Contiguous tangents keep wheels
// aligned even at the four joins. A fixed phase separates vehicles in a lane.
export function circuit(x, z, r, lane = 0) {
  const rx = x - r,
    rz = z - r,
    rad = r + lane;
  const segments = [
    2 * rx,
    (rad * Math.PI) / 2,
    2 * rz,
    (rad * Math.PI) / 2,
    2 * rx,
    (rad * Math.PI) / 2,
    2 * rz,
    (rad * Math.PI) / 2,
  ];
  const length = segments.reduce((a, b) => a + b, 0);
  const corners = [
    [rx, rz],
    [rx, -rz],
    [-rx, -rz],
    [-rx, rz],
  ];
  function at(s) {
    let d = ((s % length) + length) % length,
      i = 0;
    while (i < 7 && d > segments[i]) d -= segments[i++];
    if (i === 0) return [-rx + d, z + lane, 0];
    if (i === 2) return [x + lane, rz - d, Math.PI / 2];
    if (i === 4) return [rx - d, -z - lane, Math.PI];
    if (i === 6) return [-x - lane, -rz + d, Math.PI * 1.5];
    const j = (i - 1) / 2,
      [a, b] = corners[j],
      yaw = (j * Math.PI) / 2 + d / rad;
    return [a + rad * Math.sin(yaw), b + rad * Math.cos(yaw), yaw];
  }
  return { at, length };
}

import * as T from 'three';
import { towers, floorPlan, random, TAU } from './plan.js';
import { Kit, texture } from './kit.js';

function draftingPlane(scene) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st;
    void main(){st=position.xy;gl_Position=vec4(position.xy,.99999,1.);}`,
      fragmentShader: `varying vec2 st;
    void main(){
     vec3 c=mix(vec3(.014,.046,.098),vec3(.058,.204,.286),1.-smoothstep(.01,1.44,length(st)));
     gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  scene.add(mesh);
  const grid = new T.Mesh(
    new T.PlaneGeometry(164, 164),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){
    p=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `varying vec2 p;
   void main(){
    vec2 d=abs(fract(p/2.+.5)-.5)/(fwidth(p/2.));
    float a=1.-smoothstep(.05,.89,min(d.x,d.y));
    float glow=1.-smoothstep(15.,30.,length(p));
    gl_FragColor=vec4(.04,.66,.93,(a*.17+.14*glow)*(1.-smoothstep(14.,62.,length(p))));
   }`,
    }),
  );
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = -2.8;
  scene.add(grid);
}
const blue = 0x247c98,
  floor = 0xc5d4d7,
  white = 0xfbf6e9,
  oak = 0xd4975d,
  steel = 0x596e7b,
  ink = 0x1b3143,
  cyan = 0x79f9ff;
export function interior({ solid }, u, state) {
  const scene = new T.Scene(),
    building = towers[state.tower];
  const { w, d } = building,
    X = w / 2,
    Z = d / 2;
  const plan = floorPlan(building, state.level);
  const occlusion = texture(768, 768, (ctx, w, h) => {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, w, h);
  });
  occlusion.flipY = false;
  u.ambient.value = occlusion;
  const ctx = occlusion.image.getContext('2d');
  ctx.translate(384, 384);
  ctx.scale(768 / 44, 768 / 44);
  function stain(x, z, w, d) {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, d);
    const grad = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    grad.addColorStop(0, '#000f');
    grad.addColorStop(0.59, '#000a');
    grad.addColorStop(1, '#0000');
    ctx.fillStyle = grad;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const k = new Kit(),
    windows = new Kit(),
    rng = random(3610 + state.level);
  draftingPlane(scene);
  // Raised slab and the building's glazed perimeter.
  k.round(0, -0.74, 0, w + 0.54, 0.67, d + 0.53, 1.43, 0x183954);
  k.ring(0, -0.55, 0, w + 0.71, d + 0.71, 1.51, 0.19, 0.113, 0x39ddff, 1);
  k.round(0, -0.2, 0, w + 0.39, 0.39, d + 0.4, 1.39, floor, 9);
  k.ring(0, 0.18, 0, w, d, 1.3, 0.26, 0.38, steel);
  windows.ring(0, 1.04, 0, w - 0.19, d - 0.19, 1.18, 0.06, 1.59, blue);
  k.ring(0, 1.81, 0, w, d, 1.3, 0.17, 0.102, white);
  k.ring(0, 0.52, 0, w, d, 1.3, 0.17, 0.071, cyan, 1);
  k.ring(0, -1.9, 0, w + 0.74, d + 0.74, 1.48, 0.066, 0.052, 0x2b91ba, 1);
  for (const s of [-1, 1]) {
    for (let i = -X + 1.5; i < X - 1; i += 1.83)
      k.box(i, 1, s * (Z - 0.13), 0.11, 1.75, 0.18, steel);
    for (let j = -Z + 1.5; j < Z - 1; j += 1.83)
      k.box(s * (X - 0.13), 1, j, 0.18, 1.75, 0.11, steel);
  }
  const split = w * 0.071;
  const bounds = [
    [-X + 0.44, split - 1.15, -Z + 0.46, -1.4],
    [split + 1.15, X - 0.44, -Z + 0.46, -1.4],
    [-X + 0.44, split - 1.15, 1.4, Z - 0.46],
    [split + 1.15, X - 0.44, 1.4, Z - 0.46],
  ];
  const points = [],
    outlines = [],
    lighting = [];
  function partition(x, z, len, h, rot, panel) {
    const box = (y, width, height, depth, c, layer = k, finish = 0) =>
      layer.box(x, y, z, width, height, depth, c, rot, finish);
    box(0.17, len, 0.29, 0.17, steel);
    box(h, len, 0.115, 0.16, white);
    box(h - 0.09, len, 0.05, 0.17, 0xffecbd, k, 1);
    if (panel) {
      box(h * 0.5, len, h, 0.16, panel);
      for (let i = -len * 0.48; i < len * 0.49; i += 0.42)
        k.box(x + i * Math.cos(rot), h * 0.5, z - i * Math.sin(rot), 0.12, h, 0.23, oak, rot);
    } else {
      box(h * 0.55, len, h * 0.86, 0.052, blue, windows);
      const n = Math.ceil(len / 2);
      for (let i = 0; i <= n; i++) {
        const p = (i / n - 0.5) * len;
        k.box(x + p * Math.cos(rot), h * 0.5, z - p * Math.sin(rot), 0.09, h, 0.14, ink, rot);
      }
    }
  }
  function plant(x, z, h) {
    stain(x, z, 1.01, 0.81);
    k.cylinder(x, 0.292, z, 0.35, 0.58, white);
    k.cylinder(x, 0.59, z, 0.32, 0.06, ink);
    for (let j = 0; j < 10; j++) {
      const a = (TAU * j) / 10;
      k.beam(
        [x, 0.55, z],
        [x + Math.cos(a) * 0.45, 0.64 + h * (0.38 + rng() * 0.76), z + 0.44 * Math.sin(a)],
        0.179,
        j % 2 ? 0x45ad73 : 0x1d744e,
      );
    }
  }
  function chair(x, z, dir, c = ink) {
    stain(x, z, 0.76, 0.73);
    k.cylinder(x, 0.087, z, 0.31, 0.085, steel);
    k.cylinder(x, 0.307, z, 0.06, 0.45, ink);
    k.round(x, 0.53, z, 0.69, 0.15, 0.66, 0.13, c, 0, 2);
    k.box(x, 0.918, z + dir * 0.302, 0.67, 0.74, 0.147, c);
  }
  function screen(x, z, s) {
    k.box(x, 1.233, z, 0.88, 0.597, 0.068, ink);
    k.box(x, 1.25, z + 0.04 * s, 0.813, 0.486, 0.03, rng() < 0.68 ? 0x51bbed : 0x264860, 0, 1);
    k.box(x, 1.02, z, 0.084, 0.42, 0.09, steel);
    k.box(x, 0.9, z + 0.43 * s, 0.61, 0.053, 0.21, steel);
  }
  function table(x, z, w, d, finish = white) {
    stain(x, z, w * 0.82, d * 0.89);
    k.round(x, 0.806, z, w, 0.132, d, 0.19, finish, finish === oak ? 5 : 0, 2);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        k.box(x + a * (w * 0.5 - 0.23), 0.43, z + b * (d * 0.5 - 0.17), 0.094, 0.77, 0.104, steel);
  }
  function office(x, z, w, d) {
    const n = Math.max(1, Math.floor((w - 1.28) / 6.59)),
      rows = Math.max(2, Math.floor((d - 0.8) / 4.05));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        const a = x + ((i - (n - 1) / 2) * (w - 1.2)) / n,
          b = z + ((j - (rows - 1) / 2) * (d - 1.4)) / rows;
        table(a, b, 5.72, 1.84);
        k.box(a, 1.18, b, 5.65, 0.74, 0.055, blue);
        for (let m = -1; m <= 1; m++)
          for (const s of [-1, 1]) {
            const c = a + m * 1.82;
            chair(c, b + s * 1.3, s);
            screen(c, b + s * 0.198, s);
          }
      }
  }
  function lounge(x, z, w, d) {
    for (const side of [-1, 1]) {
      const q = x + w * 0.213 * side;
      k.round(q, 0.093, z, w * 0.38, 0.061, d * 0.63, 0.38, 0x58869b, 0, 3);
      k.cylinder(q, 0.35, z, 1.07, 0.51, oak, 5);
      k.cylinder(q, 0.654, z, 1.12, 0.128, white, 9);
      for (const j of [-1, 1]) {
        const b = z + j * d * 0.222;
        stain(q, b, w * 0.23, 1.54);
        k.round(q, 0.421, b, w * 0.314, 0.722, 1.26, 0.24, 0x265670);
        k.round(q, 0.815, b + j * 0.5, w * 0.304, 0.683, 0.33, 0.138, blue);
        for (const a of [-1, 0, 1])
          k.round(q + a * w * 0.099, 0.79, b - j * 0.14, w * 0.095, 0.21, 0.89, 0.09, 0xc9dfe1);
      }
    }
    plant(x, z, 1.53);
  }
  function meeting(x, z, w, d) {
    table(x, z, w * 0.62, 2.57, oak);
    for (let i = -2; i <= 2; i++)
      for (const s of [-1, 1]) {
        chair(x + i * w * 0.112, z + s * 1.86, s, 0x374c60);
        k.box(x + i * w * 0.112, 0.894, z + s * 0.82, 0.51, 0.041, 0.376, 0xfffbeb);
      }
    k.box(x, 1.61, z - d * 0.42, 6.2, 3.07, 0.15, ink);
    k.box(x, 1.69, z - d * 0.42 + 0.089, 5.81, 2.47, 0.059, 0x2487b4, 0, 1);
    for (let j = 0; j < 8; j++)
      k.box(
        x - 2.22 + j * 0.619,
        1.32,
        z - d * 0.42 + 0.125,
        0.29,
        0.27 + rng() * 1.22,
        0.04,
        cyan,
        0,
        1,
      );
  }
  function reception(x, z, w) {
    k.round(x, 0.627, z, w * 0.65, 1.18, 1.78, 0.58, oak, 5);
    k.round(x, 1.26, z, w * 0.65 + 0.2, 0.14, 1.96, 0.59, white, 9);
    k.box(x, 0.63, z + 0.911, w * 0.52, 0.078, 0.078, 0xffdfa3, 0, 1);
    for (const i of [-1, 0, 1]) {
      chair(x + i * 2.32, z - 1.57, -1);
      k.box(x + i * 2.32, 1.65, z, 0.92, 0.61, 0.13, ink);
    }
    partition(x, z - 3.1, w * 0.68, 3.2, 0, 0x815335);
  }
  bounds.forEach(([a, b, c, f], i) => {
    const x = (a + b) / 2,
      z = (c + f) / 2,
      rw = b - a,
      rd = f - c;
    const type =
      i === 0
        ? plan.k === 0
          ? reception
          : office
        : i === 1
          ? meeting
          : i === 2
            ? plan.k === 0
              ? reception
              : lounge
            : [lounge, meeting, office, office][plan.k];
    const wood = type === lounge || type === reception;
    k.round(
      x,
      0.016,
      z,
      rw,
      0.06,
      rd,
      0.21,
      wood ? 0xc19e7c : i === 1 ? 0x879bae : 0x7491a7,
      wood ? 5 : 3,
    );
    const north = i < 2,
      left = i % 2 === 0;
    partition(left ? b : a, z, rd, 2.48, Math.PI / 2, i === 1 ? 0x725745 : null);
    partition(x + (left ? -1.21 : 1.21), north ? f : c, rw - 2.42, 1.67, 0);
    for (const j of [-1, 1]) {
      plant(x + j * (rw / 2 - 0.85), north ? c + 0.91 : f - 0.91, 1.41);
      k.box(x + j * (rw / 2 - 0.41), 1.55, north ? f - 0.36 : c + 0.36, 0.52, 3, 0.54, white);
    }
    type(x, z, rw, rd);
    const edges = new Kit();
    edges.ring(x, 0.121, z, rw - 0.38, rd - 0.38, 0.47, 0.165, 0.125, 0x46fff2, 1);
    outlines.push(edges.mesh(scene, solid));
    const light = new Kit();
    for (let j = 0; j < 2; j++)
      light.box(
        x,
        1.26,
        north ? c + 0.017 + j * 0.087 : f - 0.017 - j * 0.087,
        rw,
        0.069,
        0.089,
        0xffedbc,
        0,
        1,
      );
    lighting.push(light.mesh(scene, solid));
    points.push([x, 2.11, z]);
  });
  // Lift bank at the west end of the circulation spine.
  for (const side of [-1, 1]) {
    k.box(-X + 0.63, 1.49, side * 0.619, 0.77, 2.98, 1.2, steel);
    k.box(-X + 1.04, 1.45, side * 0.616, 0.078, 2.76, 1.09, 0x9db8c3);
    k.box(-X + 1.12, 2.52, side * 0.619, 0.06, 0.1, 0.44, cyan, 0, 1);
  }
  k.mesh(scene, solid);
  windows.mesh(
    scene,
    new T.MeshBasicMaterial({
      color: 0x62e6ff,
      transparent: true,
      opacity: 0.139,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  const floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    probe = new T.Vector3();
  return {
    scene,
    points,
    occlusion,
    pick(raycaster) {
      if (!raycaster.ray.intersectPlane(floorPlane, probe)) return -1;
      return bounds.findIndex(
        ([a, b, c, f]) => a <= probe.x && probe.x <= b && c <= probe.z && probe.z <= f,
      );
    },
    update({ room, lighting: on }) {
      outlines.forEach((obj, i) => (obj.visible = i === room));
      lighting.forEach((obj, i) => (obj.visible = on[i]));
      u.roomLights.value.set(...on.map(Number));
      u.division.value = split;
    },
  };
}

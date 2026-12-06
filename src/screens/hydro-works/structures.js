import { radialGate } from './radial-gates.js';
export { gateAttachment, gateRotation } from './radial-gates.js';
import * as T from 'three';
import { SILL_Y, CREST_Y, GATES } from './site.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { GATES } from './site.js';
export const crestZ = (x) => -8 + 0.00122 * x * x;
export const CHUTE_SEGMENTS = 24;
export function chute(v) {
  // Ogee crest, descending apron, then a submerged stilling basin.
  const y =
    SILL_Y - 46.65 * (v * v * (3 - 2 * v)) - 0.4 * v + 0.94 * (Math.max(0, v - 0.84) / 0.16) ** 2;
  return [y, -5 + 53 * v];
}
export function buildStructures(scene, concrete) {
  const mat = (color, roughness = 0.8, metalness = 0.05) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const wall = new T.MeshStandardMaterial({ map: concrete, color: 0xbac0b6, roughness: 0.95 });
  const slab = new T.MeshStandardMaterial({ map: concrete, color: 0xb1aa96, roughness: 0.91 });
  const waterline = { value: 53 };
  for (const m of [slab, wall]) {
    m.bumpMap = concrete;
    m.bumpScale = 0.18;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.waterline = waterline;
      shader.vertexShader =
        'varying vec3 masonry;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
    masonry=(modelMatrix*vec4(transformed,1.)).xyz;`,
        );
      shader.fragmentShader =
        'varying vec3 masonry;uniform float waterline;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
     #ifdef USE_MAP
      vec3 raw=texture2D(map,vMapUv).rgb;float gray=dot(raw,vec3(.27,.59,.14));
      diffuseColor.rgb*=vec3(.36)+mix(vec3(gray),raw,.14)*.58;
      float band=masonry.y/2.8;float slab=masonry.x/5.3+mod(floor(band),2.)*.5;
      vec2 grid=vec2(slab,band);
      vec2 seam=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.003));
      diffuseColor.rgb*=.82+.18*smoothstep(.0,1.05,min(seam.x,seam.y));
      float faceZ=-8.+.00122*masonry.x*masonry.x;
      float tide=masonry.z<faceZ-3.?waterline:1.65;
      float wet=smoothstep(tide-.6,tide+1.6,masonry.y);
      float rain=texture2D(map,vec2(masonry.x*.12+masonry.z*.045,masonry.y*.012)).g;
      diffuseColor.rgb*=(.60+.40*wet)*(.89+.20*rain);
     #endif`,
        );
    };
  }
  const cap = mat(0xc2c0ae),
    dark = mat(0x353e3d),
    rail = mat(0x8c968f, 0.42, 0.42),
    gold = mat(0xc38d35, 0.5, 0.3),
    teal = mat(0x475a58, 0.41, 0.5),
    roof = mat(0x6c7c7b, 0.54, 0.48),
    glass = mat(0x314d56, 0.23, 0.4),
    tar = mat(0x4b5351),
    white = mat(0xe0dfce),
    steel = mat(0x656e69, 0.58, 0.5);
  const bins = new Map(),
    m4 = new T.Matrix4(),
    v3 = new T.Vector3(),
    q = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0),
    pickables = [];
  const append = (geo, m, key = 'spillway') => {
    const group = key + '-' + m.uuid;
    if (!bins.has(group)) bins.set(group, { m, key, geos: [] });
    bins.get(group).geos.push(geo);
  };
  const box = (x, y, z, w, h, d, m, key = 'spillway', rot = 0) => {
    const g = new T.BoxGeometry(w, h, d);
    if (m === wall || m === slab) {
      const pos = g.attributes.position,
        uv = g.attributes.uv,
        no = g.attributes.normal;
      for (let i = 0; i < pos.count; i++)
        uv.setXY(
          i,
          (Math.abs(no.getX(i)) > 0.5 ? pos.getZ(i) + z : pos.getX(i) + x) / 12,
          (Math.abs(no.getY(i)) > 0.5 ? pos.getZ(i) + z : pos.getY(i) + y) / 12,
        );
    }
    g.rotateY(rot);
    g.translate(x, y, z);
    append(g, m, key);
  };
  const rod = (a, b, r, m, key = 'spillway', verts = 6) => {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      length = start.distanceTo(end);
    q.setFromUnitVectors(axis, v3.subVectors(end, start).normalize());
    m4.compose(start.lerp(end, 0.5), q, new T.Vector3(1, 1, 1));
    append(new T.CylinderGeometry(r, r, length, verts).applyMatrix4(m4), m, key);
  };
  const prism = (x0, x1, section, m, key = 'spillway', curve = true) => {
    const points = [],
      uv = [],
      indices = [];
    function quad(points4) {
      const base = points.length / 3;
      for (let i = 0; i < 4; i++) {
        const [x, y, z] = points4[i];
        points.push(x, y, z);
      }
      const ru = Math.hypot(...points4[1].map((n, i) => n - points4[0][i])) / 14;
      const rv = Math.hypot(...points4[2].map((n, i) => n - points4[1][i])) / 14;
      uv.push(x0 / 14, 0, x0 / 14 + ru, 0, x0 / 14 + ru, rv, x0 / 14, rv);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const pp = (x, i) => [x, section[i][0], section[i][1] + (curve ? crestZ(x) : 0)];
    for (let i = 0; i < section.length; i++) {
      const j = (i + 1) % section.length;
      quad([pp(x0, i), pp(x1, i), pp(x1, j), pp(x0, j)]);
    }
    const t = T.ShapeUtils.triangulateShape(
      section.map(([y, z]) => new T.Vector2(y, z)),
      [],
    );
    for (const [x, reverse] of [
      [x0, false],
      [x1, true],
    ]) {
      const base = points.length / 3;
      for (let i = 0; i < section.length; i++) {
        points.push(...pp(x, i));
        uv.push(section[i][1] / 14, section[i][0] / 14);
      }
      for (const f of t) indices.push(...(reverse ? [f[2], f[1], f[0]] : f).map((i) => base + i));
    }
    const g = new T.BufferGeometry();
    g.setIndex(indices.reverse());
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    append(g, m, key);
  };
  // Right-handed cross-sections. Double-sided walls also show their exposed cut ends.
  wall.side = slab.side = T.DoubleSide;
  const deck = CREST_Y,
    damEnds = [
      [-136, -27],
      [18, 133],
    ];
  for (const [start, end] of damEnds) {
    const n = Math.ceil((end - start) / 8.2);
    for (let j = 0; j < n; j++) {
      const left = start + ((end - start) * j) / n + 0.045,
        right = start + ((end - start) * (j + 1)) / n - 0.045;
      prism(
        left,
        right,
        [
          [deck, -5],
          [deck, 4],
          [51.6, 4.4],
          [2, 33],
          [-8, 35],
          [-8, -8],
        ],
        j % 7 === 1 ? slab : wall,
      );
      const mid = (left + right) / 2,
        cz = crestZ(mid),
        yaw = -Math.atan(0.00244 * mid);
      box(mid, deck + 0.07, cz - 0.25, right - left + 0.16, 0.18, 8.3, tar, 'spillway', yaw);
      for (const off of [-4.7, 4.05]) {
        box(mid, deck + 0.52, cz + off, right - left + 0.08, 1.02, 0.6, cap, 'spillway', yaw);
        for (const xx of [left + 0.18, (left + right) / 2])
          rod([xx, deck + 1, crestZ(xx) + off], [xx, deck + 1.8, crestZ(xx) + off], 0.055, rail);
        rod(
          [left, deck + 1.7, crestZ(left) + off],
          [right, deck + 1.7, crestZ(right) + off],
          0.064,
          rail,
        );
      }
      box(mid, deck + 0.18, cz - 0.2, 3, 0.025, 0.12, white, 'spillway', yaw);
      if (j % 3 === 1) {
        rod([mid, deck + 0.5, cz + 3.3], [mid, deck + 6.2, cz + 3.3], 0.095, steel);
        rod([mid, deck + 6.2, cz + 3.3], [mid, deck + 6.45, cz + 1.95], 0.08, steel);
        box(mid, deck + 6.44, cz + 1.72, 0.43, 0.14, 0.94, dark);
      }
    }
  }
  const apron = wall.clone();
  apron.color.set(0x697871);
  apron.onBeforeCompile = wall.onBeforeCompile;
  for (const x of GATES) {
    const section = Array.from({ length: CHUTE_SEGMENTS + 1 }, (_, i) => chute(i / CHUTE_SEGMENTS));
    prism(x - 6.8, x + 6.8, [...section, [-4, 48], [-4, -9], [47, -9]], apron, 'spillway', false);
    box(x, -0.9, 54, 13.8, 1.25, 14, slab);
  }
  for (const x of [-27, -12, 3, 18]) {
    // The common walls confine each sheet of water into its own bay.
    const spine = Array.from({ length: CHUTE_SEGMENTS + 1 }, (_, i) => {
      const [y, z] = chute(i / CHUTE_SEGMENTS);
      return [y + 2.15, z];
    });
    prism(
      x - 0.83,
      x + 0.83,
      [[60, -13], [60, -3.5], ...spine.slice(1), [2.4, 66], [-5, 67], [-5, -13]],
      wall,
      'spillway',
      false,
    );
    box(x, 56, -8.7, 2.2, 8.6, 10, slab);
  }
  // Maintenance deck and cable hoists of the three radial gates.
  box(-4.5, 58, -10.6, 47.9, 1.05, 5, cap);
  for (const off of [-12.85, -8.35]) {
    rod([-28.5, 59.75, off], [19.5, 59.75, off], 0.09, rail);
    rod([-28.5, 59.16, off], [19.5, 59.16, off], 0.05, rail);
    for (let x = -28; x < 20; x += 2.8) rod([x, 58.5, off], [x, 59.75, off], 0.063, rail);
  }
  const gateGroups = GATES.map((x) => {
    const gate = radialGate(x, steel, teal);
    scene.add(gate);
    pickables.push(gate);
    for (const side of [-1, 1]) {
      box(x + side * 6.65, 53.25, 4.71, 0.75, 2.35, 2.6, slab);
      rod(
        [x + side * 5.4, 53.35, 4.71],
        [x + side * 6.8, 53.35, 4.71],
        0.37,
        steel,
        'spillway',
        20,
      );
    }
    return gate;
  });
  // Travelling hoist with four legs, bridge girder, trolley, drives and inspection cabin.
  const gx = -7;
  for (const x of [gx - 9, gx + 9]) {
    for (const z of [-12.1, -3.4]) {
      box(x, 59.6, z, 3.2, 0.9, 1.0, teal);
      rod([x - 1.05, 60, z], [x - 0.32, 67.8, z], 0.31, gold);
      rod([x + 1.05, 60, z], [x + 0.32, 67.8, z], 0.31, gold);
    }
    box(x, 67.2, -7.7, 1.0, 1.0, 10.1, gold);
  }
  for (const z of [-12, -3.5]) box(gx, 67.9, z, 20.3, 1.22, 0.78, gold);
  box(gx + 2.3, 68.85, -7.75, 3.8, 0.97, 9.45, teal);
  box(gx + 6.8, 66.8, -2.6, 2.6, 2.8, 2.3, gold);
  box(gx + 6.8, 67.05, -1.43, 2.22, 1.23, 0.08, glass);
  // Concrete powerhouse and tailrace piers.
  const key = 'powerhouse',
    cx = 58,
    cz = 40;
  box(cx, 3.0, cz, 64, 10.0, 23.8, wall, key);
  for (const x of [37, 58, 79]) {
    box(x, 3.0, 52.25, 12.7, 5.0, 0.3, dark, key);
    for (let j = 0; j < 8; j++) box(x - 5.18 + 1.48 * j, 3.1, 52.49, 0.15, 5.05, 0.2, steel, key);
  }
  // Three intake galleries are cast into the gravity blocks; only the wet-side
  // intake screens, turbine hall and tailrace outlets are exposed.
  const windows = new T.MeshStandardMaterial({
    color: 0x8aa9ac,
    roughness: 0.28,
    metalness: 0.3,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  box(cx, 9.2, cz - 1, 64, 2.4, 21, slab, key);
  box(cx, 14.4, cz - 11.0, 64, 9.1, 1.0, wall, key);
  for (const sx of [cx - 31.7, cx + 31.7]) box(sx, 14.4, cz - 1, 0.65, 9.1, 21, slab, key);
  box(cx, 10.7, cz + 9.27, 64, 1.86, 0.62, wall, key);
  box(cx, 17.88, cz + 9.27, 64, 2.28, 0.62, slab, key);
  box(cx, 14.25, cz + 9.55, 63.1, 4.9, 0.08, windows, key);
  for (let x = cx - 31; x < cx + 32; x += 2.55) box(x, 14.25, cz + 9.79, 0.21, 5.1, 0.23, cap, key);
  box(cx, 14.3, cz + 9.83, 64, 0.19, 0.24, steel, key);
  box(cx, 19.2, cz - 1, 65, 1.05, 22.2, roof, key);
  for (let x = cx - 31; x < cx + 32; x += 1.6) box(x, 19.77, cz - 1, 0.12, 0.09, 21.5, rail, key);
  for (const x of [37, 58, 79]) {
    box(x, 20.15, cz - 0.4, 5.4, 1.25, 4.1, cap, key);
    box(x, 20.85, cz - 0.4, 5.7, 0.25, 4.45, roof, key);
    rod([x, 10.45, cz + 0.9], [x, 11.6, cz + 0.9], 4.75, steel, key, 36);
    rod([x, 11.6, cz + 0.9], [x, 13.65, cz + 0.9], 4.39, teal, key, 36);
    rod([x, 13.66, cz + 0.9], [x, 13.91, cz + 0.9], 4.6, rail, key, 36);
    rod([x, 13.92, cz + 0.9], [x, 14.9, cz + 0.9], 2.55, teal, key, 36);
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI * 2) / 14,
        ax = x + Math.cos(a) * 4.37,
        az = cz + 0.9 + Math.sin(a) * 4.37;
      rod([ax, 11.68, az], [ax, 13.52, az], 0.085, rail, key);
    }
    // Discrete upstream intake grilles sit below the reservoir waterline.
    const intake = crestZ(x) - 8.05;
    box(x, 43, intake, 11, 14, 0.5, dark, key);
    for (let bar = -4.8; bar < 5; bar += 0.75)
      box(x + bar, 43, intake - 0.32, 0.24, 14.1, 0.23, steel, key);
  }
  box(cx, 16.0, cz - 8.5, 63, 0.52, 0.65, gold, key);
  box(cx, 16.0, cz + 7.5, 63, 0.52, 0.65, gold, key);
  box(cx + 8, 16.8, cz - 0.5, 1.45, 1.3, 17.4, gold, key);
  for (const x of [-24, -17, -10, -3, 4, 11, 18]) {
    prism(
      x - 1.1,
      x + 1.1,
      [
        [0.4, 65.2],
        [1.75, 67.0],
        [1.75, 68.3],
        [-1, 68.3],
        [-1, 65.2],
      ],
      apron,
      'stilling',
      false,
    );
  }
  // Service track and downstream guide walls.
  for (const x of [24, 91]) {
    box(x, 2.2, 56, 1.7, 7, 32, slab, key);
    box(x, 5.84, 56, 1.94, 0.3, 32, cap, key);
  }
  for (const [x, z] of [
    [102, 23],
    [112, 18],
    [123, 21],
  ]) {
    box(x, 8, z, 8, 16, 8, wall, key);
    box(x, 16.35, z, 8.5, 0.7, 8.5, roof, key);
  }
  const nameplate = document.createElement('canvas');
  nameplate.width = 1024;
  nameplate.height = 144;
  const g = nameplate.getContext('2d');
  g.fillStyle = '#213f43';
  g.fillRect(0, 0, 1024, 144);
  g.fillStyle = '#efefe5';
  g.font = 'bold 68px sans-serif';
  g.textAlign = 'center';
  g.fillText('水 电 站   /   POWERHOUSE', 512, 96);
  const signMap = new T.CanvasTexture(nameplate);
  signMap.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(17, 2.4),
    new T.MeshStandardMaterial({ map: signMap, roughness: 0.64 }),
  );
  sign.position.set(cx, 9.72, cz + 9.57);
  scene.add(sign);
  for (const { m, key, geos } of bins.values()) {
    const joined = mergeGeometries(geos);
    const mesh = new T.Mesh(joined, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.select = key;
    scene.add(mesh);
    pickables.push(mesh);
    geos.forEach((g) => g.dispose());
  }
  return { gateGroups, pickables, waterline };
}

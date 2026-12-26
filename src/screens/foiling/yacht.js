/* SPDX-License-Identifier: MIT */
import {
  T,
  mount,
  mesh,
  shape,
  metal,
  rail,
  canvasMap,
  tau,
  cos,
  sin,
  samples,
  V,
} from '../../shared/frontier/world.js';

const orange = '#ff4e05',
  slate = '#0b1e2d',
  cream = '#fff8e8',
  ice = '#ceeff2';
function polygon(g, tint, ...pts) {
  g.fillStyle = tint;
  g.beginPath();
  for (let k = 0; k < pts.length; k += 2) g.lineTo(pts[k], pts[k + 1]);
  g.closePath();
  g.fill();
}
// The cloth and hull normals have opposite winding. Print the graphics on
// both faces so the leeward camera never sees reflected lettering.
function livery(material) {
  material.customProgramCacheKey = () => 'bilateral-cloth';
  material.onBeforeCompile = (shader) => {
    const cond = '!gl_FrontFacing';
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      T.ShaderChunk.map_fragment.replaceAll(
        'vMapUv',
        'vec2(' + cond + '?1.-vMapUv.x:vMapUv.x,vMapUv.y)',
      ),
    );
  };
  return material;
}
function hullArt() {
  return canvasMap(2048, 384, (g, w, full) => {
    const h = full / 2;
    for (let side = 0; side < 2; side++) {
      g.save();
      g.translate(0, side * h);
      g.fillStyle = slate;
      g.fillRect(0, 0, w, h);
      polygon(g, orange, 0, 0, 475, 0, 315, h, 0, h);
      polygon(g, cream, 1470, 0, w, 0, w, h, 1287, h);
      polygon(g, orange, 1825, 0, w, 0, w, h, 1622, h);
      for (let i = 0; i < 4; i++)
        polygon(
          g,
          i === 3 ? orange : ice,
          1100 + 55 * i,
          0,
          1128 + 55 * i,
          0,
          952 + 55 * i,
          h,
          924 + 55 * i,
          h,
        );
      g.save();
      if (!side) {
        g.translate(375, 0);
        g.scale(-1, 1);
      }
      g.fillStyle = '#fff';
      g.font = 'italic 900 126px Arial';
      g.fillText('08', 114, 129);
      g.restore();
      g.save();
      if (!side) {
        g.translate(1370, 0);
        g.scale(-1, 1);
      }
      g.fillStyle = '#fff';
      g.font = 'italic 900 86px Arial';
      g.fillText('HYDRO SPORT', 401, 123, 568);
      g.restore();
      g.fillStyle = slate;
      g.fillRect(1491, 57, 151, 12);
      g.fillRect(1491, 82, 76, 7);
      g.restore();
    }
  });
}
function foilArt(jib) {
  return canvasMap(1024, 2048, (g, w, h) => {
    g.fillStyle = jib ? '#e8f2ef' : slate;
    g.fillRect(0, 0, w, h);
    if (jib) {
      polygon(g, orange, 0, 0, 1024, 0, 1024, 287, 0, 1140);
      polygon(g, slate, 0, 1737, 1024, 854, 1024, 2048, 0, 2048);
      for (let i = 0; i < 5; i++)
        polygon(
          g,
          i === 4 ? orange : cream,
          0,
          1783 + i * 46,
          1024,
          900 + i * 46,
          1024,
          915 + i * 46,
          0,
          1798 + i * 46,
        );
    } else {
      polygon(g, orange, 0, 0, 1024, 0, 1024, 520, 0, 882);
      polygon(g, cream, 0, 726, 1024, 397, 1024, 921, 0, 1388);
      polygon(g, '#f44408', 0, 1197, 1024, 757, 1024, 996, 0, 1450);
      polygon(g, '#ff8122', 0, 1197, 1024, 757, 543, 1108);
      polygon(g, '#193b4c', 0, 1970, 1024, 1545, 1024, 1750, 0, 2048);
      g.fillStyle = slate;
      g.save();
      g.translate(128, 831);
      g.transform(1, -0.35, -0.21, 1, 0, 0);
      g.font = '900 375px Arial';
      g.fillText('08', 0, 252, 737);
      g.restore();
      g.fillStyle = cream;
      g.font = 'italic 900 128px Arial';
      g.fillText('V E L A', 121, 1550, 733);
      g.font = 'bold 41px Arial';
      g.fillText('F  O  I  L  I  N  G    /    T  E  A  M', 124, 1617, 734);
      for (let i = 0; i < 5; i++)
        polygon(g, cream, 130 + i * 41, 253, 160 + i * 41, 253, 277 + i * 41, 82, 247 + i * 41, 82);
      for (let i = 0; i < 3; i++)
        polygon(
          g,
          orange,
          652 + i * 65,
          1891,
          692 + i * 65,
          1891,
          617 + i * 65,
          1974,
          578 + i * 65,
          1974,
        );
    }
    for (let j = 0; j < h; j += 4) {
      g.fillStyle = 'rgba(255,255,255,.044)';
      g.fillRect(0, j, w, 1);
    }
    for (let j = 0; j < h; j += 143) {
      g.fillStyle = '#1d3f483d';
      g.fillRect(0, j + 1, w, 3);
      g.fillStyle = '#ffffff30';
      g.fillRect(0, j + 4, w, 1);
    }
    g.fillStyle = slate;
    g.fillRect(0, 0, 16, h);
    g.fillRect(w - 25, 0, 25, h);
    if (!jib) {
      g.fillStyle = '#ffffff38';
      g.fillRect(w * 0.71, 0, 5, h);
      g.fillStyle = '#0b253842';
      g.fillRect(w * 0.71 + 5, 0, 5, h);
    }
  });
}

function crew(b, x, z, i, carbon, flame, snow) {
  const s = Math.sign(z);
  const hip = [x, 0.609, z],
    neck = [x + 0.227, 0.96, z - s * 0.132],
    helm = [x + 0.274, 1.087, z - s * 0.14];
  const suit = i % 3 === 0 ? flame : carbon;
  b.ball(...hip, 0.18, 0.136, 0.162, carbon);
  b.ball(x + 0.092, 0.743, z - s * 0.055, 0.173, 0.175, 0.189, suit);
  b.pipe([x + 0.049, 0.738, z - s * 0.06], [x + 0.081, 0.785, z - s * 0.076], 0.167, carbon, 18);
  b.box(x + 0.012, 0.916, z - s * 0.119, 0.033, 0.14, 0.19, carbon, 0, 0, -0.5);
  b.box(x + 0.022, 0.939, z - s * 0.116, 0.039, 0.029, 0.134, snow, 0, 0, -0.5);
  b.pipe(hip, neck, 0.16, suit, 15);
  b.ball(...neck, 0.176, 0.142, 0.208, suit);
  b.ball(...helm, 0.137, 0.151, 0.132, snow, 18);
  b.ball(helm[0] + 0.075, helm[1] - 0.017, helm[2], 0.09, 0.076, 0.122, carbon, 12);
  b.ball(...[helm[0], helm[1] + 0.079, helm[2]], 0.106, 0.084, 0.111, i % 2 ? snow : flame, 12);
  for (const j of [-1, 1]) {
    const shoulder = [neck[0], neck[1] - 0.04, neck[2] + 0.171 * j],
      elbow = [x + 0.312, 0.777, z + 0.245 * j],
      wrist = [x + 0.499, 0.833, z + 0.134 * j];
    const knee = [x + 0.292, 0.608, z + 0.087 * j],
      foot = [x + 0.31, 0.368, z + 0.085 * j];
    b.pipe(shoulder, elbow, 0.061, carbon);
    b.pipe(elbow, wrist, 0.052, carbon);
    b.ball(...wrist, 0.056, 0.052, 0.055, snow);
    b.pipe(hip, knee, 0.078, carbon);
    b.pipe(knee, foot, 0.067, carbon);
  }
}

export function yacht(ctx) {
  const boat = mount(ctx.scene),
    b = ctx.fabric.batch(boat, false);
  const carbon = metal(0x0b202d, 0.31, 0.32),
    flame = metal(0xff4201, 0.14, 0.36),
    snow = metal(0xf1fcff, 0.09, 0.32);
  const rope = metal(0x203743, 0.42, 0.38),
    pins = metal(0xa9c7c9, 0.61, 0.37);
  const hullMat = metal(0xffffff, 0.097, 0.34, { map: hullArt(), side: T.DoubleSide });
  for (const side of [-1, 1]) {
    const dz = side * 2.67;
    for (const half of [0, 1]) {
      const hull = shape(85, 20, (u, v) => {
        const a = (v + half) * Math.PI;
        const height = 0.45 - 0.197 * u + 0.219 * u ** 3;
        const y = height * cos(a) - 0.04 + 0.096 * u;
        const beam = 0.484 * (0.46 + 0.56 * sin(Math.PI * u ** 0.65)) * (1 - 0.97 * u ** 7);
        return [
          -5.75 + u * 11.82 - 0.157 * y,
          y,
          dz + beam * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.76,
        ];
      });
      const uv = hull.attributes.uv;
      for (let k = 0; k < uv.count; k++)
        uv.setY(k, half * 0.5 + 0.25 + 0.246 * cos((uv.getY(k) + half) * Math.PI));
      mesh(boat, hull, hullMat);
    }
    b.round(-5.764, -0.04, dz, 0.075, 0.807, 0.392, 0.034, flame);
    b.box(-1.405, 0.324, dz, 4.979, 0.147, 0.714, carbon);
    for (let j = 0; j < 4; j++) {
      const x = -3.12 + j * 0.978;
      b.round(x, 0.433, dz, 0.891, 0.222, 0.69, 0.096, carbon);
      b.round(x, 0.547, dz, 0.716, 0.027, 0.539, 0.012, rope);
      b.pipe([x + 0.47, 0.492, dz], [x + 0.51, 0.845, dz], 0.055, carbon);
      b.pipe([x + 0.518, 0.846, dz - 0.194], [x + 0.518, 0.846, dz + 0.194], 0.032, pins);
      crew(b, x, dz, j, carbon, flame, snow);
    }
    for (const [x, sz] of [
      [-4.08, 0.44],
      [0.745, 0.63],
    ]) {
      b.round(x, 0.278, dz, sz, 0.38, 0.887, 0.083, snow);
      b.box(x, 0.448, dz, sz * 0.956, 0.052, 0.761, carbon);
    }
    // Foil board and horizontal lifting surface. The windward board is raised.
    const board = mount(boat, 1.097, side < 0 ? 0.235 : 0, dz);
    const leg = shape(16, 16, (u, v) => {
      const a = tau * u;
      const depth = 3.04 * v;
      return [
        0.207 * cos(a) - depth * 0.058,
        0.71 - depth,
        side * (0.067 * sin(a) + 0.163 * depth - 0.35 * v ** 7),
      ];
    });
    const bladeCoat = metal(0x143545, 0.219, 0.32, { side: T.DoubleSide });
    mesh(board, leg, bladeCoat);
    rail(
      board,
      samples(20, (v) => [0.201 - 0.176 * v, 0.7 - 3.04 * v, side * (0.501 * v - 0.35 * v ** 7)]),
      0.014,
      flame,
    );
    rail(
      board,
      samples(25, (v) => [
        0.142 - 0.171 * Math.pow(v * 2 - 1, 2) - 1.01 * (v - 0.5) ** 2,
        -2.312 + 0.39 * (v - 0.5) ** 2,
        side * (0.121 + 2.11 * (v - 0.5)),
      ]),
      0.011,
      flame,
    );
    mesh(
      board,
      shape(24, 44, (u, v) => {
        const t = tau * u,
          q = v - 0.5;
        const chord = 0.31 * (1 - 0.606 * Math.abs(q * 2) ** 2);
        return [
          -0.16 + chord * cos(t) - 1.01 * q * q,
          -2.318 + 0.069 * sin(t) + 0.39 * q * q,
          side * (0.121 + 2.11 * q),
        ];
      }),
      bladeCoat,
    );
    const batch = ctx.fabric.batch(board, false);
    batch.box(-0.09, 0.315, side * 0.062, 0.501, 0.287, 0.125, flame);
    for (const j of [-1, 1])
      batch.ball(-0.404, -2.218, side * (0.112 + j * 1.024), 0.116, 0.057, 0.076, flame);
    batch.flush();
    b.box(-5.52, -0.947, dz, 0.183, 2.58, 0.105, carbon, 0, 0, -0.088);
    b.ball(-5.64, -2.18, dz, 0.23, 0.054, 0.721, carbon);
    b.box(-5.53, 0.457, dz, 0.424, 0.169, 0.266, flame);
    b.pipe([-5.5, 0.501, dz], [-4.098, 0.547, dz], 0.041, pins);
    for (const p of [
      [1.096, 0.5, dz],
      [-3.8, 0.59, dz],
    ])
      b.pipe(p, [-0.054, 10.875, 0], 0.022, rope, 6);
    b.pipe([5.69, 0.448, dz], [6.444, 0.677, 0], 0.027, rope);
    b.pipe([-4.059, 0.43, dz], [-4.204, 0.86, 0.07], 0.03, carbon);
  }
  for (const x of [-4.13, 0.736]) {
    b.round(x, 0.376, 0, 0.56, 0.339, 5.33, 0.128, snow);
    b.box(x + 0.281, 0.381, 0, 0.032, 0.246, 5.14, carbon);
  }
  const net = canvasMap(128, 128, (g, w, h) => {
    g.fillStyle = '#1028368a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#132e35';
    g.lineWidth = 3;
    for (let x = 0; x <= 128; x += 16) {
      g.beginPath();
      g.moveTo(0, x);
      g.lineTo(128, x);
      g.moveTo(x, 0);
      g.lineTo(x, 128);
      g.stroke();
    }
  });
  net.wrapS = net.wrapT = T.RepeatWrapping;
  net.repeat.set(6, 6);
  mesh(
    boat,
    new T.PlaneGeometry(4.73, 4.65),
    metal(0x537078, 0.13, 0.68, { map: net, transparent: true, side: T.DoubleSide }),
    -1.659,
    0.366,
    0,
  ).rotation.x = -Math.PI / 2;
  b.pipe([0.69, 0.357, 0], [6.557, 0.684, 0], 0.112, carbon, 12);
  b.pipe([0.59, 0.36, 0], [-0.48, 14.07, 0], 0.108, carbon, 12);
  b.pipe([6.51, 0.624, 0], [-0.224, 11.816, 0], 0.019, carbon);
  b.pipe([5.654, 0.644, 0], [0.368, 1.812, 0], 0.022, pins);
  b.pipe([-4.16, 0.4, 0], [0.59, 0.48, 0], 0.099, carbon);
  b.box(-0.502, 14.224, 0, 0.055, 0.289, 0.043, pins);
  b.box(-0.772, 14.349, 0, 0.678, 0.057, 0.055, flame);
  b.flush();

  const boom = mount(boat, 0.523, 0.708, 0);
  const section = (u, v) => {
    const chord = 4.755 - 1.638 * v - 1.332 * v * v;
    return [
      -v * 0.986 - chord * (1 - u),
      13.32 * v + 0.161 * u,
      0.372 * sin(Math.PI * u) * (1 - v * 0.47) + 0.053 * sin(19 * v) * sin(Math.PI * u),
    ];
  };
  mesh(
    boom,
    shape(38, 70, section),
    livery(metal(0xffffff, 0.064, 0.51, { side: T.DoubleSide, map: foilArt(false) })),
  );
  for (const u of [0, 0.706, 1])
    rail(
      boom,
      samples(32, (v) => section(u, v)),
      u === 0.706 ? 0.024 : 0.049,
      carbon,
    );
  rail(
    boom,
    samples(40, (u) => section(u, 0)),
    0.083,
    carbon,
  );
  rail(
    boom,
    samples(18, (u) => section(u, 1)),
    0.047,
    carbon,
  );
  const jib = mount(boat, 6.461, 0.739, 0.021);
  const jibShape = (u, v) => [
    -6.432 * v - 4.893 * (1 - u) * (1 - v),
    10.69 * v + (1 - u) * 0.604 * (1 - v),
    0.62 * sin(Math.PI * u) * (1 - v) + 0.94 * (1 - v) * (1 - u),
  ];
  mesh(
    jib,
    shape(28, 42, jibShape),
    metal(0xffffff, 0.04, 0.592, { side: T.DoubleSide, map: foilArt(true) }),
  );
  for (const u of [0, 1])
    rail(
      jib,
      samples(15, (v) => jibShape(u, v)),
      0.023,
      carbon,
    );
  return { boat, boom, jib };
}

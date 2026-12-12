/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  canvasMap,
  contour,
  glints,
  lit,
  metal,
  mesh,
  mount,
  sign,
} from '../../shared/voyage/fabric.js';
import { seed } from '../../shared/voyage/math.js';
import { deck, level, blocks } from './voyage.js';
const colors = [
  0xc34326, 0xbb3824, 0x35738e, 0x109189, 0x213f6c, 0x1f5490, 0x8b352d, 0x71878c, 0xd69831,
  0xad3939, 0xd4cdb8, 0xdc632b, 0x295470, 0x009aa2,
];
const names = [
  'TIDEWAY',
  'TRANS • SEA',
  'PACIFIC',
  'NORTHLINE',
  'NOVA',
  'PORT 19',
  'SEARAIL',
  'ISLAND',
];
function decals() {
  return canvasMap(1024, 2048, (c, w, h) => {
    for (let r = 0; r < 8; r++) {
      c.save();
      c.translate(0, r * 256);
      c.fillStyle = '#fff';
      c.font = (r % 2 ? 'italic ' : '') + 'bold 92px Helvetica, Arial';
      c.textAlign = 'center';
      c.fillText(names[r], 512, 158, 748);
      c.font = 'bold 17px Courier';
      c.fillText('TD' + r + 'U 28' + (7451 + r) + ' 4', 893, 48);
      c.fillRect(41, 44, 58, 9);
      c.fillRect(41, 61, 36, 4);
      c.fillRect(41, 70, 54, 3);
      c.fillRect(41, 186, 24, 24);
      c.fillRect(80, 186, 12, 24);
      c.restore();
    }
  });
}
// Corrugation, locking bars, handling marks and a contact strip are resolved
// in the material so every distant forty-foot unit still costs 12 triangles.
export function makeBoxes(ctx) {
  const map = decals();
  ctx.assets.push(map);
  const paint = metal(0xffffff, 0.32, 0.56);
  const tint = { value: 0 };
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.lettering = { value: map };
    shader.uniforms.heat = tint;
    shader.vertexShader =
      'varying vec3 localN; varying vec2 page; varying float stamp;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   localN=normal;page=uv;stamp=mod(float(gl_InstanceID)*5.+3.,8.);`,
      );
    shader.fragmentShader =
      'uniform sampler2D lettering; uniform float heat; varying vec3 localN; varying vec2 page; varying float stamp;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    vec2 q=abs(page-.5);
    bool end=abs(localN.x)>.55;
    bool top=abs(localN.y)>.55;
    float repeats=end?10.:32.;
    float pitch=page.x*repeats;
    float relief=1.-smoothstep(.24,1.35,fwidth(pitch));
    float rib=cos(pitch*6.2831853);
    float side=q.x*(end?2.56:12.2);
    float rim=smoothstep((end?1.18:5.94)-.03,end?1.19:5.96,side)+smoothstep(.439,.467,q.y);
    vec3 paint=diffuseColor.rgb;
    if(!end&&!top){
      float ink=texture2D(lettering,vec2(page.x,(page.y+stamp)*.125)).a;
      paint=mix(paint,vec3(.91,.9,.82),ink*.83);
    }
    float detail=1.-smoothstep(.022,.09,fwidth(page.x));
    if(end){
      float locks=1.-smoothstep(.012,.026,abs(fract((page.x+.12)*4.)-.5)*.25);
      paint=mix(paint,vec3(.545,.56,.57),locks*detail*.67);
      paint*=1.-.39*(1.-smoothstep(.005,.019,q.x))*detail;
    }
    paint*=.945+relief*(.20*smoothstep(-.26,.26,rib)-.19)*step(rim,.5);
    paint*=mix(1.,.42,clamp(rim,0.,1.))*(.74+.26*smoothstep(.0,.24,page.y));
    float joint=1.-smoothstep(.46,.51,max(q.x,q.y));paint*=.78+.22*joint;
    diffuseColor.rgb=mix(paint,mix(vec3(.015,.47,.66),vec3(1.,.24,.016),smoothstep(3.,21.,vViewPosition.y+10.)),heat*.48);
  `,
      );
  };
  const put = (batch, x, y, z, color, rotated = false) =>
    batch.box(
      x,
      y + level / 2,
      z,
      12.13,
      level - 0.035,
      2.43,
      [paint, color],
      0,
      rotated ? Math.PI / 2 : 0,
    );
  return { put, paint, tint };
}
export function yard(ctx, containers) {
  const { scene, fabric } = ctx,
    rng = seed(764),
    pieces = [];
  const root = mount(scene);
  for (let group = 0; group < 8; group++) {
    const b = fabric.batch(root, group < 4);
    for (const block of blocks.slice(group * 4, group * 4 + 4)) {
      for (const [x, z, h] of block.rows) {
        for (let i = 0; i < h; i++)
          containers.put(b, x, 3.5 + i * level, z, colors[Math.floor(rng() * colors.length)], true);
      }
    }
    pieces.push(...b.flush());
  }
  return pieces;
}
function hull(parent) {
  const levels = [
    [-4, 88, 76, 13.4],
    [-1.4, 107, 95, 15.9],
    [0, 115, 102, 16.5],
    [2.3, 121, 109, 17.05],
    [7, 124, 118, 17.65],
    [10, 126, 124, 17.96],
    [12, 127, 128, 18],
  ];
  const ring = ([y, a, b, w]) => {
    const half = [
      [-a, 0.05],
      [-a + 0.4, 0.65],
      [-a + 2, 0.86],
      [-a + 6, 0.975],
      [-a + 14, 1],
      [-80, 1],
      [-64, 1],
      [66, 1],
      [79, 0.995],
      [89, 0.956],
    ];
    const len = b - 89;
    for (const [k, l] of [
      [0.19, 0.898],
      [0.4, 0.791],
      [0.6, 0.642],
      [0.75, 0.482],
      [0.88, 0.298],
      [0.96, 0.124],
      [1, 0.018],
    ])
      half.push([89 + len * k, l]);
    return [
      ...half.map(([x, f]) => [x, y, w * f]),
      ...half.reverse().map(([x, f]) => [x, y, -w * f]),
    ];
  };
  const iron = metal(0x163247, 0.31, 0.51, { side: T.DoubleSide });
  iron.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 p;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\np=position;',
      );
    shader.fragmentShader =
      'varying vec3 p;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float paint=fract(sin(dot(floor(p.xy*vec2(.25,1.8)),vec2(127.1,45.6)))*453.54);
    float rust=fract(sin(floor(p.x*2.4)*1.38)*47.44);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.058,.013),step(p.y,2.18)+step(11.29,p.y));
    diffuseColor.rgb*=.86+.16*paint-.16*rust*smoothstep(5.,12.,p.y);
    diffuseColor.rgb+=.047*step(10.89,p.y);
   `,
      );
  };
  const rings = levels.map(ring);
  const body = mesh(parent, contour(rings), iron);
  const top = rings.at(-1),
    mid = top.length / 2;
  mesh(
    parent,
    contour([top.slice(0, mid), top.slice(mid).reverse()], false),
    metal(0x364449, 0.35, 0.64, { side: T.DoubleSide }),
  );
  return body;
}
export function vessel(ctx, containers) {
  const { scene, fabric, pixels } = ctx,
    ship = mount(scene, 0, 0, 26);
  const hullMesh = hull(ship);
  const b = fabric.batch(ship),
    rng = seed(881);
  const white = 0xebebdf,
    dark = 0x132336,
    rail = 0xe8e1cf,
    glass = metal(0x183349, 0.72, 0.19);
  const gold = lit(0xffc785, 2.6),
    red = lit(0xff432c, 2.7);
  const lamps = [];
  // Paired bridge wings, seven decks and a recessed promenade.
  for (let i = 0; i < 7; i++) {
    const y = deck + 1.41 + 2.95 * i,
      w = 13 + i * 0.26,
      d = i === 6 ? 37 : 27;
    b.box(-90, y, 0, w, 2.82, d, white);
    b.box(-90, y + 1.43, 0, w + 0.75, 0.21, d + 0.6, i === 6 ? white : 0x728187);
    for (const side of [-1, 1]) {
      for (let j = -4; j <= 4; j++) {
        b.box(
          -90 + j * 1.47,
          y + 0.18,
          side * (d / 2 + 0.045),
          i === 6 ? 1.32 : 0.75,
          i === 6 ? 1.51 : 0.8,
          0.09,
          rng() < 0.29 ? gold : glass,
        );
      }
      if (i === 6)
        for (let j = -9; j <= 9; j++)
          b.box(
            -90 + side * (w / 2 + 0.06),
            y + 0.16,
            j * 1.91,
            0.12,
            1.46,
            1.65,
            j % 6 === 3 ? gold : glass,
          );
      if (i !== 6) {
        for (const height of [1.54, 2.05, 2.46])
          b.box(-90, y + height, side * 14.24, w + 0.2, 0.052, 0.053, white);
        for (let k = -4; k <= 4; k++)
          b.box(-90 + k * 1.72, y + 1.95, side * 14.24, 0.05, 0.98, 0.06, white);
      }
    }
  }
  for (const side of [-1, 1]) {
    b.box(-101, 19.45, side * 10.76, 6.5, 14.85, 4.84, white);
    b.round(-95, 19, side * 15.37, 6.2, 2.13, 2.6, 0.96, 0xf0580c);
    b.box(-82.4, 25, side * 11.9, 0.94, 12.4, 1, white);
    b.ball(-92, 34.24, side * 9.7, 1.26, 1.17, 1.21, white, 16);
    for (let j = -93; j <= 94; j += 3) b.box(j, 12.53, side * 17.65, 0.08, 1, 0.06, rail);
    for (const y of [12.44, 12.99]) b.box(0.3, y, side * 17.65, 188, 0.053, 0.069, rail);
    for (let j = 0; j < 6; j++) {
      const h = 3.8 + j * 1.1;
      b.box(86, h, side * 17.53, 0.86, 0.19, 0.18, white);
    }
    sign(
      ship,
      'T I D E W A Y',
      65,
      7.4,
      [0, 6.56, 18.27 * side],
      side < 0 ? Math.PI : 0,
      '#f1eadd',
    );
    sign(ship, 'ORION   782', 17, 2.28, [72, 8.37, 18.12 * side], side < 0 ? Math.PI : 0);
    b.box(96, 13.79, side * 6.1, 2.2, 3.3, 1.5, 0xa2adab);
    b.disc(107, 13, side * 3.36, 1.06, 2, 0x536871);
    b.ball(108, 8, side * 12.31, 1.6, 1.53, 1.05, 0x15212a, 12);
    b.box(-90, 33.3, side * 18.4, 2.1, 0.47, 0.66, side > 0 ? red : gold);
    lamps.push([-90, 33.55, side * 18.6, 6, side > 0 ? 0xff3737 : 0x48fff0]);
  }
  b.box(-107, 21, 0, 6.5, 18, 10.5, 0x214875);
  b.box(-107, 28.7, 0, 6.67, 3.1, 10.65, 0xe2673f);
  b.box(-107, 30.8, 0, 6.86, 1.14, 10.85, dark);
  for (let i = -1; i < 2; i++) b.disc(-107, 32, i * 3.6, 1.35, 2.7, 0x222930);
  for (const [x, h1, h2] of [
    [-90, 33, 44],
    [115, 12, 20],
  ]) {
    b.disc(x, (h1 + h2) / 2, 0, 0.19, h2 - h1, white);
    for (let j = 1; j < 4; j++) {
      b.box(x, h2 - j * 1.98, 0, 0.28, 0.22, 1.72 * j, white);
      b.beam([x, h2 - j * 1.98, 0], [x, h2 - j * 1.98 + 0.62, 0.85 * j], 0.12, rail);
    }
    b.disc(x, h2, 0, 0.22, 0.44, red);
    lamps.push([x, h2 + 0.1, 0, 5, 0xff5237]);
  }
  for (let i = -6; i <= 7; i++) {
    const x = i * 13;
    for (let j = -6; j <= 6; j++) {
      const z = j * 2.55;
      let height = Math.min(6, Math.floor(3.2 + rng() * 3.2));
      if (i === 7) height = Math.min(3, height);
      if (i === 7 && Math.abs(j) > 5) continue;
      if (i === -6) height = 3;
      if (i === 0 || i === 4 || i === -4) height = j === -5 ? 4 : Math.min(height, 4);
      for (let k = 0; k < height; k++)
        containers.put(b, x, deck + k * level, z, colors[Math.floor(rng() * colors.length)]);
    }
  }
  b.flush();
  const light = glints(ship, lamps, pixels, 1.6);
  return { ship, hullMesh, light };
}
export function tugboat(ctx) {
  const { scene, fabric, pixels } = ctx,
    root = mount(scene);
  const b = fabric.batch(root);
  b.round(0, 0.6, 0, 16, 2.3, 6, 1.1, 0x11212b);
  b.round(0.3, 1.96, 0, 14.42, 0.56, 5.94, 0.27, 0xb33a1a);
  b.ball(6.65, 0.8, 0, 2.75, 1.43, 2.84, 0x222732);
  b.box(1, 3.12, 0, 6, 2.46, 4.87, 0xf2e8d7);
  b.box(1, 4.85, 0, 5, 1.83, 4.75, 0x144262);
  b.box(1, 5.9, 0, 5.51, 0.34, 5.06, 0xe28b39);
  b.disc(1, 7.25, 0, 0.124, 2.85, 0xf2e5cc);
  b.box(1, 8, 0, 0.18, 0.16, 2.94, 0xf0f0e2);
  for (const side of [-1, 1]) {
    b.disc(-3, 3, side * 1.54, 0.55, 3.65, 0x252b32);
    for (let i = -6; i <= 6; i += 2) b.hoop(i, 1.5, side * 3, 0.58, 0.24, 0x11131d, 0, 0, 0, 12);
    for (let j = -1; j <= 1; j++) b.box(1 + j * 1.56, 5, side * 2.41, 0.15, 1.77, 0.15, 0xfaecdd);
  }
  b.flush();
  glints(
    root,
    [
      [1, 8.68, 0, 5, 0xffbd83],
      [3.6, 5.69, 1.8, 3, 0xe1faff],
      [3.6, 5.69, -1.8, 3, 0xe1faff],
    ],
    pixels,
  );
  return root;
}

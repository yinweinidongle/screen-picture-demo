/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  generate,
  sin,
  cos,
  seed,
  mesh,
  studio,
  lit,
  metal,
  shade,
  uniforms,
  cloud,
  sceneQuad,
  orbit,
  lightBlend,
  coords,
  glints,
  clamp,
  currents,
  rail,
  veil,
  mistTexture,
} from '../../shared/frontier/world.js';
import { cuts } from './column.js';
const pipeColor = 0x8e989e;
function plant(ctx, bulbs, steel, lamp) {
  const { scene, fabric } = ctx;
  const b = fabric.batch(scene, false),
    r = seed(399);
  b.box(0, -0.23, 0, 260, 0.42, 260, 0x1a2838);
  const elbows = [0.18, 0.235].map(
    (radius) => new T.TorusGeometry(0.42, radius, 10, 12, Math.PI / 2),
  );
  // Concrete plinths, drains and lane markings tie the pipe racks to the ground.
  // Keep them in the same batches as the metalwork to limit draw calls.
  for (const sign of [-1, 1]) {
    b.box(9.63 * sign, 0, 0, 8.94, 0.075, 67, 0x17212c);
    b.box(4.31 * sign, 0.008, 1, 2.011, 0.053, 15.62, 0x293949);
    b.box(3.21 * sign, 0.018, 1.22, 0.128, 0.046, 10.11, 0x10151d);
    for (let n = 0; n < 43; n++)
      b.box(3.21 * sign, 0.044, -3.51 + 0.23 * n, 0.145, 0.018, 0.047, steel);
    for (const x of [3.46, 5.09, 12.85]) {
      b.box(x * sign, 0.049, 0.75, 0.031, 0.013, 12.54, 0xc08036);
    }
    for (let i = sign < 0 ? 1 : 0; i < 13; i++)
      b.box(i * 1.01 * sign, 0.024, 6.544, 0.53, 0.019, 0.065, 0xffac42);
    for (let j = 0; j < 6; j++) {
      const x = sign * 8,
        z = 4 - j * 3.51;
      b.box(x, 0.213, z, 0.926, 0.358, 0.89, 0x596673);
      b.box(x, 0.433, z, 0.735, 0.086, 0.661, steel);
      for (const side of [-1, 1]) b.disc(x + side * 0.283, 0.516, z, 0.071, 0.17, steel, 6);
      if (j < 2) {
        for (let i = -3; i <= 3; i++) {
          b.box(
            x + i * 0.089,
            0.522,
            z + 0.35,
            0.059,
            0.168,
            0.028,
            i % 2 ? 0x212329 : 0xda8c39,
            0,
            0,
            -0.33,
          );
        }
        b.box(x, 0.519, z + 0.315, 0.734, 0.182, 0.059, 0x242935);
      }
    }
    // Return bends bring the exposed front of each overhead run down to a manifold.
    for (let j = -4; j <= 4; j++) {
      const x = sign * 8 + j * 0.48;
      const finish = j % 3 ? steel : 0x9f6037;
      const radius = j % 3 ? 0.18 : 0.235;
      b.custom(elbows[j % 3 ? 0 : 1], x, 4.16, 4, 1, 1, 1, finish, 0, -Math.PI / 2);
      b.pipe([x, 4.16, 4.42], [x, 0.45, 4.42], radius, finish, 10);
      for (const y of [0.72, 3.892]) b.disc(x, y, 4.42, radius + 0.032, 0.081, 0x2f4355, 10);
    }
    b.box(sign * 8, 0.3, 4.51, 4.82, 0.49, 0.73, 0x39475a);
    b.box(sign * 8, 0.61, 4.69, 4.88, 0.112, 0.18, steel);
    for (let n = 0; n < 6; n++) {
      const z = -2 + n * 1.45,
        x = 5.92 * sign;
      b.disc(x, 0.492, z, 0.065, 0.87, 0xf49e3b, 10);
      b.disc(x, 0.768, z, 0.068, 0.105, 0x242934, 10);
      b.disc(x, 0.975, z, 0.067, 0.092, lamp, 10);
      if (n % 2 === 0) bulbs.push([x, 0.978, z, 0.879, 0xffb15c]);
    }
  }
  b.disc(0, 0.033, 0, 3.04, 0.111, 0x475764, 62);
  b.hoop(0, 0.105, 0, 2.842, 0.024, 0xe1983f, Math.PI / 2, 0, 0, 72);
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28;
    b.disc(2.119 * sin(a), 0.636, 2.119 * cos(a), 0.069, 0.156, steel, 6);
  }
  const m = metal(0xffffff, 0.54, 0.4);
  for (let k = 0; k < 60; k++) {
    const theta = r() * tau,
      d = 16 + 55 * r();
    const x = sin(theta) * d,
      z = cos(theta) * d;
    if (z > 1 && Math.abs(x) < 26) continue;
    const height = 3 + r() ** 2 * 16,
      radius = 0.41 + r() * 0.71;
    b.disc(x, height * 0.5, z, radius, height, [m, [0x526477, 0x647480, 0x4d647a][k % 3]], 16);
    b.ball(x, height, z, radius, 0.53, radius, [m, 0x637686], 12);
    for (let h = 1.23; h < height; h += 2.12) {
      b.disc(x, h, z, radius + 0.21, 0.13, 0x293746, 16);
      b.disc(x, h + 0.47, z, radius + 0.16, 0.048, 0xd09047, 16);
      for (let j = 0; j < 3; j++)
        bulbs.push([
          x + sin((tau * j) / 3) * (radius + 0.26),
          h + 0.45,
          z + cos((tau * j) / 3) * (radius + 0.26),
          1.94,
          0xffb460,
        ]);
    }
    b.pipe([x, height, z], [x, height + 1.01, z], 0.059, [m, 0x9ba7b5], 8);
    b.pipe([x + radius, 0, z], [x + radius, height, z], 0.12, [m, 0xbb7343], 8);
    bulbs.push([x, height + 1.05, z, 1.17, 0xff371a]);
  }
  // A second horizon of distant service towers, pipe bridges and vessel banks.
  for (let j = -33; j <= 33; j++) {
    const x = j * 2.93 + cos(j * 7.84),
      z = -55 - r() * 23,
      high = 4 + r() ** 2 * 20;
    b.box(x, 1.32, z, 3.3, 2.54, 6, 0x334754);
    for (let i = 2; i < high; i += 2.1) {
      for (let side of [-1, 1]) b.box(x + side * 0.71, i, z, 0.105, 2.13, 0.16, 0x2c4050);
      b.beam([x - 0.71, i - 1, z], [x + 0.71, i + 1, z], 0.084, 0x5b6a7d);
      b.box(x, i + 1, z, 1.72, 0.12, 1.5, 0x43596c);
      if (r() < 0.48) bulbs.push([x + 0.7, i + 0.94, z + 0.75, 2.53, 0xffbf6a]);
    }
    if (j % 3 === 0) {
      b.disc(x, high * 0.6, z, 0.32, high * 1.2, 0x667386, 8);
      bulbs.push([x, 1.2 * high + 0.03, z, 2.19, 0xf83826]);
    }
  }
  for (let side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = side * (4.83 + j * 5.61),
        z = -16 - 4.1 * j,
        h = 6.2 + ((j * 3.7) % 6.2);
      b.disc(x, h * 0.5, z, 1.29, h, steel, 22);
      b.ball(x, h, z, 1.29, 0.46, 1.29, steel, 18);
      for (let y = 0.7; y < h - 0.12; y += 2.1) {
        b.disc(x, y, z, 1.49, 0.18, 0x3c5067, 24);
        b.disc(x, y + 0.42, z, 1.4, 0.036, 0xd88728, 24);
        for (let n = 0; n < 8; n++)
          b.disc(
            x + cos((n * tau) / 8) * 1.38,
            y + 0.26,
            z + sin((n * tau) / 8) * 1.38,
            0.035,
            0.44,
            0xf3af58,
            4,
          );
        bulbs.push([x + side * 0.91, y + 0.56, z + 1.17, 0.8, 0xffbe71]);
      }
      b.pipe([x + 1.68, 0, z], [x + 1.68, h + 1, z], 0.094, steel, 10);
      b.pipe([x + 1.68, h + 1, z], [x, h + 1, z], 0.094, steel, 10);
      b.pipe([x, h + 1, z], [x, h, z], 0.094, steel, 10);
    }
    for (let k = 0; k < 44; k++) {
      const x = (5.64 + (k % 2) * 4.72) * side,
        z = 3 - Math.floor(k / 2) * 1.3;
      b.box(x, 4.43, z, 0.28, 0.137, 1.3, steel);
      b.box(x, 4.77, z, 0.06, 0.33, 0.06, 0xd2a062);
      b.box(x, 5, z, 0.06, 0.06, 1.3, 0xf9a032);
    }
  }
  for (let k = 0; k < 30; k++) {
    const z = -6 - k * 1.42,
      y = 1.6 + 0.3 * (k % 5);
    b.pipe([-36, y, z], [36, y, z], 0.26, [m, k % 2 ? 0x977951 : 0x677482], 8);
    if (k % 4 === 1)
      for (let j = -5; j <= 5; j++) {
        b.box(j * 6, 1.3, z, 0.27, 2.6, 0.34, 0x233043);
        bulbs.push([j * 6, 3, z, 2.7, k % 2 ? 0xffb65c : 0xa6edff]);
      }
  }
  for (let side of [-1, 1]) {
    const x = side * 8;
    for (let j = 0; j < 6; j++) {
      const z = 4 - j * 3.51;
      b.box(x, 2.1, z, 0.21, 4.2, 0.25, 0x455b75);
      b.box(x, 4.18, z, 4.8, 0.21, 0.25, 0x59687a);
      b.beam([x, 3.02, z], [x + side * 1.67, 4.18, z], 0.14, 0x45576a);
      bulbs.push([x - side * 2.2, 4.32, z, 1.26, 0xffce72]);
    }
    for (let j = -4; j <= 4; j++)
      b.pipe(
        [x + j * 0.48, 4.58, 4],
        [x + j * 0.48, 4.58, -24],
        j % 3 ? 0.18 : 0.235,
        j % 3 ? steel : 0x9f6037,
        10,
      );
    for (let k = 0; k < 4; k++) {
      const z = -3 - k * 5.26,
        w = side * (13 + r() * 7);
      b.disc(w, 2, z, 2.46, 4, 0x8492a3, 24);
      b.disc(w, 4.03, z, 2.5, 0.21, 0x4c5d74, 24);
      for (let j = 0; j < 5; j++)
        bulbs.push([
          w + cos((tau * j) / 5) * 2.44,
          4.27,
          z + sin((tau * j) / 5) * 2.44,
          1.97,
          0xffad43,
        ]);
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = (i % 2 ? 1 : -1) * (5 + r() * 57);
    const z = -38 - r() * 24;
    b.box(x, 1.3, z, 5, 2.6, 6, 0x485b6a);
    for (let j = 0; j < 6; j++) b.box(x - 2.1 + 0.81 * j, 2.09, z + 3.05, 0.57, 0.53, 0.03, lamp);
  }
  b.flush();
}
function tower(ctx, bulbs, steel, lamp, u) {
  const { scene, fabric } = ctx,
    r = seed(143),
    b = fabric.batch(scene, false),
    handrail = 0xe78f28;
  const dark = metal(0x465665, 0.65, 0.47),
    gold = metal(0xe3a042, 0.38, 0.32);
  const shell = metal(0x8c9ead, 0.64, 0.28, { side: T.DoubleSide });
  const outer = mesh(
    scene,
    new T.CylinderGeometry(1.92, 1.92, 11.36, 92, 1, true, 1.22, tau - 2.44),
    shell,
    0,
    8.43,
    0,
  );
  const lid = mesh(
    scene,
    new T.CylinderGeometry(1.92, 1.92, 11.34, 46, 1, true, -1.22, 2.44),
    shell,
    0,
    8.43,
    0,
  );
  b.disc(0, 1.41, 0, 1.79, 2.82, dark, 54);
  b.disc(0, 0.28, 0, 2.28, 0.56, 0x5d626a, 48);
  for (let a = 0; a < 24; a++) {
    b.box(
      sin((a * tau) / 24) * 1.811,
      1.5,
      cos((a * tau) / 24) * 1.811,
      0.104,
      2.42,
      0.25,
      dark,
      0,
      (a * tau) / 24,
    );
  }
  b.ball(0, 14.1, 0, 1.93, 0.92, 1.93, steel, 48);
  b.disc(0, 14.92, 0, 0.54, 0.47, dark, 40);
  for (let y of [2.79, 14.1]) {
    b.disc(0, y, 0, 1.995, 0.14, steel, 56);
    b.disc(0, y - 0.18, 0, 1.963, 0.046, gold, 56);
  }
  for (let j = 0; j < 6; j++) {
    const y = 3.52 + j * 1.92;
    // Curved landings keep the cut face free of handrails.
    for (let n = 0; n < 31; n++) {
      const a = 1.19 + n * 0.13,
        x = sin(a),
        z = cos(a);
      b.box(x * 2.22, y, z * 2.22, 0.32, 0.097, 0.69, dark, 0, a);
      b.box(x * 2.54, y + 0.42, z * 2.54, 0.35, 0.042, 0.04, handrail, 0, a);
      if (n % 3 === 0)
        b.pipe([x * 2.54, y, z * 2.54], [x * 2.54, y + 0.43, z * 2.54], 0.023, handrail, 6);
      if (n % 7 === 0) bulbs.push([x * 2.58, y + 0.36, z * 2.58, 0.73, 0xffbf53]);
    }
    for (let i = 0; i < 2; i++) {
      const h = y - 0.56 + i * 0.96;
      b.disc(0, h, 0, 1.886, 0.086, dark, 56);
      b.disc(0, h + 0.066, 0, 1.87, 0.072, [lamp, cuts[5 - j][3]], 56);
      for (let k = 0; k < 28; k++) {
        const p = (tau * k) / 28;
        b.disc(sin(p) * 1.72, h + 0.15, cos(p) * 1.72, 0.077, 0.098, steel, 8);
      }
      b.box(i ? 1.52 : -1.52, h + 0.47, 0.33, 0.106, 0.91, 1.38, steel);
    }
    for (let k = 0; k < 8; k++) {
      const h = y + k * 0.24;
      b.box(-2.76, h, 0.64, 0.54, 0.093, 0.18, steel);
    }
  }
  for (let k = 0; k < 2; k++) {
    b.disc(-2.53 - 0.48 * k, 8.45, 0.64, 0.046, 12.8, gold, 10);
    b.disc((k ? 1 : -1) * 1.8, 8.43, 0.65, 0.094, 11.48, steel, 12);
    b.disc(-2.99 - 0.41 * k, 7.18, -0.69, 0.17, 13.31, steel, 12);
  }
  for (let i = 0; i < 4; i++) b.disc(-3.21, 1.9 + i * 3.55, -0.69, 0.38, 0.11, dark, 10);
  b.disc(-0.73, 15.12, 0, 0.043, 1.48, dark, 8);
  bulbs.push([-0.73, 15.91, 0, 1.83, 0xff5734]);
  b.flush();
  for (const [k, pts] of [
    [
      [-3.4, 0.4, -0.69],
      [-3.4, 15.31, -0.69],
      [-3.18, 15.62, -0.69],
      [0, 15.62, 0],
      [0, 14.76, 0],
    ],
    [
      [-10, 1.12, 0.33],
      [-4.18, 1.12, 0.33],
      [-4.18, 5.76, 0.33],
      [-1.82, 5.76, 0.33],
    ],
  ].entries())
    rail(scene, pts, k ? 0.24 : 0.174, steel, 48);
  const beds = mesh(
    scene,
    new T.CylinderGeometry(1.845, 1.845, 11.45, 76, 1, true, -1.22, 2.44),
    shade(
      u,
      coords +
        `void main(){st=uv;normalEye=normalMatrix*normal;pos=position;worldPoint=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(worldPoint,1.);}`,
      coords +
        `
 uniform float t,which,flow;uniform sampler2D steam;
 void main(){
 vec2 q=vec2(st.x*15.,st.y*24.);
 float f=texture2D(steam,(q-vec2(0.,t*1.47*flow))/256.).r;
 float v=texture2D(steam,(q*2.3-vec2(t*.21,t*3.2*flow)+f)/256.).r;
 float phase=fract(st.y*12.);
 float chosen=exp(-abs(5.5-which-6.*st.y)*3.8);
 vec3 c=mix(vec3(1.,.033,.005),vec3(1.,.48,.04),smoothstep(.02,.47,st.y));
 c=mix(c,vec3(.041,.73,.92),smoothstep(.48,1.,st.y));
 float edge=pow(1.-abs(normalize(normalEye).z),2.);
 float fog=(.25+.51*v+.52*f)*(1.-.35*phase)+.77*chosen;
 gl_FragColor=vec4(c*fog+.42*edge,clamp(.32+.22*edge+.19*chosen,0.,.96));
 }`,
      { ...veil, forceSinglePass: true },
    ),
    0,
    8.43,
    0,
    false,
  );
  beds.renderOrder = 4;
  const bubbles = shade(
    u,
    `uniform float t,flow,pixels,which;
 varying float lum;varying vec3 tint;
 void main(){
  float a=position.x,r=position.z;
  float tray=floor(position.y);
  float q=fract(position.y+t*(.58+r*.46)*flow);
  float y=3.12+tray*.96+.808*q;
  vec4 p=modelViewMatrix*vec4(sin(a)*r+.041*cos(q*11.),y,cos(a)*r,1.);
  gl_Position=projectionMatrix*p;gl_PointSize=clamp(pixels*(.019+.019*fract(r*151.))/max(.08,-p.z),1.,7.);
  tint=mix(vec3(1.,.56,.16),vec3(.61,1.,1.),smoothstep(3.,11.,tray));
  lum=sin(q*3.14159)*(.29+.61*exp(-abs(5.5-tray*.5-which)*1.7));
 }`,
    `varying float lum;varying vec3 tint;void main(){gl_FragColor=vec4(tint,lum*(1.-smoothstep(.29,.5,length(gl_PointCoord-.5))));}`,
    lightBlend,
  );
  const cloudlet = cloud(
    scene,
    bubbles,
    generate(3600, () => [(r() - 0.5) * 2.28, r() * 11.96, 1.14 + 0.61 * r()]).flat(),
  );
  cloudlet.renderOrder = 5;
  const pipes = cuts.map(([name, id, y, tint], i) => {
    const pts = [
      [1.53, y, 0.64],
      [2.2, y, 0.64],
      [2.32, y + 0.1, 0.64],
      [3.9 + i * 0.42, y + 0.1, 0.64],
      [4.1 + i * 0.42, y - 0.17, 0.64],
      [4.1 + i * 0.42, 1.74, 0.64],
      [4.1 + i * 0.42, 1.55, -0.03],
      [4.1 + i * 0.42, 1.55, -7],
    ];
    const p = rail(scene, pts, 0.124, steel, 72),
      flow = currents(scene, [pts], {
        glow: 2.7,
        base: 0.147,
        tint,
        width: 5,
        radius: 0.134,
        segments: 72,
      });
    const ring = mesh(
      scene,
      new T.TorusGeometry(1.96, 0.019, 6, 80),
      lit(tint, 2.56),
      0,
      y,
      0,
      false,
    );
    ring.rotation.x = Math.PI / 2;
    const guide = mesh(
      scene,
      new T.SphereGeometry(0.38, 12, 8),
      new T.MeshBasicMaterial({ visible: false }),
      2.34,
      y,
      0.64,
      false,
    );
    return { flow, p, ring, guide };
  });
  return { lid, beds, cloudlet, pipes };
}
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx, {
    power: 0.51,
    key: 0xffc090,
    intensity: 1.44,
    rim: 0x66bdff,
    edge: 2.69,
    env: 0.62,
  });
  Object.assign(ctx.settings, {
    exposure: 0.84,
    bloom: 0.31,
    ao: 1.1,
    grain: 0.75,
    vignette: 1.09,
  });
  scene.fog = new T.FogExp2(0x21354c, 0.0185);
  sceneQuad(
    scene,
    `void main(){vec3 r=normalize(ray);float d=max(0.,r.y);
 gl_FragColor=vec4(mix(vec3(.084,.128,.187),vec3(.004,.009,.042),1.-exp(-d*6.))+vec3(.086,.048,.018)*exp(-abs(r.y)*14.),1.);}`,
  );
  const bulbs = [],
    steel = metal(0x9aa8b5, 0.78, 0.35),
    lamp = lit(0xffffff, 1.81);
  plant(ctx, bulbs, steel, lamp);
  const u = uniforms({ steam: mistTexture(256, 513), t: 0, flow: 1, which: 2 });
  u.pixels = ctx.pixels;
  const { lid, beds, pipes, cloudlet } = tower(ctx, bulbs, steel, lamp, u);
  const lamps = glints(scene, bulbs, ctx.pixels, 1.06);
  const torch = new T.PointLight(0xff9238, 32, 14);
  scene.add(torch);
  torch.position.set(-1, 2.34, 3.18);
  const blue = new T.PointLight(0x8beeff, 23, 12);
  scene.add(blue);
  blue.position.set(2.3, 14.26, 2.45);
  return {
    camera(s, m) {
      return orbit(
        [
          [0.12, 8, 0, -0.16, 0.148, 28.7, 40],
          [0, 13.32, 0.43, 0.48, 0.14, 10, 36],
          [0.04, m.height, 0.43, -0.28, 0.12, 8.74, 36],
          [3.18, 8.2, 0.32, 0.77, 0.18, 18.8, 45],
          [-2, 5.1, 0, -0.81, 0.18, 24, 38],
        ],
        s,
        { speed: 0.11, yaw: 0.085, pitch: 0.023 },
      );
    },
    constrain(p) {
      p[4] = Math.max(p[4], Math.asin(clamp((0.34 - p[1]) / p[5], -1, 1)));
    },
    pick(ray) {
      const h = ray.intersectObjects(
        pipes.map((e) => e.guide),
        false,
      )[0];
      if (h) return 'cut:' + pipes.findIndex((e) => e.guide === h.object);
    },
    frame(s, m) {
      lid.visible = s.casing;
      beds.visible = !s.casing;
      cloudlet.visible = !s.casing && s.bubbles;
      u.t.value = s.t;
      u.flow.value = m.flow;
      u.which.value = s.cut;
      pipes.forEach(({ flow, ring }, i) => {
        flow.tick(s.t);
        flow.obj.visible = s.stream;
        flow.u.alpha.value = i === s.cut ? 1 : 0.16;
        ring.visible = i === s.cut;
      });
    },
    labels(s, m) {
      return s.view === 0 || s.view === 3
        ? [
            {
              name: m.item[0],
              at: [2.49, m.height, 0.78],
              id: 'cut',
              sub: m.value + '%',
              cmd: 'view:2',
              offset: 16,
            },
          ]
        : [];
    },
  };
}

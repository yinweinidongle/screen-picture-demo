/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { canvasMap, tiled, mount, glints, sign, metal, lit } from '../../shared/voyage/fabric.js';
import { stream, mergePipes } from '../../shared/voyage/current.js';
import { seed, tau, clamp, mix } from '../../shared/voyage/math.js';
import { position } from './telemetry.js';
const H = 4.04,
  steel = 0x718092,
  black = 0x182431,
  carbon = 0x10171e;
const half = Math.PI / 2;
function cabinet() {
  const rng = seed(3301);
  const tex = canvasMap(512, 1536, (c, w, h) => {
    c.fillStyle = '#111a21';
    c.fillRect(0, 0, w, h);
    const grad = c.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#232c37');
    grad.addColorStop(0.34, '#5b6a71');
    grad.addColorStop(0.68, '#303e46');
    grad.addColorStop(1, '#737877');
    for (let k = 0; k < 10; k++) {
      c.save();
      c.translate(0, 6 + k * 153);
      c.fillStyle = grad;
      c.fillRect(5, 2, 502, 145);
      c.fillStyle = '#09121b';
      c.fillRect(16, 9, 480, 131);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = '#51626a';
        c.fillRect(58 + i * 102, 14, 96, 84);
        c.fillStyle = '#0a1318';
        for (let x = 0; x < 10; x++)
          for (let y = 0; y < 8; y++) {
            c.beginPath();
            c.arc(63 + i * 102 + x * 9 + (y % 2) * 3, 22 + y * 9, 3.84, 0, tau);
            c.fill();
          }
      }
      for (let j = 0; j < 16; j++) {
        c.fillStyle = j % 4 === 0 ? '#253640' : '#3d4f5c';
        c.fillRect(62 + j * 24.7, 106, 21, 27);
        c.fillStyle = '#050e14';
        c.fillRect(64 + j * 24.7, 109, 16, 13);
        c.fillStyle = rng() > 0.42 ? '#44ffca' : '#1f5051';
        c.fillRect(65 + j * 24.7, 125, 9, 4);
      }
      for (const x of [28, 469]) {
        c.fillStyle = grad;
        c.fillRect(x - 5, 19, 23, 114);
        c.fillStyle = '#182737';
        c.fillRect(x, 22, 12, 85);
        c.fillStyle = '#ffc65e';
        c.fillRect(x - 1, 108, 14, 9);
      }
      c.restore();
    }
  });
  const mat = metal(0xdcecf8, 0.65, 0.38, { map: tex });
  const clock = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clockPhase = clock;
    shader.fragmentShader =
      'uniform float clockPhase;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
    float led=smoothstep(.35,.7,diffuseColor.g-diffuseColor.r);
    float stepNum=floor(vMapUv.x*16.)+floor(vMapUv.y*10.)*31.;
    totalEmissiveRadiance+=vec3(.09,2.,1.6)*led*(.22+step(.05,sin(stepNum*3.21+floor(clockPhase*7.)*.74)));
   `,
      );
  };
  return { mat, clock };
}
function flowVolume(ctx, root) {
  const array = Array.from({ length: 32 }, (_, i) => position(i));
  const values = new Float32Array(32);
  const field = new T.InstancedMesh(
    new T.BoxGeometry(1.77, H + 0.8, 2.04),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { clock: { value: 0 } },
      vertexShader: `attribute float heat;varying float temp;varying vec3 p;
   void main(){temp=heat;p=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float temp;varying vec3 p;uniform float clock;
    void main(){
     float q=clamp(temp+(p.y*.047)+.076*sin(p.x*4.+clock*1.3+p.y*2.8),0.,1.);
     vec3 color=mix(vec3(.004,.13,.65),vec3(.004,.64,.64),smoothstep(.0,.34,q));
     color=mix(color,vec3(.98,.48,.035),smoothstep(.42,.66,q));
     color=mix(color,vec3(1.,.027,.015),smoothstep(.69,.93,q));
     float ring=smoothstep(.74,.94,sin((p.y*.87+p.x*.08)*22.-clock*2.4));
     gl_FragColor=vec4(color,.46+.35*ring);
    }`,
    }),
    32,
  );
  const points = new Float32Array(32 * 9 * 3);
  for (let i = 0; i < 32; i++) {
    field.setMatrixAt(i, new T.Matrix4().makeTranslation(array[i][0], H * 0.5 + 0.15, array[i][2]));
    for (let j = 0; j < 9; j++)
      points.set(
        [
          array[i][0] + Math.sin(i + j * 2) * 0.55,
          (j + 0.1 * i) / 9,
          array[i][2] + Math.cos(j * 14 + i) * 0.65,
        ],
        (i * 9 + j) * 3,
      );
  }
  const attr = new T.InstancedBufferAttribute(values, 1);
  field.geometry.setAttribute('heat', attr);
  root.add(field);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const temps = new T.BufferAttribute(new Float32Array(points.length / 3), 1);
  g.setAttribute('heat', temps);
  const mist = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { clock: field.material.uniforms.clock, pixels: ctx.pixels },
      vertexShader: `attribute float heat;uniform float clock,pixels;varying vec3 c;
  void main(){
    float f=fract(position.y+clock*.21);
    vec4 v=modelViewMatrix*vec4(position.x+.3*sin(f*4.),3.7+f*2.8,position.z+f*.35,1.);
    gl_PointSize=clamp(.085*pixels/max(.5,-v.z),2.,12.);
    c=mix(vec3(.0,.62,.79),vec3(1.,.18,.023),heat)*(1.-f);
    gl_Position=projectionMatrix*v;
  }`,
      fragmentShader: `varying vec3 c;void main(){
   vec2 p=(gl_PointCoord-.5)*vec2(2.,1.);
   gl_FragColor=vec4(c,1.-smoothstep(.18,.46,length(p)));
  }`,
    }),
  );
  root.add(mist);
  return (s, m) => {
    root.visible = s.view === 4;
    if (!root.visible) return;
    for (let i = 0; i < 32; i++) {
      values[i] = clamp((m.row[i].junction - 37) / 44);
      for (let j = 0; j < 9; j++) temps.setX(i * 9 + j, values[i]);
    }
    temps.needsUpdate = attr.needsUpdate = true;
    field.material.uniforms.clock.value = s.t;
  };
}
export function hall(ctx) {
  const { scene, fabric, pixels } = ctx,
    root = mount(scene);
  const b = fabric.batch(root);
  const { mat, clock } = cabinet();
  const cold = lit(0x59ccff, 1.34),
    warm = lit(0xff8752, 1.38),
    live = lit(0xc1ff43, 1.96);
  const lamps = [],
    pipeL = [],
    pipeR = [],
    cables = [],
    web = [];
  const rng = seed(811);
  const floorMap = canvasMap(512, 512, (c, w, h) => {
    c.fillStyle = '#424c53';
    c.fillRect(0, 0, w, h);
    c.lineWidth = 3;
    c.strokeStyle = '#080e15';
    c.strokeRect(0, 0, w, h);
    c.strokeStyle = '#64717a';
    c.strokeRect(4, 4, w - 8, h - 8);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        c.fillStyle = '#1e2b36';
        c.fillRect(i * 60 + 22, j * 60 + 28, 50, 5);
      }
  });
  tiled(floorMap, 20, 20);
  b.round(0, -0.66, 0, 20.46, 1.08, 20.54, 0.39, 0x141e2c);
  b.round(0, -0.31, 0, 20.28, 0.25, 20.33, 0.1, 0x768f9f);
  b.round(0, -0.84, 0, 20.52, 0.063, 20.55, 0.029, cold);
  b.box(0, -0.08, 0, 20, 0.15, 20, metal(0xffffff, 0.58, 0.37, { map: floorMap }));
  const canopy = mount(root),
    ceiling = fabric.batch(canopy, false);
  for (const lane of [-4.55, 4.55]) {
    ceiling.box(0, 5.18, lane, 19, 0.22, 5.9, black);
    for (let k = -9; k < 10; k++) {
      ceiling.box(k, 4.91, lane, 0.16, 0.24, 5.8, 0x415262);
      ceiling.box(k, 4.74, lane, 0.08, 0.22, 5.81, steel);
      for (let j = 0; j < 9; j++)
        ceiling.box(k + j * 0.096, 4.86, lane, 0.038, 0.18, 1.33, 0x334552);
    }
    for (const d of [-1, 1]) {
      ceiling.box(0, 4.73, lane + d * 0.855, 18.8, 0.16, 0.27, metal(0x3c4651));
      ceiling.box(0, 4.64, lane + d * 0.855, 18.8, 0.057, 0.12, lit(0xc2eeff, 1.65));
      for (let k = 0; k < 3; k++)
        ceiling.pipe(
          [-9, 4.43, lane + d * (1.26 + k * 0.18)],
          [8, 4.43, lane + d * (1.26 + k * 0.18)],
          0.052,
          k ? steel : cold,
        );
    }
    ceiling.box(-8.87, 2.31, lane, 0.21, 4.6, 3.6, 0x14202c);
    ceiling.box(-8.68, 1.64, lane, 0.17, 3.28, 2.91, 0x283748);
    for (const d of [-1, 1]) {
      ceiling.box(-8.5, 1.64, lane + d * 0.71, 0.14, 3.15, 1.39, 0x5d7183);
      ceiling.box(-8.41, 2, lane + d * 0.71, 0.06, 0.72, 0.73, carbon);
      ceiling.box(-8.37, 2, lane + d * 0.71, 0.05, 0.63, 0.64, 0x153b54);
      ceiling.box(-8.37, 1.3, lane + d * 0.22, 0.08, 0.085, 0.26, steel);
    }
    sign(
      canopy,
      lane < 0 ? 'FLUX    /   A–B' : 'FLUX    /   C–D',
      2.13,
      0.42,
      [-8.5, 3.68, lane],
      half,
      '#bbffd1',
      0,
      true,
    );
  }

  ceiling.flush();
  const outline = mount(root),
    e = fabric.batch(outline, false);
  const focus = lit(0xafff46, 1.95);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      b.box(9.73 * sx, 0.03, 4.6 * sz, 0.044, 0.034, 8.2, cold);
      b.box(4.55 * sx, 0.03, 9.7 * sz, 8.15, 0.034, 0.044, cold);
      e.box(sx * 0.83, H * 0.5, sz * 0.87, 0.032, H + 0.21, 0.032, focus);
      e.box(sx * 0.61, H + 0.105, sz * 0.87, 0.45, 0.035, 0.035, focus);
      e.box(sx * 0.83, H + 0.106, sz * 0.65, 0.035, 0.036, 0.47, focus);
    }
  e.flush();
  for (let i = 0; i < 32; i++) {
    const [x, , z] = position(i);
    const row = Math.floor(i / 8),
      side = row % 2 === 0 ? 1 : -1;
    b.box(x, H * 0.5, z, 1.69, H, 1.65, black);
    b.box(x, 0.18, z, 1.76, 0.34, 1.78, 0x354455);
    b.box(x, 2.01, z, 1.39, 3.34, 1.674, mat);
    b.box(x, H - 0.14, z, 1.71, 0.28, 1.7, carbon);
    b.box(x, H - 0.18, z + side * 0.864, 0.94, 0.079, 0.035, i % 3 === 0 ? live : cold);
    for (const dx of [-1, 1]) {
      b.box(x + dx * 0.77, 2.03, z + side * 0.855, 0.07, 3.58, 0.092, steel);
      b.box(x + dx * 0.552, H + 0.022, z, 0.082, 0.05, 1.42, 0x44576a);
      for (let k = 0; k < 10; k++) {
        b.box(
          x + dx * 0.62,
          0.46 + k * 0.336,
          z + side * 0.855,
          0.043,
          0.17,
          0.058,
          rng() > 0.27 ? cold : live,
        );
        b.box(x + dx * 0.45, 0.372 + k * 0.336, z + side * 0.856, 0.34, 0.038, 0.06, 0x3e4a58);
      }
      b.box(x + dx * 0.825, H + 0.1, z - 0.35 * side, 0.052, 0.19, 1, carbon);
      b.disc(x + dx * 0.33, H + 0.13, z - 0.59 * side, 0.088, 0.26, 0x97a2aa);
      b.box(x + dx * 0.81, H * 0.5, z - side * 0.82, 0.069, H, 0.11, dx === 1 ? cold : warm);
    }
    for (const dz of [-0.22, 0.39]) {
      b.disc(x, H + 0.045, z + dz, 0.296, 0.09, 0x0a121e, 16);
      b.hoop(x, H + 0.104, z + dz, 0.29, 0.014, steel, half, 0, 0, 16);
      for (let j = -3; j <= 3; j++)
        b.box(x + 0.064 * j, H + 0.102, z + dz, 0.018, 0.02, 0.44, 0x405263);
    }
    for (let k = 0; k < 3; k++) {
      const dx = (k - 1) * 0.107;
      cables.push([
        [x + dx, H + 0.05, z - 0.62 * side],
        [x + dx, 4.5, z - 0.9 * side],
        [x + dx + 0.25, 4.63, z - 1.19 * side],
        [x + dx + 0.35, 4.97, z - 1.14 * side],
      ]);
    }
    for (const dir of [-1, 1]) {
      const xx = x + dir * 0.536;
      const pts = [
        [xx, 4.05, z - 0.26 * side],
        [xx, 4.41, z - 0.32 * side],
        [xx, 4.63, z - 0.35 * side],
        [xx, 4.72, z - 0.61 * side],
        [xx, 4.73, z - side * (dir > 0 ? 1.28 : 1.52)],
      ];
      if (dir > 0) pipeL.push(pts.reverse());
      else pipeR.push(pts);
    }
    lamps.push([x, 3.9, z + side * 0.96, 0.74, i % 3 === 0 ? 0x9aff56 : 0x31c3ff]);
  }
  for (let i = 0; i < 4; i++) {
    const [, , z] = position(i * 8),
      sign = i % 2 === 0 ? 1 : -1;
    for (const k of [-1, 1]) {
      b.box(0, 0.035, z + k * 1.24, 15.37, 0.054, 0.055, k === sign ? cold : steel);
      b.box(0, 0.035, z + k * 1.4, 15.37, 0.034, 0.028, 0x819199);
      b.box(0, 4.55, z - sign * (1.2 + k * 0.36), 15.27, 0.11, 0.078, 0x68798a);
      for (let j = -15; j <= 15; j++)
        b.box(j * 0.49, 4.53, z - sign * 1.24, 0.056, 0.08, 0.82, 0x516171);
    }
    b.box(0, 0.036, z + 1.65 * sign, 12, 0.02, 0.028, 0x6f8795);
    for (const x of [-7.46, -3.62, 0, 3.62, 7.46]) {
      b.box(x, 2.47, z - sign * 1.46, 0.1, 4.86, 0.1, 0x778899);
      b.box(x, 4.46, z - sign * 1.26, 0.16, 0.15, 0.91, 0xb4c5cf);
    }
    pipeL.push([
      [8.38, 0.63, z - 1.28 * sign],
      [8.38, 3.97, z - 1.28 * sign],
      [8.26, 4.7, z - 1.28 * sign],
      [7.84, 4.78, z - 1.28 * sign],
      [-7.81, 4.78, z - 1.28 * sign],
    ]);
    pipeR.push([
      [-7.81, 4.78, z - 1.52 * sign],
      [7.84, 4.78, z - 1.52 * sign],
      [8.06, 4.69, z - 1.52 * sign],
      [8.1, 4.25, z - 1.52 * sign],
      [8.1, 0.49, z - 1.52 * sign],
    ]);
    for (let j = -2; j <= 2; j++)
      web.push([
        [-7.43, 5.01 + j * 0.047, z - 1.02 * sign],
        [7.43, 5.01 + j * 0.047, z - 1.02 * sign],
      ]);
    b.box(7.66, 2.13, z, 0.49, 4.22, 1.89, 0x415268);
    b.box(7.95, 2.3, z, 0.1, 3.23, 1.47, 0x0e1721);
    for (let j = -3; j <= 3; j++) b.box(8.036, 2.33 + j * 0.4, z, 0.062, 0.086, 1.07, steel);
    b.box(-7.48, 2.05, z, 0.28, 4.02, 1.8, 0x2a4052);
  }
  // Floor manifolds feed each cold aisle from the service spine.
  for (let i = 0; i < 2; i++) {
    const x = 8.38 - 0.28 * i;
    b.pipe([x, 0.53, -8.66], [x, 0.53, 8.66], 0.14, i === 0 ? cold : warm);
    for (let j = -7; j <= 7; j++) b.pipe([x, 0.53, j - 0.043], [x, 0.53, j + 0.043], 0.19, steel);
  }
  b.box(-9.24, 2.81, 0, 0.4, 5.65, 17.1, 0x263340);
  for (let j = -8; j <= 8; j++) b.box(-8.99, 3.41, j, 0.13, 3.19, 0.14, j % 3 ? steel : cold);
  b.box(-8.94, 2.58, 0, 0.21, 4.17, 3.67, 0x182a39);
  sign(root, 'FLUX', 2.16, 0.78, [-8.81, 2.54, 0], half, '#c2ff64', 0, true);
  sign(root, 'COMPUTE  /  04', 2.05, 0.23, [-8.8, 1.94, 0], half, '#e8f4ff', 0, true);
  const gridMat = metal(0x2e4754, 0.25, 0.68);
  for (let i = -24; i <= 24; i++) {
    b.box(i * 1.55, -1.93, 0, 0.015, 0.013, 72, gridMat);
    b.box(0, -1.93, i * 1.55, 72, 0.014, 0.015, gridMat);
  }
  b.flush();
  const leds = glints(root, lamps, pixels, 1.22);
  const coldFlow = stream(root, pipeL, {
    r: 0.071,
    loops: 3,
    soft: true,
    color: 0x1caaff,
    sides: 9,
  });
  const heatFlow = stream(root, pipeR, {
    r: 0.071,
    loops: 3,
    soft: true,
    color: 0xff7029,
    sides: 9,
  });
  const signals = stream(root, web, { color: 0x7efddb, loops: 5, r: 0.011, steps: 10 });
  mergePipes(root, cables, 0.036, metal(0x1e2936, 0.23, 0.53), 6);
  const volume = flowVolume(ctx, mount(root));
  const hitboxes = Array.from({ length: 32 }, (_, i) => {
    const [x, , z] = position(i);
    return new T.Box3(new T.Vector3(x - 0.85, 0, z - 0.83), new T.Vector3(x + 0.85, 4.6, z + 0.83));
  });
  function pick(ray) {
    const pt = new T.Vector3();
    let dist = Infinity,
      rack;
    hitboxes.forEach((box, i) => {
      if (ray.ray.intersectBox(box, pt)) {
        const d = pt.distanceTo(ray.ray.origin);
        if (d < dist) {
          rack = i;
          dist = d;
        }
      }
    });
    if (rack !== undefined) return 'rack:' + rack;
  }
  return {
    root,
    pick,
    frame(s, m) {
      canopy.visible = s.view === 1;
      const [x, , z] = position(s.rack);
      outline.position.set(x, 0, z);
      clock.value = s.t;
      volume(s, m);
      coldFlow.seek(s.t * 0.00083 * s.flow, 0.74 + s.flow / 260);
      heatFlow.seek(s.t * 0.00079 * s.flow, 0.67 + m.active.junction / 139);
      signals.seek(s.t * 0.0013 * m.used, 0.8 + m.used / 91);
      leds.material.uniforms.power.value = 0.57 + 0.085 * Math.sin(s.t * 4.2);
    },
  };
}

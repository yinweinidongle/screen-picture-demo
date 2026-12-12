/* SPDX-License-Identifier: MIT */
import { T, lit, metal, mount, mesh, glints, spine, join } from '../../shared/prism/objects.js';
import { cable, vehicles, deck, locate, towers } from './loads.js';
function signal(mat, u, kind = 0) {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader =
      `uniform float scaleMode,air,clockTime,modeN,traffic;
   varying float crossing;
   ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 location=position;
      #ifdef USE_INSTANCING
       location=(instanceMatrix*vec4(position,1.)).xyz;
      #endif
      crossing=location.x;
      float a=(crossing+58.)*.027082696;
      float f=clockTime*6.283185*(.192+.04*modeN);
      float sway=sin(a*(modeN+1.))*cos(f)*air*.0173+.082*sin(a)*sin(2.*f)*traffic/60.;
      float offset=sway*scaleMode*(1.-step(58.,abs(crossing)));
      ${kind === 1 ? 'offset*=1.-smoothstep(7.24,18.,location.y);' : ''}
      #ifdef USE_INSTANCING
        transformed+=vec3(0.,offset,0.)*mat3(instanceMatrix)/max(vec3(.00001),vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
      #else
        transformed.y+=offset;
      #endif
   `,
      );
    shader.fragmentShader =
      `uniform float traffic,air,heat;
    varying float crossing;
   ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float f=.108+.63*(traffic/120.)*(.52+.48*pow(min(1.,abs(crossing)/58.),1.44))+air/113.;
     vec3 low=mix(vec3(.015,.195,.95),vec3(.03,1.06,.59),smoothstep(.04,.43,f));
     vec3 high=mix(vec3(1.66,.88,.021),vec3(2.46,.049,.014),smoothstep(.65,1.,f));
     vec3 tint=mix(low,high,smoothstep(.44,.71,f));
     outgoingLight=mix(outgoingLight,tint*(.68+.68*outgoingLight),heat);
     #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'crossing' + kind;
  return mat;
}
export function bridge(ctx, u) {
  const { scene } = ctx;
  const tower = mount(scene);
  const orange = metal(0xcd4927, 0.46, 0.38),
    bright = metal(0xf56b35, 0.29, 0.46),
    shadow = metal(0x873f2f, 0.32, 0.4);
  const concrete = metal(0x98a4a5, 0.06, 0.89),
    black = metal(0x27353c, 0.4, 0.44);
  const wire = signal(metal(0xffb678, 0.64, 0.34), u, 1);
  const amber = lit(0xffce75, 2.1),
    red = lit(0xff2b08, 1.71);
  const light = [],
    f = ctx.fabric.batch(tower, true);
  for (const side of [-1, 1]) {
    const x = side * towers;
    for (const a of [-1, 1]) {
      const z = a * 2.51;
      for (let i = 0; i < 5; i++) {
        const span = 1.76 - i * 0.156;
        f.box(x, 4.06 + i * 5.472, z, span, 5.51, 1.04, orange);
        for (const k of [-1, 1]) {
          f.box(x + k * span * 0.42, 4.06 + i * 5.472, z, 0.16, 5.63, 1.29, bright);
          f.box(x, 4.06 + i * 5.472, z + k * 0.523, span * 0.47, 5.21, 0.048, shadow);
        }
        f.box(x, 6.72 + i * 5.472, z, span + 0.12, 0.19, 1.28, bright);
      }
      f.box(x, 29.05, z, 0.81, 0.62, 1.08, shadow);
      f.disc(x, 29.64, z, 0.061, 0.76, black, 8);
      f.disc(x, 30.04, z, 0.097, 0.174, red, 8);
      light.push([x, 30.09, z, 3.26, 0xff3322]);
      f.box(x, 1.25, z, 3.1, 3.36, 2.04, concrete);
      for (const j of [-1, 1]) f.disc(x + j * 1.51, 1.25, z, 1.02, 3.36, concrete, 20);
    }
    for (const [i, h] of [2.9, 6.41, 11.87, 17.29, 22.76, 27.84].entries()) {
      f.box(x, h, 0, 1.12, 0.674, 5.49, orange);
      for (const k of [-1, 1]) {
        f.box(x, h + k * 0.314, 0, 1.27, 0.1, 5.31, bright);
        f.box(x + 0.59 * k, h - 0.3, 0, 0.03, 0.048, 4.44, amber);
        if (i === 2 || i === 4)
          f.beam([x, h + 0.22, -2 * k], [x, h + 5.11, 2 * k], 0.39, orange, 0.35);
      }
    }
    for (let j = 0; j < 6; j++) {
      const z = side * (71 + j * 11.95);
      f.box(z, 3.24, 0, 1.44, 6.72, 1.39, concrete);
      f.box(z, 6.21, 0, 2.23, 0.51, 4.33, concrete);
    }
    f.box(110 * side, 3.43, 0, 6.14, 8.97, 6.41, concrete);
    for (const k of [-1, 1])
      f.box(110 * side, 8.08, 2.41 * k, 4.42, 1.68, 1.34, shadow, 0, 0, -0.244 * side);
  }
  f.flush();
  const asphalt = signal(metal(0x3b4751, 0.04, 0.91), u),
    steel = signal(metal(0xac4933, 0.41, 0.42), u);
  const deckGroup = mount(scene);
  const b = ctx.fabric.batch(deckGroup, false);
  for (let i = -66; i <= 66; i++) {
    const x = i * 2;
    b.box(x, deck - 0.164, 0, 2, 0.31, 4.2, asphalt);
    b.box(x, deck + 0.052, 0, 2, 0.11, 0.11, steel);
    for (const a of [-1, 1]) {
      b.box(x, deck - 0.37, a * 2.04, 2, 0.76, 0.172, steel);
      b.box(x, deck + 0.139, a * 1.93, 2, 0.28, 0.097, concrete);
      for (const k of [1, 2, 3])
        b.box(x, deck + 0.004, a * (k * 0.593 + 0.04), k === 3 ? 2 : 0.94, 0.014, 0.028, 0xd1e6e8);
      b.beam(
        [x - 0.986, deck - 0.88, a * 2.117],
        [x + 0.986, deck - 0.064, a * 2.117],
        0.079,
        steel,
      );
      b.box(x, deck - 0.89, a * 2.09, 2, 0.099, 0.128, steel);
    }
    if (i % 3 === 0) {
      b.disc(x, deck + 0.67, 0.0, 0.031, 1.34, black, 6);
      for (const a of [-1, 1]) {
        b.pipe([x, deck + 1.32, 0], [x, deck + 1.53, a * 0.54], 0.027, black, 6);
        b.box(x, deck + 1.52, 0.554 * a, 0.12, 0.041, 0.186, amber);
        light.push([x, deck + 1.5, a * 0.55, 1.48, 0xffb454]);
      }
    }
  }
  for (const z of [-2.265, 2.265]) {
    const curves = [];
    for (const [x0, x1] of [
      [-112, -58],
      [-58, 58],
      [58, 112],
    ]) {
      const points = Array.from({ length: 81 }, (_, i) => {
        const x = x0 + ((x1 - x0) * i) / 80;
        return [x, cable(x), z];
      });
      curves.push(spine(points, 150, 12, 0.117));
    }
    mesh(scene, join(curves), wire);
    for (let x = -105; x <= 105; x += 2.5) {
      const y = cable(x);
      if (Math.abs(Math.abs(x) - 58) < 1) continue;
      b.disc(x, (y + deck) / 2, z, 0.034, y - deck, wire, 7);
      b.box(x, y, z, 0.09, 0.285, 0.279, steel);
      light.push([x, y + 0.159, z, 1.06, 0x9cf5ff]);
    }
  }
  const pieces = b.flush();
  for (const piece of pieces)
    if (![steel, asphalt, wire].includes(piece.material)) {
      piece.material = signal(piece.material.clone(), u);
    }

  const sparkle = glints(scene, light, ctx.pixels);
  return { tower, deckGroup, sparkle, pieces };
}
export function traffic(ctx) {
  const cube = new T.BoxGeometry();
  const paint = metal(0xffffff, 0.31, 0.38),
    lamp = lit(0xffdc96, 2.75);
  const cars = new T.InstancedMesh(cube, paint, vehicles.length * 5);
  const sparks = new T.InstancedMesh(cube, lamp, vehicles.length * 2);
  cars.frustumCulled = sparks.frustumCulled = false;
  ctx.scene.add(cars, sparks);
  const obj = new T.Object3D(),
    palette = [0xeef4f9, 0x385d7c, 0x4e5357, 0xbf5030, 0xbdc0c3, 0xa2b6bd];
  for (const [i, v] of vehicles.entries()) {
    const color = palette[Math.floor(v.paint * palette.length)];
    for (const [j, c] of [
      color,
      0x243448,
      v.heavy ? 0xedeeef : color,
      0x212733,
      0x212733,
    ].entries())
      cars.setColorAt(5 * i + j, new T.Color(c));
  }
  const place = (target, i, x, y, z, w, h, d) => {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    target.setMatrixAt(i, obj.matrix);
  };
  return (s) => {
    for (let i = 0; i < s.traffic; i++) {
      const v = vehicles[i],
        x = locate(v, s.t),
        z = (0.323 + 0.594 * (2 - v.lane)) * v.sign;
      const j = i * 5,
        L = v.heavy ? 0.97 : 0.48,
        W = v.heavy ? 0.222 : 0.184,
        y = deck + 0.022;
      place(cars, j, x, y + 0.063, z, L, 0.098, W);
      place(
        cars,
        j + 1,
        x + v.sign * (v.heavy ? 0.31 : 0.024),
        y + 0.14,
        z,
        0.25,
        v.heavy ? 0.197 : 0.07,
        W * 0.88,
      );
      place(
        cars,
        j + 2,
        x - v.sign * L * 0.113,
        y + (v.heavy ? 0.196 : 0.176),
        z,
        v.heavy ? 0.697 : 0.191,
        v.heavy ? 0.255 : 0.031,
        W * 0.917,
      );
      for (let k = 0; k < 2; k++) {
        place(cars, j + 3 + k, x + (k - 0.5) * L * 0.63, y + 0.046, z, 0.087, 0.081, W + 0.009);
        place(
          sparks,
          2 * i + k,
          x + 0.51 * L * v.sign,
          y + 0.088,
          z + (k - 0.5) * W * 0.69,
          0.011,
          0.028,
          0.056,
        );
      }
    }
    cars.count = s.traffic * 5;
    sparks.count = s.traffic * 2;
    cars.instanceMatrix.needsUpdate = sparks.instanceMatrix.needsUpdate = true;
    cars.visible = sparks.visible = s.view !== 4;
  };
}

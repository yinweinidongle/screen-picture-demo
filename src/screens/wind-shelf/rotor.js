/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import {
  batchMotion,
  mount,
  metal,
  contour,
  lathe,
  glints,
  sign,
} from '../../shared/voyage/fabric.js';
import { units, radius } from './forecast.js';
import { tau, deg, angle, mix } from '../../shared/voyage/math.js';
const white = 0xf7f8f4,
  steel = 0xb4bfc0,
  yellow = 0xeaa120;
function blade(hi) {
  const radial = hi ? 48 : 18,
    segments = hi ? 23 : 9;
  const sections = Array.from({ length: radial + 1 }, (_, i) => {
    const t = i / radial;
    const twist = deg(21 * (1 - t) ** 2 - 0.96);
    const width =
      0.057 + Math.sqrt(1 - t) * (0.83 + 7.81 * t ** 0.56 * (1 - t) ** 1.94 + 1.04 * (1 - t) ** 3);
    const thickness = 0.122 + 0.84 * (1 - t) ** 9;
    const sway = 0.65 * Math.sin(4.37 * t) - 1.12 * t ** 4;
    return Array.from({ length: segments }, (_, j) => {
      const u = (tau * j) / segments;
      const x = (0.5 + 0.023 * Math.sin(u)) * width * Math.cos(u);
      const z = Math.sin(u) * width * thickness * (0.44 + 0.165 * Math.cos(u));
      return [
        sway + x * Math.cos(twist) - z * Math.sin(twist),
        1.54 + (radius - 1.54) * t,
        0.46 + z * Math.cos(twist) + x * Math.sin(twist) + 1.33 * t ** 3,
      ];
    });
  });
  return contour(sections);
}
export function fleet(ctx, s) {
  const root = mount(ctx.scene),
    b = ctx.fabric.batch(root),
    coupling = 0x9aacb8;
  const hi = blade(true),
    low = blade(false);
  const tower = lathe(
    [
      [2.36, -33],
      [2.36, 2],
      [2.23, 6],
      [1.65, 37],
      [1.24, 55],
    ],
    34,
  );
  const shell = metal(white, 0.19, 0.33, { side: T.DoubleSide });
  shell.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float radial;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n radial=position.y;',
      );
    shader.fragmentShader =
      'varying float radial;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
    float accent=step(37.9,radial)+step(35.8,radial)*(1.-step(36.64,radial));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.063,.023),accent);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.74,.75),1.-step(2.44,radial));`,
      );
  };
  const markers = [];
  const poleMat = metal(white, 0.13, 0.41, { side: T.DoubleSide });
  const fairing = lathe(
    [
      [0.018, 1.64],
      [0.54, 1.44],
      [1.22, 0.97],
      [1.64, 0.27],
      [1.77, -0.51],
      [1.72, -1.38],
      [0.13, -1.41],
    ].reverse(),
    38,
  );
  const nacelles = [],
    spinners = [];
  const machines = units.map(({ x, z, name }, i) => {
    b.custom(tower, x, 0, z, 1, 1, 1, poleMat);
    b.disc(x, 1.35, z, 2.45, 12.55, yellow, 32);
    b.disc(x, 6.61, z, 3.49, 0.73, steel, 30);
    b.hoop(x, 8.12, z, 3.34, 0.073, yellow, Math.PI / 2, 0, 0, 30);
    b.hoop(x, 7.59, z, 3.34, 0.066, yellow, Math.PI / 2, 0, 0, 30);
    b.disc(x, 7.63, z, 2.31, 0.37, 0x404857, 28);
    for (let j = 0; j < 17; j++) {
      const a = (tau * j) / 17;
      b.disc(x + 3.35 * Math.cos(a), 7.48, z + 3.35 * Math.sin(a), 0.064, 1.39, yellow, 6);
    }
    for (const d of [-1, 1]) {
      b.disc(x + 0.63 * d, 3.85, z + 2.65, 0.12, 9.59, steel, 8);
      b.disc(x + d * 1.32, 1.91, z + 2.33, 0.24, 7.75, 0x353e43, 9);
    }
    for (let r = 0; r < 14; r++) b.box(x, 0.39 + r * 0.528, z + 2.59, 1.26, 0.114, 0.21, 0x59696d);
    for (const y of [10, 24, 39, 51]) b.disc(x, y, z, 2.27 - (y - 6) * 0.019, 0.088, 0xabb9bd, 26);
    markers.push([x, 60, z, 10, 0xff3622]);
    const head = mount(root, x, 55.1, z),
      parts = ctx.fabric.batch(head);
    parts.round(0, 0.83, -2.47, 4, 3.73, 8.52, 0.71, white, 0, 0, 0, 2);
    parts.round(0, -0.57, -2.28, 4.11, 1.08, 8.29, 0.27, 0xdadfdc);
    parts.disc(0, 0.88, 1.79, 1.59, 1.18, 0x475d6c, 24, Math.PI / 2);
    parts.disc(0, 0.88, 2.27, 1.61, 0.24, 0xf1f6f4, 34, Math.PI / 2);
    parts.box(0, 1.08, -5.12, 4.07, 1.72, 2.03, 0x89989b);
    for (let j = 0; j < 6; j++) parts.box(0, 0.44 + j * 0.24, -5.12, 4.12, 0.116, 1.96, 0x40515a);
    parts.box(0, 1.42, -2.11, 4.02, 0.41, 2.81, 0x228fad);
    parts.disc(0, 3.49, -4.1, 0.102, 1.71, 0x384652, 8);
    parts.box(0, 4.42, -4.1, 1.98, 0.18, 0.39, white);
    parts.round(0, 2.689, -1.27, 2.24, 0.53, 2.22, 0.14, white);
    nacelles.push(...parts.flush());
    if (i === 2) {
      for (const d of [-1, 1])
        sign(head, 'A E R A', 2.62, 0.58, [d * 2.015, 0.78, -1.79], (d * Math.PI) / 2, '#1c4969');
    }
    const hub = mount(head, 0, 0.88, 3.75);
    const nose = ctx.fabric.batch(hub);
    nose.custom(fairing, 0, 0, 0, 1, 1, 1, white, Math.PI / 2);
    nose.disc(0, 0, -0.77, 1.79, 0.24, 0x5ab4ca, 32, Math.PI / 2);
    for (let k = 0; k < 3; k++) {
      const a = (tau * k) / 3;
      nose.disc(-1.78 * Math.sin(a), 1.78 * Math.cos(a), 0.46, 1.014, 0.93, coupling, 22, 0, 0, a);
    }
    spinners.push(...nose.flush());
    const rotor = new T.InstancedMesh(low, shell, 3);
    const matrix = new T.Matrix4();
    for (let j = 0; j < 3; j++) rotor.setMatrixAt(j, matrix.makeRotationZ((tau * j) / 3));
    rotor.castShadow = true;
    rotor.receiveShadow = true;
    hub.add(rotor);
    return { head, hub, rotor, spin: i * 1.156 + 0.137, yaw: deg(s.direction), rate: null };
  });
  b.flush();
  const yawParts = batchMotion(root, nacelles, 16);
  const hubParts = batchMotion(root, spinners, 16);
  let firstYaw = true;
  const wash = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, amount: { value: 1 }, dark: { value: 0 } },
    vertexShader: `varying vec2 local;uniform float time;
     void main(){
       local=position.xy;
       vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
       p.y+=.36*sin(dot(p.xz,vec2(.164,.06))-1.31*time+.6)+.12;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
    fragmentShader: `varying vec2 local;uniform float time,amount,dark;
    void main(){
     float r=length(local)-2.44;
     float n=sin(.76*time+local.x*4.)*cos(local.y*6.-time*.95)+sin(local.y*2.1+time*3.);
     float a=exp(-r*.82)*smoothstep(-.75,.94,n+.41);
     a+=.17*(.4+.6*sin(4.31*r-2.9*time+n))*exp(-.35*r);
     gl_FragColor=vec4(vec3(.65,.79,.83)*(1.-dark*.86),min(.92,a*amount));
    }`,
  });
  const froth = new T.InstancedMesh(new T.RingGeometry(2.41, 9.03, 32, 7), wash, units.length);
  for (const [i, u] of units.entries())
    froth.setMatrixAt(i, new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(u.x, 0, u.z));
  root.add(froth);
  const lights = glints(root, markers, ctx.pixels, 0.84);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let last = s.t;
  return {
    root,
    machines,
    update(s, m, dt, n) {
      let moving = false,
        yawChanged = firstYaw;
      firstYaw = false;
      froth.visible = s.view !== 3;
      wash.uniforms.time.value = s.t;
      wash.uniforms.amount.value = 0.47 + 0.051 * m.gust;
      wash.uniforms.dark.value = n;
      for (const [i, unit] of machines.entries()) {
        const f = m.machines[i],
          diff = angle(unit.yaw, m.angle) - unit.yaw;
        const advance =
          reduced.matches || Math.abs(diff) < 0.0005 ? diff : diff * (1 - Math.exp(-2.11 * dt));
        if (advance !== 0) yawChanged = true;
        unit.yaw += advance;
        if (Math.abs(diff - advance) > 0.0001) moving = true;
        unit.head.rotation.y = unit.yaw;
        const speed = (f.rpm * tau) / 60;
        unit.rate = unit.rate == null ? speed : mix(unit.rate, speed, 1 - Math.exp(-dt * 0.91));
        unit.spin += (s.t - last) * unit.rate;
        unit.hub.rotation.z = -unit.spin;
        unit.rotor.geometry = i === s.selected ? hi : low;
      }
      if (yawChanged) yawParts();
      hubParts();
      lights.material.uniforms.power.value =
        (0.45 + n) * (0.23 + 1.7 * Math.max(0, Math.sin(s.t * 3.32)) ** 11);
      last = s.t;
      return moving;
    },
  };
}

/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, metal, lit, glints, sign, V, lathe } from '../../shared/voyage/fabric.js';
import { mergePipes } from '../../shared/voyage/current.js';
import { tau } from '../../shared/voyage/math.js';
const half = tau * 0.25;
const brass = metal(0xffa405, 0.24, 0.39);
const tire = 0x14202a,
  tin = metal(0x9da9ad, 0.87, 0.24),
  white = metal(0xe3e1d9, 0.26, 0.31);
const charcoal = metal(0x263a45, 0.49, 0.48),
  orange = 0xe67524;
function glass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 v,n;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `varying vec3 v,n;
 void main(){
  vec3 N=normalize(n),V=normalize(v);
  float f=pow(1.-max(0.,dot(N,V)),2.);
  vec3 ray=reflect(-V,N);
  float arc=exp(-abs(ray.y-.53)*22.)*smoothstep(-.64,.7,ray.z);
  float shine=pow(max(0.,dot(ray,normalize(vec3(.36,.68,.63)))),39.);
  vec3 blue=mix(vec3(.003,.054,.11),vec3(.11,.66,.85),f);
  blue+=pow(max(0.,ray.y),4.)*vec3(.31,.51,.77)+vec3(.28,.34,.36)*arc+shine*.61;
  gl_FragColor=vec4(blue,.53+.40*f);
 }`,
  });
}
function beam(ctx, root, side) {
  const lamp = new T.SpotLight(0xa1f4ff, 248, 25, 0.35, 0.51, 1.25);
  const start = [2.88, -0.38, side * 0.94],
    end = [13, -5, side * 0.55 - 2];
  lamp.position.set(...start);
  lamp.target.position.set(...end);
  root.add(lamp, lamp.target);
  const mat = new T.ShaderMaterial({
    uniforms: { power: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.FrontSide,
    vertexShader: `varying vec3 p,dir;void main(){p=position;dir=p-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p,dir;uniform float power;
    void main(){
      vec3 look=normalize(dir);
      float halo=0.;
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float stride=max(.032,(p.y+8.67)*.051);
      for(int i=0;i<16;i++){
        vec3 q=p+look*(float(i)+noise)*stride;
        float d=q.y+8.;
        float radial=length(q.xz)/max(.01,.1+.294*d);
        float scattering=(1.-smoothstep(.08,.97,radial))*smoothstep(0.,.28,d);
        halo+=scattering*exp(-.32*max(.0,d))*stride/max(.6,d*.49);
      }
      gl_FragColor=vec4(vec3(.34,.81,1.)*power*halo*.44,1.);
    }`,
  });
  const cone = mesh(root, new T.CylinderGeometry(4.92, 0.1, 16, 52, 1, true), mat, 0, 0, 0, false);
  const dir = V(end).sub(V(start)).normalize();
  cone.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
  cone.position.copy(V(start)).addScaledVector(dir, 8);
  return (f) => {
    lamp.intensity = 241 * f;
    mat.uniforms.power.value = f;
    cone.visible = f > 0.01;
  };
}
function arm(ctx, root, z) {
  const base = mount(root, 2.11, -0.74, z);
  const a = ctx.fabric.batch(base),
    elbow = mount(base, 0.75, -0.78, 0),
    b = ctx.fabric.batch(elbow),
    hand = mount(elbow, 0.91, 0, 0),
    d = ctx.fabric.batch(hand);
  a.pipe([0, 0, 0], [0.75, -0.78, 0], 0.108, brass);
  a.pipe([-0.04, -0.18, 0], [0.45, -0.74, 0], 0.057, tin);
  a.disc(0, 0, 0, 0.21, 0.41, charcoal, 18, half);
  b.disc(0, 0, 0, 0.168, 0.34, charcoal, 16, half);
  b.pipe([0, 0, 0], [0.93, 0, 0], 0.085, tin);
  b.pipe([0, 0, 0], [0.47, 0, 0], 0.119, brass);
  d.disc(0, 0, 0, 0.11, 0.27, tire, 14, half);
  for (const q of [-1, 1]) {
    d.beam([0, 0, 0], [0.21, q * 0.139, 0], 0.061, white);
    d.beam([0.21, q * 0.139, 0], [0.42, q * 0.081, 0], 0.049, tin);
  }
  a.flush();
  b.flush();
  d.flush();
  return (time) => {
    base.rotation.z = 0.06 + Math.sin(time * 0.49 + z) * 0.13;
    elbow.rotation.z = Math.sin(time * 0.63 + z) * 0.21 - 0.24;
    hand.rotation.z = Math.sin(time * 0.91 + z) * 0.39;
  };
}
export function vehicle(ctx) {
  const { scene, fabric, pixels } = ctx;
  const root = mount(scene),
    b = fabric.batch(root),
    lamps = [],
    rotors = [],
    cables = [];
  const lens = glass(),
    blink = lit(0x5ff4ff, 2.07),
    beamBulb = lit(0xd3fbff, 5.25);
  // The pressure cylinder is nested inside a separate buoyancy fairing.
  const profile = [
    [0.03, -3.52],
    [0.41, -3.36],
    [0.824, -2.95],
    [1.01, -2.24],
    [1.08, -1.6],
    [1.08, 0.59],
    [1.03, 1.24],
    [0.86, 1.7],
    [0.2, 1.83],
    [0.01, 1.84],
  ];
  const cowling = mesh(root, lathe(profile, 72), brass, 0, 0.15, 0);
  cowling.rotation.z = -half;
  b.ball(1.32, 0.03, 0, 0.94, 1.21, 1.23, white, 44);
  b.ball(1.41, 0.02, 0, 0.812, 1.08, 1.39, charcoal, 44);
  // Acrylic viewport with metal retaining rings, rubber collar and flush bolts.
  const dome = mesh(
    root,
    new T.SphereGeometry(1.055, 54, 36, 0, Math.PI),
    lens,
    2.18,
    0.2,
    0,
    false,
  );
  dome.rotation.y = half;
  for (const [x, rad, t, mat] of [
    [2.07, 1.025, 0.15, white],
    [2.21, 1.041, 0.108, tin],
    [2.29, 1.026, 0.037, charcoal],
  ])
    b.hoop(x, 0.2, 0, rad, t, mat, 0, half, 0, 56);
  for (let i = 0; i < 30; i++) {
    const a = (tau * i) / 30;
    b.disc(
      2.293,
      0.2 + 1.044 * Math.cos(a),
      1.044 * Math.sin(a),
      0.035,
      0.071,
      tire,
      6,
      0,
      0,
      half,
    );
  }
  b.disc(2.19, 0.2, 0, 0.99, 0.075, 0x04111f, 44, 0, 0, half);
  b.box(2.32, -0.19, 0, 0.63, 0.12, 1.45, charcoal);
  for (let i = -1; i <= 1; i++) {
    b.box(2.448, -0.013, i * 0.41, 0.098, 0.28, 0.38, 0x101a28, 0, 0, 0.19);
    b.box(
      2.496,
      -0.009,
      i * 0.41,
      0.017,
      0.226,
      0.34,
      i === 0 ? lit(0x295f8b) : lit(0x13a9d8, 0.74),
      0,
      0,
      0.19,
    );
    for (let j = 0; j < 4; j++)
      b.box(2.721, -0.119, i * 0.41 + j * 0.079 - 0.121, 0.087, 0.024, 0.032, blink);
  }
  b.box(0.24, 1.25, 0, 1.86, 0.32, 0.83, brass);
  b.round(0.23, 1.55, 0, 1.08, 0.51, 0.72, 0.22, white, 0, 0, 0, 3);
  b.disc(-0.61, 1.82, 0, 0.098, 1.45, tin, 14);
  b.disc(-0.61, 2.41, 0, 0.173, 0.29, charcoal, 16);
  b.disc(-0.61, 2.62, 0, 0.104, 0.17, lit(0xffb856, 4), 16);
  lamps.push([-0.61, 2.7, 0, 1.47, 0xff7928]);
  for (let i = -3; i <= 3; i++)
    b.hoop(-1.55 + i * 0.294, 0.15, 0, 1.077, 0.016, i % 3 === 0 ? tin : 0xb35115, 0, half);
  b.hoop(0.35, 0.15, 0, 1.092, 0.052, charcoal, 0, half);
  b.hoop(0.52, 0.15, 0, 1.092, 0.036, white, 0, half);
  for (const side of [-1, 1]) {
    const z = 1.36 * side;
    b.pipe([-2.68, -0.17, z], [1.44, -0.17, z], 0.29, white, 26);
    for (const x of [-2.68, 1.44]) b.ball(x, -0.17, z, 0.32, 0.29, 0.29, brass, 22);
    for (const x of [-2.34, -1.2, 0.17, 1.13])
      b.pipe([x - 0.06, -0.17, z], [x + 0.06, -0.17, z], 0.334, charcoal, 22);
    b.box(-0.61, -0.53, z, 4.67, 0.152, 0.192, tin);
    for (const x of [-2.56, -0.65, 1.43]) {
      b.beam([x, -1.28, side * 0.96], [x, -0.33, z], 0.118, tin);
      b.beam([x, -1.28, side * 0.96], [x + 1.22, -0.37, z], 0.071, white);
    }
    const foot = side * 0.97;
    b.round(-0.06, -1.35, foot, 5.85, 0.2, 0.23, 0.095, 0x1c2c37);
    b.pipe([-2.85, -1.29, foot], [2.53, -1.29, foot], 0.068, tin);
    b.pipe([2.53, -1.29, foot], [2.91, -1.1, foot], 0.081, tin);
    b.pipe(
      [-2.08, -0.88, side * 0.62],
      [0.94, -0.88, side * 0.62],
      0.29,
      metal(0x677a86, 0.7, 0.23),
      26,
    );
    for (let j = 0; j < 4; j++) {
      cables.push([
        [-2.07 + j * 0.052, 0.38, side * 0.77],
        [-1.5 + j * 0.08, 0.36, z],
        [-0.63, 0.212, z],
        [0.926, 0.64, z * 0.79],
        [1.46, 0.06, z],
      ]);
    }
    // Independent ducted thrust units.
    const tp = mount(root, -2.73, 0.48, side * 1.19);
    const rotor = mount(tp, -0.12, 0, 0);
    rotors.push(rotor);
    const blades = fabric.batch(rotor);
    const sleeve = fabric.batch(tp);
    for (let j = -3; j <= 3; j++)
      sleeve.hoop(j * 0.068, 0, 0, 0.512, 0.062, Math.abs(j) === 3 ? tin : charcoal, 0, half);
    sleeve.disc(-0.21, 0, 0, 0.114, 0.55, white, 18, 0, 0, half);
    for (let i = 0; i < 8; i++) {
      blades.box(
        0,
        0.25 * Math.cos((i * tau) / 8),
        0.25 * Math.sin((i * tau) / 8),
        0.095,
        0.41,
        0.14,
        tin,
        (i * tau) / 8,
        0.19,
        0,
      );
    }
    sleeve.flush();
    blades.flush();
    b.pipe([1.86, -0.38, side * 0.94], [2.68, -0.38, side * 0.94], 0.224, 0x111d26, 24);
    b.disc(2.708, -0.38, side * 0.94, 0.24, 0.152, tin, 24, 0, 0, half);
    b.disc(2.797, -0.38, side * 0.94, 0.171, 0.07, beamBulb, 28, 0, 0, half);
    lamps.push([2.93, -0.38, side * 0.94, 2.2, 0x7ae9ff]);
    b.hoop(1.17, 0.491, side * 1.393, 0.37, 0.089, tin, 0, side * 0.08);
    b.disc(1.17, 0.491, side * 1.395, 0.334, 0.08, metal(0x09273c, 0.47, 0.08), 28, half);
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      b.ball(
        1.17 + 0.373 * Math.cos(a),
        0.491 + 0.373 * Math.sin(a),
        side * 1.476,
        0.021,
        0.021,
        0.027,
        0x242f39,
        8,
      );
    }
    sign(
      root,
      'ABYSS    07',
      1.68,
      0.32,
      [-0.72, 0.68, side * 0.977],
      side > 0 ? 0 : Math.PI,
      '#1a2030',
      -0.49 * side,
    );
    b.box(1.02, 1.19, side * 0.54, 0.44, 0.15, 0.063, blink);
    lamps.push([1, 1.24, side * 0.57, 0.75, 0x2deaff]);
  }

  b.flush();
  mergePipes(root, cables, 0.036, metal(0x142637, 0.4, 0.4));
  const left = arm(ctx, root, 0.47),
    right = arm(ctx, root, -0.47);
  const lights = glints(root, lamps, pixels, 1.44);
  const leftBeam = beam(ctx, root, 1),
    rightBeam = beam(ctx, root, -1);
  const floodlight = new T.PointLight(0x71d6ff, 12, 6);
  floodlight.position.set(1.75, 1.33, 2.34);
  root.add(floodlight);
  return {
    root,
    frame(s, m, power) {
      root.position.set(m.x, m.y, m.z);
      root.rotation.set(
        0.046 * Math.cos(s.t * 0.48),
        0.043 * Math.sin(s.t * 0.29) + 0.106,
        0.03 * Math.sin(s.t * 0.496),
        'YXZ',
      );
      root.rotation.y += 0.126 * Math.cos(s.t * 0.186);
      for (const [i, rotor] of rotors.entries()) rotor.rotation.x = s.t * (i === 0 ? 5 : -5);
      const f = power * (m.surface ? 0.16 : 1);
      lights.material.uniforms.power.value = 0.57 + f * 1.14;
      beamBulb.color.setHex(0xd3fbff).multiplyScalar(f * 4 + 0.09);
      leftBeam(f);
      rightBeam(f);
      floodlight.intensity = 5 + f * 5;
      left(s.t);
      right(s.t);
    },
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  sin,
  cos,
  seed,
  shape,
  shade,
  pass,
  coords,
  color,
  metal,
  mesh,
  join,
  trace,
  uniforms,
  orbit,
  sceneQuad,
  mount,
  studio,
  lit,
  clamp,
  randomField,
  mistTexture,
  currents,
  attr,
  veil,
} from '../../shared/frontier/world.js';
import { layers, wells, lift, hill } from './strata.js';
const groundHeight = randomField(5, 278);
const extentX = 6.54,
  minZ = -3.77,
  maxZ = 3.77;
function surface(k, x, z) {
  const f = lift(x, z);
  if (k === 0) return 1.94 + hill(x, z) * 0.74 + 0.115 * groundHeight(x * 1.16, z * 1.16);
  if (k === 1) return 1.46 + 0.34 * f;
  if (k === 2) return 0.34 + f;
  if (k === 3) return -0.52 + f;
  if (k === 4) return -1.88 + f;
  return -3.24;
}
const rock = `
 varying float core,edge;varying vec3 wp,n;varying vec2 st;
 uniform float focus,slot,opacity;
 uniform vec3 tint;
 uniform sampler2D grit;
 float f(vec2 p){return texture2D(grit,p*.00390625).r;}
 void main(){
 vec2 a=vec2(wp.x+wp.z,wp.y);
 vec2 s=vec2(a.x,core*1.37);
 float q=f(s*vec2(2.,5.))*.43+f(wp.xz)*.34+f(s*vec2(4.,31.))*.22;
 float v=core+.034*q+.011*cos(2.5*a.x);
 float grain=f(wp.xz*64.+wp.y*34.);
 float fleck=f(a*vec2(152.,191.));
 float strata=f(vec2(a.x*.19,73.*v));
 float detail=f(vec2(a.x*.92,135.*v));
 float stratum=sin(v*102.+1.54*q);
 vec3 body=tint*(.45+.71*strata+.26*detail+.35*grain+.38*fleck+.12*stratum);
 float mask=1.-smoothstep(.10,.18,abs(fract(v*5.+q*.42)-.5));
 body*=1.-mask*.36;
 body=mix(body,vec3(.13,.084,.041),smoothstep(.81,.985,q)*.45);
 if(slot<.5){
  vec3 grass=mix(vec3(.048,.094,.033),vec3(.37,.344,.136),.53*grain+.47*f(wp.xz*1.6));
  vec3 soil=mix(vec3(.047,.025,.019),vec3(.28,.14,.066),grain);
  body=mix(soil,grass,smoothstep(.77,1.,core));
  float dirt=1.-smoothstep(.14,.2,abs(wp.z+.6*cos(.84*wp.x)+.53));
  body=mix(body,vec3(.47,.32,.16),dirt*step(.999,core));
 }
 vec3 normal=normalize(n);
 float facing=.35+.64*abs(dot(normal,normalize(vec3(-.51,.87,.38))));
 float occlusion=smoothstep(.0,.11,core)*.34+.66;
 float lit=focus<.5||abs(slot-focus)<.5?1.:.59;
 vec3 albedo=body*facing*lit*occlusion;
 albedo+=vec3(.009,.02,.03)*(.4+grain);
 gl_FragColor=vec4(albedo,opacity);
 }`;
function smoothCut(v) {
  const x = clamp((v - 0.48) / 0.45);
  return x * x * (3 - 2 * x);
}
function shelf(ctx, uniform, k) {
  const band = mount(ctx.scene);
  const half = extentX,
    d = 2 * maxZ;
  const surfaces = [
    [96, 43, (a, b) => [-half + half * 2 * a, maxZ - d * b, 1]],
    [96, 31, (a, b) => [-half + half * 2 * a, minZ + d * b, 0]],
    ...[-1, 1].flatMap((s) => [
      [96, 5, (a, b) => [s * half * (2 * a - 1), s * maxZ, b]],
      [48, 5, (a, b) => [s * half, -s * maxZ * (2 * a - 1), b]],
    ]),
  ];
  const geo = join(
    surfaces.map(([w, h, fn]) => {
      const heights = [],
        clipped = [];
      const patch = shape(w, h, (a, b) => {
        const [x, z, t] = fn(a, b);
        heights.push(t);
        const cut =
          (k === 1 ? 3.4 : k === 2 ? 5.18 : 0) * (1 - smoothCut(Math.abs(x - 0.5) / 6.54));
        const newZ = z - (cut * (z - minZ)) / (maxZ - minZ);
        clipped.push(x, surface(k + 1, x, newZ) * (1 - t) + surface(k, x, newZ) * t, newZ);
        return [x, surface(k + 1, x, z) * (1 - t) + surface(k, x, z) * t, z];
      });
      attr(patch, 'elevation', heights, 1);
      attr(patch, 'clipped', clipped, 3);
      return patch;
    }),
  );
  const m = shade(
    { ...uniform, tint: { value: color(layers[k][2]) }, slot: { value: k }, opacity: { value: 1 } },
    `
 attribute float elevation;attribute vec3 clipped;uniform float opening;varying vec3 wp,n;varying float core,edge;varying vec2 st;
 void main(){wp=mix(position,clipped,opening);st=uv;core=elevation;n=normal;edge=0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.);}`,
    rock,
    { side: T.DoubleSide },
  );
  const obj = mesh(band, geo, m, 0, 0, 0, false);
  obj.renderOrder = -3;
  return { band, obj };
}
function surfacePlant(ctx, group) {
  const b = ctx.fabric.batch(group, false),
    r = seed(32);
  const tree = new T.ConeGeometry(1, 1, 8);
  for (let i = 0; i < 1840; i++) {
    const x = (r() - 0.5) * 12.81,
      z = (r() - 0.5) * 7.31;
    if (
      Math.abs(z + 0.6 * cos(0.84 * x) + 0.53) < 0.45 ||
      (Math.abs(z) < 1.64 && x > -4.4 && x < 4.6) ||
      r() * 0.93 > groundHeight(x * 0.42, z * 0.42) + 0.3
    )
      continue;
    const y = surface(0, x, z),
      h = 0.148 + 0.26 * r(),
      c = [0x2a4c3d, 0x546941, 0x263f32, 0x8d934d][i % 4];
    b.pipe([x, y - 0.05, z], [x, y + 0.16, z], 0.017, 0x47392e, 4);
    for (let j = 0; j < 3; j++)
      b.custom(
        tree,
        x,
        y + h * (0.45 + 0.21 * j),
        z,
        h * (0.405 - j * 0.082),
        h * 0.57,
        h * (0.405 - j * 0.082),
        c,
      );
  }
  const steel = metal(0xa4bdc1, 0.76, 0.37);
  const y = surface(0, -1.33, 0.1);
  b.box(-1.33, y, 0.1, 2.72, 0.31, 1.64, 0x8e8883);
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      b.beam(
        [-1.33 + dx * 0.43, y, 0.1 + dz * 0.43],
        [-1.33 + dx * 0.12, y + 1.94, 0.1 + dz * 0.12],
        0.05,
        0xcf7b34,
      );
      for (let j = 0; j < 7; j++) {
        const t = 0.39 - j * 0.04;
        b.beam(
          [-1.33 + dx * t, y + 0.22 + j * 0.25, 0.1 + dz * t],
          [-1.33 + dx * (t - 0.04), y + 0.47 + j * 0.25, 0.1 - dz * (t - 0.04)],
          0.017,
          steel,
        );
      }
    }
  b.disc(-1.33, y + 1.02, 0.1, 0.076, 2.1, 0x135563);
  for (let j = 0; j < 4; j++)
    b.box(-1.33, y + 0.3 + j * 0.5, 0.1, 0.83 - j * 0.146, 0.06, 0.83 - j * 0.146, 0xe4bd6e);
  b.box(-1.33, y + 2.01, 0.1, 0.42, 0.16, 0.43, 0xc2682b);
  b.box(-2.22, y + 0.47, 0.2, 0.67, 0.61, 0.92, 0xebdfc4);
  b.box(-2.22, y + 0.81, 0.2, 0.72, 0.09, 0.97, 0x243839);
  for (const [i, [, x, z]] of wells.entries()) {
    const a = surface(0, x, z);
    b.disc(x, a + 0.15, z, 0.16, 0.31, 0x21404a, 12);
    b.disc(x, a + 0.46, z, 0.047, 0.55, steel, 10);
    b.box(x, a + 0.62, z, 0.19, 0.17, 0.21, 0xe3ad5a);
  }
  for (let k = 0; k < 4; k++) {
    const x = 0.42 + 0.4 * k,
      z = -1.85;
    b.disc(x, surface(0, x, z) + 0.22, z, 0.177, 0.51, 0xbac4c5, 16);
  }
  b.flush();
}
// The sampled body is clipped analytically by the folded cap and reservoir.
// A fixed low-discrepancy point field follows the same ellipsoid as the probes.
function plume(ctx, u) {
  const r = seed(172);
  const points = [];
  for (let k = 0; k < 23500; k++) {
    const a = k * 2.39996323,
      rad = Math.sqrt(r());
    points.push(rad * cos(a), r(), rad * sin(a));
  }
  const mat = shade(
    u,
    `uniform float moment,level,width,depth,mid,pixels;varying float lum,g;
 void main(){
  float s=position.x,t=position.z;float rr=length(position.xz);
  float x=mid+width*s,z=.1+depth*t;
  float roof=-.52+.36*sin(.64*x+.86)+.193*sin(.56*z+.28*x)+.105*cos(1.19*x-.5*z);
  float ripple=.034*cos(s*22.+t*7.+moment*.44);
  float h=(.23+.94*(1.-rr*rr))*(.36+level*.74);
  float y=roof-.048-h*position.y*position.y+ripple;
  vec4 mv=modelViewMatrix*vec4(x,y,z,1.);gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(pixels*(.087+level*.11)/max(.08,-mv.z),1.,26.);
  lum=(.19+.54*pow(position.y,3.))*(.73+.24*sin(position.y*295.+moment*1.67))*smoothstep(.0,.05,level);
  g=clamp(1.-1.1*rr+.13*sin(s*5.+t*9.),0.,1.);
 }`,
    `varying float lum,g;
 void main(){vec2 d=gl_PointCoord-.5;
 gl_FragColor=vec4(mix(vec3(.004,.41,.76),vec3(.32,1.,.39),g)*(.43+lum),lum*exp(-14.*dot(d,d)));
 }`,
    { transparent: true, depthWrite: false },
  );
  const o = new T.Points(attr(new T.BufferGeometry(), 'position', points, 3), mat);
  o.frustumCulled = false;
  o.renderOrder = 3;
  ctx.scene.add(o);
  const p = shade(
    u,
    pass,
    coords +
      `uniform float width,depth,mid,level;
 void main(){
 float rad=length((pos.xy-vec2(mid,0.))/vec2(width,depth));
 vec3 rgb=mix(vec3(.0,.38,.58),vec3(.33,.92,.52),1.-rad);
 rgb+=.32*(1.-smoothstep(.012,.042,abs(fract(rad*5.)-.5)));
 gl_FragColor=vec4(rgb,(1.-smoothstep(.96,1.,rad))*smoothstep(.0,.03,level)*.75);
 }`,
    veil,
  );
  const slice = mesh(ctx.scene, new T.PlaneGeometry(13.08, 2.2), p, 0, -0.94, 0.2, false);
  slice.renderOrder = 2;
  return { o, slice };
}
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx, { power: 0.88, env: 0.65, intensity: 2.6 });
  Object.assign(ctx.settings, { bloom: 0.24, ao: 1.1, threshold: 0.87, vignette: 1.12 });
  sceneQuad(
    scene,
    `void main(){
 vec2 p=st-.5;
 float vignette=exp(-4.*dot(p,p));
 vec3 c=vec3(.002,.009,.011)+vec3(.023,.054,.057)*vignette;
 gl_FragColor=vec4(c,1.);
 }`,
  );
  const u = uniforms({
    moment: 0,
    level: 0,
    width: 0,
    depth: 0,
    mid: 0,
    focus: 0,
    opening: 0,
    grit: mistTexture(256, 943),
  });
  u.pixels = ctx.pixels;
  const shelves = layers.map((_, i) => shelf(ctx, u, i));
  surfacePlant(ctx, shelves[0].band);
  const pipes = ctx.fabric.batch(scene, false),
    rig = mount(scene),
    bore = ctx.fabric.batch(rig, false);
  for (const [, x, z] of wells) bore.disc(x, 0, z, 0.026, 1, lit(0xd8faff, 1.3), 8);
  bore.disc(-1.33, 0, 0.1, 0.066, 1, lit(0x08b2cf, 1.4), 12);
  bore.flush();
  const down = currents(
    rig,
    [
      [
        [-1.33, 0.5, 0.1],
        [-1.33, -0.5, 0.1],
      ],
    ],
    { tint: 0x1dfffa, radius: 0.081, width: 5, glow: 4 },
  );
  const { o, slice } = plume(ctx, u);
  const g = mount(scene);
  for (let i = -9; i <= 9; i++) {
    trace(
      g,
      [
        [-12, -3.49, i],
        [12, -3.49, i],
      ],
      0x589a8b,
      0.13,
    );
    trace(
      g,
      [
        [i, -3.49, -10],
        [i, -3.49, 10],
      ],
      0x589a8b,
      0.13,
    );
  }
  const poses = [
    [0, 0.41, 0, 0.43, 0.25, 24.22, 39],
    [-1.3, 3.48, 0, -0.64, 0.27, 9.14, 38],
    [0, 0.0, 0, -0.085, 0.045, 24.5, 36],
    [0.5, -0.65, 0, 0.02, 1.455, 19.22, 41],
    [0, -0.97, 0, -0.11, 0.124, 15.8, 37],
  ];
  return {
    camera(s, m) {
      const p = orbit(poses, s, { yaw: 0.064, zoom: 0.024 });
      if (s.view === 1) p[1] += m.gap * 1.4;
      return p;
    },
    limits: () => [-0.48, 1.54],
    pick(ray) {
      const targets = shelves.filter((v) => v.obj.visible).map((q) => q.obj);
      const obj = ray.intersectObjects(targets, false)[0]?.object;
      if (obj) return 'rock:' + shelves.findIndex((e) => e.obj === obj);
    },
    frame(s, m) {
      const { e } = m;
      u.opening.value = s.view === 0 ? 1 : 0;
      u.focus.value = s.rock;
      u.moment.value = s.t;
      u.level.value = m.p;
      u.mid.value = e.x;
      u.width.value = e.width;
      u.depth.value = e.height;
      const spread = m.gap;
      shelves.forEach(({ band, obj }, i) => {
        band.position.y = (2.5 - i) * spread;
        obj.visible = !((s.view === 3 && i <= 2) || (s.view === 4 && i < 2));
        band.visible = obj.visible;
        const open = i === 3 || (s.view === 4 && i === 2);
        obj.material.uniforms.opacity.value = open ? (s.view === 4 ? 0.13 : 0.27) : 1;
        obj.material.transparent = open;
        obj.material.depthWrite = !open;
        obj.renderOrder = open ? 0 : -3;
      });
      const y = -1.25 - 0.5 * spread,
        top = surface(0, -1.33, 0.1) + 2.5 * spread;
      rig.position.y = (y + top) * 0.5;
      rig.scale.y = top - y;
      rig.visible = s.view !== 3;
      down.tick(s.t);
      o.position.y = -0.5 * spread;
      o.visible = s.plume;
      slice.position.y = -1.07 - 0.5 * spread;
      slice.visible = s.plume && s.view === 2;
      g.position.y = -1.5 * spread;
    },
    labels(s, m) {
      if (!s.tags || s.view === 1 || s.view === 4) return [];
      return wells.map(([name, x, z], i) => ({
        id: 'm' + i,
        name,
        cmd: 'well:' + i,
        at: [x, s.view === 3 ? -0.46 : surface(0, x, z) + 2.5 * m.gap + 0.64, z],
        sub: m.readings[i].toFixed(0) + '%',
      }));
    },
    dissolve: (a, b) => a === 3 || b === 3 || a === 4 || b === 4,
  };
}

/* SPDX-License-Identifier: MIT */
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  T,
  mount,
  mesh,
  metal,
  canvasMap,
  plate,
  shape,
  sceneQuad,
  shade,
  uniforms,
  join,
  attr,
  generate,
  studio,
  shadowBlob,
  orbit,
  seed,
  smooth,
} from '../../shared/frontier/world.js';
const R = 0.032;
const motorPattern = () => {
  const r = seed(808);
  return canvasMap(1024, 1024, (g, w, h) => {
    g.fillStyle = '#252543';
    g.fillRect(0, 0, w, h);
    for (let edge = 0; edge < 4; edge++) {
      for (let k = 0; k < 87; k++) {
        const x = k * 9 + 111;
        let y = 25 + 158 * r(),
          bend = 10 + 145 * r(),
          end = x + (x < w / 2 ? 1 : -1) * (14 + 39 * r());
        g.strokeStyle = k % 5 ? '#636895' : '#b89570';
        g.lineWidth = 0.8 + r() * 2.8;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, bend + 196);
        g.lineTo(end, bend + 252);
        g.lineTo(end, 477);
        g.stroke();
        g.fillStyle = '#c49764';
        g.fillRect(x - 2, y - 2, 5, 5);
        if (k % 4 === 2) {
          g.fillStyle = '#eee5d9';
          g.fillRect(x - 3, y - 12, 7, 5);
        }
      }
      g.translate(w, 0);
      g.rotate(Math.PI / 2);
    }
    g.font = 'bold 20px monospace';
    g.fillStyle = '#ebedf5';
    g.fillText('SYN  /  LAB   +   THERMAL   07', 338, 70);
  });
};
function mainboard(ctx, group, map) {
  const b = ctx.fabric.batch(group, false),
    gold = metal(0xd39646, 0.76, 0.23),
    rim = metal(0x999ab3, 0.89, 0.23),
    housing = metal(0x1d1c31, 0.34, 0.33);
  b.round(0, -0.696, 0, 6.92, 0.171, 5.94, 0.065, 0x26243b);
  b.round(0, -0.89, 0, 6.72, 0.165, 5.72, 0.061, housing);
  b.box(0, -0.806, 0, 6.81, 0.041, 5.88, gold);
  plate(group, map, 6.865, 5.874, [0, -0.59, 0], 0, -Math.PI * 0.5, true);
  for (let i = -1; i <= 1; i += 2) {
    for (let j = -1; j <= 1; j += 2) {
      const x = i * 3,
        z = j * 2.53;
      b.disc(x, -0.562, z, 0.217, 0.094, gold, 32);
      b.disc(x, -0.493, z, 0.15, 0.066, rim, 24);
      b.disc(x, -0.44, z, 0.081, 0.067, housing, 6);
      b.disc(x, -1.02, z, 0.16, 0.186, rim, 24);
      b.box(x, -0.504, j * 1.8, 0.57, 0.24, 0.76, housing);
      for (let k = 0; k < 8; k++) {
        const p = j * (1.53 + 0.077 * k);
        b.box(x, -0.558, p, 0.715, 0.07, 0.031, rim);
      }
    }
    for (let k = -10; k <= 10; k++) {
      const x = k * 0.239,
        z = i * 2.64;
      if (i === 1 || Math.abs(k) > 5) b.box(x, -0.556, z, 0.155, 0.113, 0.332, gold);
      b.box(x, -0.578, i * 2.21, 0.089, 0.071, 0.29, rim);
      b.box(x, -0.524, i * 2.21, 0.093, 0.065, 0.17, 0xaf9686);
      if (k % 3 === 0) {
        b.disc(i * 3.112, -0.37, k * 0.13, 0.148, 0.46, housing, 14);
        b.disc(i * 3.112, -0.133, k * 0.13, 0.137, 0.023, rim, 14);
        b.box(i * 3.112, -0.116, k * 0.13, 0.176, 0.018, 0.014, housing);
      }
      b.box(i * 2.67, -0.568, k * 0.128, 0.194, 0.064, 0.084, gold);
      b.box(i * 2.67, -0.514, k * 0.128, 0.12, 0.06, 0.089, 0x14172d);
    }
    b.box(0, -0.716, i * 2.984, 4.93, 0.05, 0.056, gold);
    for (let k = -17; k <= 17; k++) b.box(k * 0.136, -0.71, i * 2.99, 0.072, 0.125, 0.068, gold);
  }
  b.round(0, -0.49, 0, 3.28, 0.22, 3.31, 0.055, 0x34605d);
  b.round(0, -0.312, 0, 2.62, 0.16, 2.63, 0.041, 0x181e29);
  b.round(0, -0.18, 0, 2.48, 0.117, 2.45, 0.03, metal(0xb4c0cf, 0.74, 0.38));
  b.box(0, -0.115, 0, 1.66, 0.024, 1.66, metal(0x585578, 0.76, 0.17));
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 14; j++)
      b.box((i - 8.5) * 0.089, -0.1, (j - 6.5) * 0.113, 0.08, 0.005, 0.101, [
        rim,
        (i * 29 + j * 59) % 13 < 6 ? 0x9989e5 : 0x5a8ec3,
      ]);
  for (let i of [-1, 1])
    for (let k = -12; k <= 12; k++) {
      b.box(i * 1.461, -0.362, k * 0.112, 0.157, 0.054, 0.061, gold);
      b.box(k * 0.112, -0.362, i * 1.461, 0.061, 0.054, 0.157, gold);
    }
  b.flush();
  shadowBlob(group, 0, -1.178, 0, 6.09, 5.26, 0.48, 0x36265d);
  shadowBlob(group, 0, -1.173, 0, 4.26, 3.96, 0.35, 0x292145);
}
// Add a material-local, continuous heat palette to the physically lit aluminium.
function aluminium(u, fin) {
  const m = metal(0xbabfd0, 0.81, 0.245);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader =
      'varying vec3 surface;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
    surface=vec3(instanceMatrix*vec4(transformed,1.));`,
      );
    sh.fragmentShader =
      'uniform float heat,source,clockTime;varying vec3 surface;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float h=clamp((surface.y-.18)/2.32,0.,1.);
    float flux=clamp(1.07-.66*h-.19*abs(surface.x)-.051*surface.z+.34*source-.1+.02*sin(surface.z*3.+clockTime),0.,1.);
    vec3 cold=mix(vec3(.062,.065,.45),vec3(.018,.55,.83),smoothstep(.0,.31,flux));
    vec3 hot=mix(vec3(1.,.48,.044),vec3(1.,.022,.011),smoothstep(.68,1.,flux));
    vec3 rgb=mix(cold,hot,smoothstep(.32,.68,flux));
    float concentric=1.-smoothstep(.04,.075,abs(fract(flux*10.)-.5));
    float tooth=step(.965,fract(surface.y*4.1));
    float layer=${fin ? '(.42+.57*smoothstep(.0,.93,h))*(1.-.03*tooth)' : '1.'};
    diffuseColor.rgb=mix(diffuseColor.rgb*layer,rgb,heat);
    totalEmissiveRadiance=heat*rgb*(.36+.105*concentric);`,
      );
  };
  m.customProgramCacheKey = () => (fin ? 'fin' : 'base');
  return m;
}
// A single ribbon mesh for all channels. The active fin count changes the
// spacing in the vertex shader so that streamlines stay inside each gap.
function wind(parent, u) {
  const geom = join(
    generate(45, (i) => {
      const g = shape(55, 1, (s, v) => [s, v, 0]);
      attr(g, 'channel', new Float32Array(g.attributes.position.count).fill(i));
      return g;
    }),
  );
  const mat = shade(
    u,
    `attribute float channel;uniform float clockTime,n,show;
 varying vec3 streak;varying float strength;
 void main(){
   float id=mod(channel,15.),level=floor(channel/15.);
   float x=(id+.5)/(n-1.)*4.67-2.335;
   float spread=smoothstep(2.,5.2,abs(position.x-.5)*10.4);
   float seed=channel*.712;
   float z=(.5-position.x)*10.4;
   float y=.62+level*.69+.067*sin(z+seed);
   y+=spread*(.36+.21*sin(seed*6.5)+1.05*position.x);
   x+=spread*(.39*x+.18*cos(seed*8.+z*.4));
   float flow=fract(position.x*2.1-clockTime*.403+seed);
   float pulse=pow(flow,4.);
   vec4 q=modelViewMatrix*vec4(x,y,z,1.);
   vec2 tangent=normalize((modelViewMatrix*vec4(0.,0.,-1.,0.)).xy+vec2(.0001));
   q.xy+=vec2(tangent.y,-tangent.x)*(position.y-.5)*(.027+.057*pulse)*(.72+show);
   streak=vec3(position.x,seed,position.y);
   strength=show*step(id+.999,n-1.);
   gl_Position=projectionMatrix*q;
 }`,
    `uniform float clockTime;varying vec3 streak;varying float strength;
 void main(){
   float f=fract(streak.x*2.1-clockTime*.403+streak.y);
   float shine=pow(f,5.);
   vec3 ink=mix(vec3(.124,.012,.79),vec3(.0,.61,.99),streak.x);
   float a=sin(3.14159*streak.x)*(.49+.89*shine)*strength;
   gl_FragColor=vec4(ink+.32*shine,clamp(a,0.,.96));
 }`,
    { side: T.DoubleSide, transparent: true, depthWrite: false },
  );
  mat.forceSinglePass = true;
  const obj = mesh(parent, geom, mat, 0, 0, 0, false);
  obj.frustumCulled = false;
  obj.renderOrder = 7;
  return obj;
}
function prototype(ctx, map) {
  const group = mount(ctx.scene),
    top = mount(group);
  mainboard(ctx, group, map);
  const u = uniforms({ heat: 0, source: 0.45, n: 10, clockTime: 0, show: 0.65 });
  const b = ctx.fabric.batch(top, false),
    base = aluminium(u, false),
    fin = aluminium(u, true);
  const copper = metal(0xe39567, 0.76, 0.28),
    steel = metal(0x67717c, 0.83, 0.18);
  b.round(0, -0.006, 0, 4.89, 0.193, 3.904, 0.071, copper);
  b.round(0, 0.185, 0, 5.012, 0.282, 4, 0.059, base);
  b.box(0, 0.118, 2.015, 3.78, 0.045, 0.017, 0x312e40);
  for (let j = 0; j < 4; j++)
    b.box(-1.76 + j * 0.148, 0.126, 2.029, 0.085, 0.083, 0.02, 0x7e55f7, 0, 0, -0.32);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      b.disc(x * 2.209, 0.17, z * 1.706, 0.109, 0.453, steel, 18);
      b.disc(x * 2.209, 0.404, z * 1.706, 0.068, 0.021, 0x1d2632, 6);
    }
  b.flush();
  const slab = new RoundedBoxGeometry(0.12, 2.28, 3.83, 1, R);
  // Chamfer the upper shoulders of the machined fins.
  const a = slab.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const y = a.getY(i),
      z = a.getZ(i);
    if (y > 0.81) a.setZ(i, z * 0.968);
  }
  slab.computeVertexNormals();
  const fins = new T.InstancedMesh(slab, fin, 16);
  fins.frustumCulled = false;
  top.add(fins);
  const stream = wind(top, u);
  const motor = new T.Object3D();
  let count = 0;
  function refresh(d, s, dt, show) {
    const n = d.fins;
    const factor = s.paused || !count ? 1 : 1 - Math.exp(-dt * 10);
    count += (n - count) * factor;
    if (Math.abs(count - n) < 0.002) count = n;
    u.n.value = count;
    u.source.value = 1 - d.cool;
    u.clockTime.value = s.t;
    u.show.value = show;
    u.heat.value += ((s.view === 1 || s.heat ? 1 : 0) - u.heat.value) * factor;
    stream.visible = show > 0;
    const heights = [0.955, 0.981, 1, 1, 0.968, 0.98, 1, 0.93];
    for (let i = 0; i < 16; i++) {
      const appears = smooth(i + 0.03, i + 1, count),
        x = Math.min(1, i / (count - 1)) * 4.67 - 2.335;
      const h = heights[i % heights.length] * appears;
      motor.position.set(x, 0.328 + 1.14 * h, 0);
      motor.scale.set(0.01 + 0.99 * appears, 0.001 + 0.999 * h, 0.082 + 0.918 * appears);
      motor.updateMatrix();
      fins.setMatrixAt(i, motor.matrix);
    }
    fins.count = Math.ceil(count);
    fins.instanceMatrix.needsUpdate = true;
    const dy = s.view === 3 ? 2.2 : 0;
    top.position.y += (dy - top.position.y) * factor;
  }
  return { group, refresh, top };
}
export function create(ctx) {
  const { scene } = ctx;
  const { fill } = studio(ctx, {
    sky: 0xfcfaff,
    ground: 0xb6b2cd,
    power: 1.1,
    env: 1.45,
    key: 0xfff0e4,
    rim: 0xb2aeff,
    intensity: 2.97,
    edge: 4.83,
  });
  Object.assign(ctx.settings, {
    exposure: 1.21,
    bloom: 0.049,
    threshold: 1.28,
    ao: 1.23,
    vignette: 0.06,
    grain: 0.005,
  });
  sceneQuad(
    scene,
    `void main(){
  vec2 v=st-.5;
  vec3 rgb=mix(vec3(1.28,1.25,1.49),vec3(.56,.5,.87),smoothstep(.27,.87,length(v+vec2(-.19,.25))));
  vec2 grid=fract(st*vec2(112.,63.))-.5;
  rgb-=.16*(1.-smoothstep(.032,.09,length(grid)))*smoothstep(.14,.52,length(v));
  gl_FragColor=vec4(rgb,1.);
 }`,
  );
  const map = motorPattern(),
    a = prototype(ctx, map),
    b = prototype(ctx, map);
  const poses = [
    [0, 0.44, 0, 0.69, 0.582, 16, 43],
    [0, 1, 0, -0.53, 0.29, 11.89, 44],
    [0, 1.26, 0, 0.12, 1.1, 13.91, 46],
    [0, 1.64, 0, 0.75, 0.303, 16.95, 42],
    [0, 0.78, 0, 0.17, 0.52, 19.36, 46],
  ];
  return {
    camera(s) {
      return orbit(poses, s, {
        yaw: s.view === 4 ? 0.056 : 0.153,
        pitch: 0.063,
        zoom: 0.036,
        speed: 0.178,
      });
    },
    dissolve: (i, j) => i === 4 || j === 4,
    frame(s, m, dt) {
      const duplex = s.view === 4;
      a.group.position.x = duplex ? -3.9 : 0;
      b.group.position.x = 3.9;
      b.group.visible = duplex;
      if (duplex) b.refresh(m.comparison, s, dt, 0);
      a.refresh(
        m.selected,
        s,
        dt,
        s.view === 2 ? 1.4 : duplex || s.view === 3 || !s.wind ? 0 : 0.83,
      );
      fill.intensity = s.view === 1 ? 1.48 : 1.09;
    },
    labels(s, m) {
      if (s.view === 4)
        return [m.selected, m.comparison].map((d, i) => ({
          id: 'd' + i,
          at: [i ? 3.93 : -3.93, 3, 0],
          name: d.name + ' · ' + d.fins + ' 片',
          sub: d.temp.toFixed(1) + ' °C',
          cmd: 'choice:' + d.id,
        }));
      if (s.view === 3) return [{ id: 'chip', name: '芯片封装', at: [0, 0, 1.34], cmd: 'view:1' }];
      return [];
    },
  };
}

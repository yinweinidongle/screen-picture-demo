/* SPDX-License-Identifier: MIT */
import { geometry, records, spectrum, at } from './events.js';
import {
  T,
  generate,
  samples,
  seed,
  tau,
  mesh,
  mount,
  sceneQuad,
  uniforms,
  noise,
  shade,
  cloud,
  lightBlend,
  segments3,
  color,
  metal,
  lit,
  sign,
  moteField,
  orbit,
  trace,
  studio,
  cos,
  sin,
  V,
} from '../../shared/frontier/world.js';

function ice(ctx, u) {
  sceneQuad(
    ctx.scene,
    noise +
      `
 uniform float t;
 void main(){
 vec3 dir=normalize(ray);
 vec2 screen=st-.5;
 vec2 plane=dir.xz/max(.055,dir.y+.6)*1.6;
 float ripple=fb2(plane+vec2(.021*t,0.));
 float fissure=pow(max(0.,1.-abs(.5-fb2(plane*2.2+ripple)) * 4.4),4.);
 float ceiling=smoothstep(.42,1.,st.y+.12*(ripple-.5));
 float shaft=fb2(vec2(31.*screen.x/(1.66-st.y)+t*.08,screen.y*.6+ripple*.25));
 float deep=fb2(vec2(screen.x*7.,screen.y*54.+.12*ripple));
 float polar=pow(max(.0,1.-abs(screen.x+.08)),3.)*(.66+.34*shaft);
 vec3 rgb=mix(vec3(.0003,.002,.009),vec3(.002,.029,.074),polar*(.18+.95*st.y));
 rgb+=vec3(.005,.084,.135)*(shaft*shaft*3.+ripple+fissure)*pow(ceiling,2.)*(polar+.15);
 rgb+=vec3(.001,.009,.022)*deep*deep;
 rgb+=vec3(.0004,.021,.049)*pow(shaft,3.)*(1.+st.y)*polar*2.;
 gl_FragColor=vec4(rgb,1.);
 }`,
    u,
  );
}
function housing(ctx, loc) {
  const group = mount(ctx.scene, ...loc),
    b = ctx.fabric.batch(group, false);
  const ceramic = metal(0xfffae9, 0.4, 0.32),
    alloy = metal(0x7b838a, 0.86, 0.19),
    black = metal(0x1c2934, 0.48, 0.22);
  b.disc(0, 0.004, 0, 0.043, 0.008, black, 64);
  for (const y of [-0.004, 0.011]) b.disc(0, y, 0, 0.0433, 0.0012, alloy, 64);
  b.disc(0, 0.017, 0, 0.031, 0.003, 0x12765c, 48);
  for (let i = 0; i < 25; i++) {
    const a = (tau * i) / 25,
      x = cos(a),
      z = sin(a);
    b.box(x * 0.024, 0.021, z * 0.024, 0.004, 0.005, 0.004, i % 4 ? 0x162b35 : 0xfab347, 0, -a);
    if (i % 5 === 0) b.disc(x * 0.029, 0.022, z * 0.029, 0.0017, 0.008, ceramic, 8);
  }
  b.disc(0, 0.026, 0, 0.018, 0.007, black, 36);
  b.disc(0, 0.033, 0, 0.009, 0.007, alloy, 25);
  b.pipe([0, 0.034, 0], [0, 0.064, 0], 0.003, 0xcc9b4d);
  b.ball(
    0,
    -0.016,
    0,
    0.031,
    0.024,
    0.031,
    metal(0x394f89, 0.48, 0.21, { emissive: 0x092b54 }),
    52,
  );
  b.hoop(0, -0.02, 0, 0.032, 0.0013, lit(0x8dedfc, 2), Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    b.hoop(0, -0.007, 0, 0.034, 0.00045, alloy, 0, (i * Math.PI) / 4);
    b.box(0, 0.003, 0, 0.096, 0.002, 0.003, alloy, 0, (i * Math.PI) / 4);
  }
  b.pipe([-0.019, 0.008, 0], [-0.003, 0.064, 0], 0.0009, alloy);
  b.pipe([0.019, 0.008, 0], [0.003, 0.064, 0], 0.0009, alloy);
  const glass = metal(0x94ebff, 0.35, 0.12, {
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: T.DoubleSide,
  });
  b.ball(0, 0, 0, 0.0425, 0.0425, 0.0425, glass, 64);
  b.flush();
  sign(group, 'DOM   /   79 • 31', 0.025, 0.0035, [0, 0.003, 0.0432], 0, '#eafffc', 0, true);
  return group;
}
export function create(ctx) {
  const { scene, pixels } = ctx;
  Object.assign(ctx.settings, {
    bloom: 0.32,
    threshold: 0.55,
    exposure: 1.12,
    ao: 0.42,
    vignette: 1.16,
    grain: 0.91,
  });
  studio(ctx);
  const u = uniforms({
    t: 0,
    progress: 0,
    show: 1,
    boost: 1,
    axis: V([1, 0, 0]),
    mode: 0,
    focus: 0,
  });
  u.pixels = pixels;
  ice(ctx, u);
  const dust = moteField(ctx, 5250, [15, 10, 15], 0x74cfff, 0.04, 0.39);
  const strings = [],
    sides = [],
    grid = [];
  for (let j = 0; j < 86; j++) {
    const [x, , z] = geometry[j * 60];
    strings.push([
      [x, 6.7, z],
      [x, -4.55, z],
    ]);
    sides.push([x, 4.69, z]);
  }
  const wires = segments3(scene, strings, 0x4197b9, 0.14);
  const radar = mount(scene, 0, -4.56, 0);
  for (let j = 1; j <= 4; j++)
    trace(
      radar,
      samples(144, (t) => [sin(t * tau) * j * 1.56, 0, cos(t * tau) * j * 1.56]),
      0x50e7ff,
      j === 4 ? 0.47 : 0.14,
    );
  for (let i = 0; i < 120; i++) {
    const a = (tau * i) / 120,
      r = i % 10 ? 6.1 : 5.83;
    grid.push([
      [sin(a) * r, 0, cos(a) * r],
      [sin(a) * 6.24, 0, cos(a) * 6.24],
    ]);
    if (i % 10 === 0)
      grid.push([
        [0, 0, 0],
        [sin(a) * 5.8, 0, cos(a) * 5.8],
      ]);
  }
  segments3(radar, grid, 0x82ecff, 0.35);
  const loc = geometry[78 * 60 + 30].slice(0, 3);
  const pod = housing(ctx, loc);
  const cold = shade(
    u,
    `uniform float pixels,show,focus;varying float v;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 float sz=pixels*.012*projectionMatrix[1][1]/max(.02,-p.z);
 gl_PointSize=clamp(sz*1.8,1.45,13.);
 v=(.07+.66*smoothstep(10.,28.,28.+p.z))*show*(1.-focus*.75)*smoothstep(.06,1.,-p.z);
 }`,
    `varying float v;
 void main(){vec2 d=gl_PointCoord*2.-1.;float k=dot(d,d);
 gl_FragColor=vec4(vec3(.14,.71,1.)*v*(1.-smoothstep(.12,.9,k)),1.);
 }`,
    lightBlend,
  );
  cloud(
    scene,
    cold,
    geometry.flatMap((q) => q.slice(0, 3)),
  );
  const hits = records.map((r) => {
    const lamp = shade(
      u,
      `attribute float start,charge;attribute vec3 light;
 uniform float progress,pixels,boost;varying vec3 tint;varying float exposure;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 float dt=progress-start;
 float flash=exp(-max(dt,0.)*28.);
 float size=(.13+pow(charge,.64)*1.16)*(.88+flash*.46)*boost;
 gl_PointSize=clamp(size*pixels*projectionMatrix[1][1]*.5/max(.04,-p.z),2.,285.);
 tint=light;
 exposure=step(0.,dt)*(.62+flash*1.3)*smoothstep(.12,.65,-p.z);
 if(exposure==0.)gl_Position.x=2.*gl_Position.w;
 }`,
      `varying vec3 tint;varying float exposure;
 void main(){
 vec2 d=gl_PointCoord*2.-1.;float r=length(d);
 float core=(1.-smoothstep(.156,.173,r));
 float rim=exp(-abs(r-.18)*63.);
 float speck=exp(-260.*dot(d+vec2(.045,.07),d+vec2(.045,.07)));
 gl_FragColor=vec4(exposure*((.54*core+1.75*rim+.19*exp(-5.*r*r)+.49*exp(-11.*r))*tint+vec3(.54*speck)),1.);
 }`,
      lightBlend,
    );
    const pts = cloud(
      scene,
      lamp,
      r.hits.flatMap((h) => [h.x, h.y, h.z]),
      {
        light: [
          r.hits.flatMap((h) => color(spectrum[Math.min(7, Math.floor(h.time * 8))]).toArray()),
          3,
        ],
        start: [r.hits.map((h) => h.time), 1],
        charge: [r.hits.map((h) => h.charge * 0.01), 1],
      },
    );
    pts.renderOrder = 5;
    return pts;
  });
  const beamMat = shade(
    u,
    `varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    `uniform float progress,mode;varying vec2 uv0;
 void main(){float t=uv0.y;if(t>progress)discard;
 float k=exp(-abs(t-progress)*15.);
 gl_FragColor=vec4(vec3(.42,.78,.94)*(1.3+2.*k),mode==1.?.21:.7);}`,
    { ...lightBlend, side: T.DoubleSide },
  );
  const beams = records.map((r, i) => {
    const a = V(at(i, 0)),
      b = V(at(i, 1)),
      g = new T.CylinderGeometry(0.014, 0.014, a.distanceTo(b), 8, 1, true);
    const o = mesh(scene, g, beamMat, 0, 0, 0, false);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
    return o;
  });
  const rnd = seed(229);
  const scatter = shade(
    u,
    `uniform float t,progress,mode,pixels;uniform vec3 axis;varying float energy,dist;
 void main(){float travel=position.x,age=progress-travel;float a=position.y*6.283185;
 vec3 side=normalize(cross(axis,vec3(0.,0.,1.))),up=cross(axis,side);
 dist=clamp(travel,0.,1.);
 float size=position.z*(.18+min(.24,max(age,0.))*7.4);
 vec3 p=axis*((travel-.5)*(mode==1.?2.64:11.4))+size*(side*cos(a)+up*sin(a));
 vec4 q=modelViewMatrix*vec4(p,1.);
 energy=step(0.,age)*exp(-age*6.8)*step(.06,-q.z);
 gl_Position=projectionMatrix*q;
 gl_PointSize=clamp(pixels*.046/max(.09,-q.z),1.,6.); }`,
    `varying float energy,dist;void main(){gl_FragColor=vec4(mix(vec3(1.,.58,.2),vec3(.29,.85,1.),dist)*energy*exp(-12.*dot(gl_PointCoord-.5,gl_PointCoord-.5)),1.);}`,
    lightBlend,
  );
  cloud(scene, scatter, generate(5800, () => [rnd(), rnd(), rnd() ** 2]).flat());
  const poses = [
    [0, 0.1, 0, -0.32, 0.265, 20.45, 41],
    [0, 0, 0, 0.91, 0.08, 10.5, 54],
    [0, 0, 0, -0.02, 1.5, 17.6, 41],
    [0, 0, 0, -0.12, -0.04, 9.7, 42],
    [...loc, 0.48, -0.33, 0.195, 39],
  ];
  return {
    camera(s, m) {
      const list = poses.slice();
      if (s.view === 3) list[3] = [...at(s.event, 0.16 + m.progress * 0.66), -0.19, -0.065, 8, 42];
      return orbit(list, s, { yaw: 0.11, speed: 0.17, zoom: 0.04, pitch: 0.016 });
    },
    clip(s, m, p) {
      return [Math.max(0.0002, p[5] * 0.0015), 62];
    },
    dissolve(a, b) {
      return a === 4 || b === 4;
    },
    frame(s, m, dt, pose) {
      const { progress, record, index } = m;
      u.t.value = s.t;
      u.axis.value.fromArray(record.axis);
      u.mode.value = index;
      u.progress.value = progress;
      u.boost.value = s.gain / 100;
      const focus = s.view === 4 ? 1 : 0;
      u.focus.value = focus;
      u.show.value = s.array ? 1 : 0;
      wires.material.opacity = s.array ? (focus ? 0.36 : 0.124) : 0;
      radar.visible = !!s.array;
      pod.visible = pose[5] < 4;
      hits.forEach((q, i) => (q.visible = i === index && !focus));
      beams.forEach((q, i) => (q.visible = i === index && !focus && s.track));
      dust(s.t);
    },
  };
}

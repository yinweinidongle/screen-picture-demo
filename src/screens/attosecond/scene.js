/* SPDX-License-Identifier: MIT */
import {
  T,
  seed,
  smooth,
  generate,
  mesh,
  tau,
  sin,
  cos,
  lit,
  metal,
  shade,
  uniforms,
  pass,
  coords,
  glints,
  shape,
  studio,
  lightBlend,
  moteField,
  orbit,
  sceneQuad,
  shadowBlob,
  cloud,
  rail,
} from '../../shared/frontier/world.js';
function bench(ctx) {
  const { fabric, scene } = ctx;
  const mat = shade(
    {},
    pass,
    coords +
      `
 void main(){vec2 uv=pos.xy;
 vec2 f=fract(uv*2.5)-.5;float r=length(f);
 float hole=smoothstep(.069,.089,r);
 float groove=smoothstep(.109,.119,r);
 float span=length(uv-vec2(.0,.42));
 vec3 metal=vec3(.011,.016,.027)*(.26+.8*hole)+vec3(.02,.031,.048)*hole*(1.-groove)*(.5+f.y*4.);
 metal+=vec3(.004,.007,.014)*(1.-smoothstep(.014,.036,abs(fract(uv.x*.25)-.5)));
 metal+=vec3(.08,.025,.09)*exp(-span*1.1);
 metal+=vec3(.007,.014,.04)*exp(-abs(uv.y*.63))*abs(sin(uv.x));
 gl_FragColor=vec4(metal,1.);
 }`,
  );
  const deck = mesh(scene, new T.PlaneGeometry(54, 42), mat, 0, -1.76, 0);
  deck.rotation.x = -Math.PI / 2;
  const b = fabric.batch(scene),
    silver = metal(0x7983a5, 0.84, 0.26),
    black = metal(0x202738, 0.49, 0.37),
    brass = metal(0xd8a47b, 0.88, 0.23);
  for (const x of [-5.54, -3.676, 3.69, 5.68]) {
    const r = Math.abs(x) > 4 ? 0.93 : 0.684;
    shadowBlob(scene, x, -1.754, 0, 1.34, 1.42, 0.84);
    b.round(x, -1.618, 0, 0.98, 0.23, 1.33, 0.05, black);
    for (const a of [-1, 1])
      for (const k of [-1, 1]) {
        b.disc(x + a * 0.347, -1.49, k * 0.54, 0.058, 0.04, silver, 8);
        b.pipe([x + a * 0.18, -1.5, k * 0.34], [x + a * 0.18, -0.71, k * 0.34], 0.064, silver);
      }
    b.box(x, -1.11, 0, 0.45, 0.64, 0.5, black);
    for (let i = -1; i <= 1; i++) {
      b.hoop(x + i * 0.15, 0, 0, r, 0.094, i ? black : silver, 0, Math.PI / 2, 0, 60);
      b.hoop(x + i * 0.118, 0, 0, r - 0.12, 0.037, i ? silver : brass, 0, Math.PI / 2, 0, 60);
    }
    for (let i = 0; i < 32; i++) {
      const a = (tau * i) / 32,
        y = cos(a),
        z = sin(a);
      b.pipe(
        [x - 0.22, r * y, r * z],
        [x + 0.22, r * y, r * z],
        i % 4 ? 0.018 : 0.046,
        i % 4 ? black : silver,
        6,
      );
      b.box(x + 0.255, y * r, z * r, 0.009, i % 4 ? 0.05 : 0.105, 0.014, 0xf0ffff, a);
    }
    const glass = metal(x < 0 ? 0xda6752 : 0x615cdc, 0.28, 0.09, {
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    b.disc(x, 0, 0, r - 0.13, 0.042, glass, 64, 0, 0, Math.PI / 2);
  }
  // Gas nozzle and the open electron collection rings above the interaction.
  b.disc(0, -1.56, 0, 0.7, 0.39, black, 36);
  for (let i = 0; i < 9; i++)
    b.disc(0, -1.35 + i * 0.094, 0, 0.33 - i * 0.028, 0.081, i % 2 ? silver : brass, 32);
  b.disc(0, -0.54, 0, 0.084, 0.23, silver, 24);
  for (let i = 0; i < 5; i++) {
    const y = 1.5 + i * 0.102;
    b.hoop(0, y, 0, 0.68 - 0.033 * i, 0.028, brass, Math.PI / 2, 0, 0, 48);
    for (const a of [0, 2.09, 4.19]) b.disc(cos(a) * 0.71, y, sin(a) * 0.71, 0.024, 0.103, silver);
  }
  b.disc(0, 2.11, 0, 0.89, 0.42, black, 40);
  b.disc(0, 1.89, 0, 0.61, 0.06, lit(0x9787ef, 1.25), 42);
  for (let k = 0; k < 3; k++) {
    b.hoop(0, 2.06 + 0.115 * k, 0, 0.89, 0.044, k === 1 ? silver : black, Math.PI / 2);
  }
  // A stepped inspection cover above the collection rings.
  b.disc(0, 2.328, 0, 0.805, 0.027, silver, 64);
  b.disc(0, 2.354, 0, 0.634, 0.045, black, 64);
  b.hoop(0, 2.38, 0, 0.555, 0.019, brass, Math.PI / 2, 0, 0, 64);
  b.disc(0, 2.38, 0, 0.499, 0.012, metal(0x504d84, 0.58, 0.16), 64);
  for (let k = 0; k < 16; k++) {
    const a = (k * tau) / 16;
    b.disc(0.729 * cos(a), 2.352, 0.729 * sin(a), 0.041, 0.026, black, 6);
    if (k % 2 === 0)
      b.pipe(
        [0.288 * cos(a), 2.392, 0.288 * sin(a)],
        [0.421 * cos(a), 2.392, 0.421 * sin(a)],
        0.008,
        silver,
      );
  }
  for (const side of [-1, 1]) {
    b.pipe([0.22 * side, 2.1, -0.64], [0.22 * side, 2.1, -2.49], 0.06, silver);
    b.pipe([0.22 * side, -1.55, -2.49], [0.22 * side, 2.1, -2.49], 0.134, black);
    b.box(0.22 * side, -1.59, -2.49, 0.45, 0.32, 0.67, 0x302a43);
    for (let i = 0; i < 11; i++)
      b.box(
        side * (1.2 + 0.21 * i),
        -1.749,
        1.14,
        0.016,
        0.01,
        i % 5 ? 0.08 : 0.21,
        i % 5 ? 0x697599 : 0xcde2ff,
      );
  }
  b.flush();
  for (const z of [-1, 1])
    rail(
      scene,
      [
        [-0.12, -1.36, 0.51 * z],
        [-0.81, -1.55, 1.18 * z],
        [-2.92, -1.58, 1.8 * z],
        [-4.16, -1.65, 1.3 * z],
        [-4.5, -1.5, 0.12 * z],
      ],
      0.033,
      black,
      52,
      false,
      true,
    );
}
function pulses(ctx, u) {
  const shape = new T.PlaneGeometry(12.6, 1, 320, 1);
  const shader = shade(
    u,
    `uniform float t,x,probe,spread,pumpOn,probeOn;
 varying vec3 paint; varying float alpha;
 void main(){
  float a=position.x;
  float code=instanceMatrix[3].y;
  float k=step(.5,code),phase=fract(code*2.)*6.283;
  float d=mod(a-mix(x,probe,k)+6.3,12.6)-6.3;
  float env=exp(-d*d*mix(.53,2.3/(spread*spread),k));
  float phi=phase*.24+mix(6.6,25.,k)*d;
  float mid=env*sin(phi)*mix(.69,.88,k);
  float side=sin(phase)*env*.29;
  vec3 p=vec3(a,mid*(1.-.14*k)+.017*cos(phase),side+.017*sin(phase));
  p+=vec3(0.,position.y*.043,position.y*.039)*(1.+env*.8);
  paint=mix(vec3(3.2,.125,.026),vec3(.05,.56,2.7),k);
  alpha=(.009+env*mix(.34,.132,k))*mix(pumpOn,probeOn,k);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    `varying vec3 paint;varying float alpha;void main(){gl_FragColor=vec4(paint,alpha);}`,
    { ...lightBlend, side: T.DoubleSide, forceSinglePass: true },
  );
  const beam = new T.InstancedMesh(shape, shader, 46);
  for (let i = 0; i < 46; i++) beam.setMatrixAt(i, new T.Matrix4().makeTranslation(0, i / 46, 0));
  beam.frustumCulled = false;
  beam.renderOrder = 7;
  ctx.scene.add(beam);
  // The wave trace is drawn on a curved translucent fluence envelope.
  const geo = new T.CylinderGeometry(1, 1, 12.5, 18, 150, true);
  geo.rotateZ(Math.PI / 2);
  const env = shade(
    u,
    `uniform float x,probe,spread,pumpOn,probeOn;
 varying float a,d;void main(){vec3 p=position;vec2 phase=mod(p.x-vec2(x,probe)+6.3,12.6)-6.3;float r=phase.x,z=phase.y;
 float j=exp(-.58*r*r)*pumpOn,l=exp(-2.4*z*z/(spread*spread))*probeOn;
 p.yz*=.015+.77*j+.31*l;d=j+l;a=l/(.001+j+l);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `varying float a,d;
 void main(){gl_FragColor=vec4(mix(vec3(.95,.055,.01),vec3(.098,.29,1.),a),.135*d+.014);}`,
    { ...lightBlend, side: T.DoubleSide, forceSinglePass: true },
  );
  mesh(ctx.scene, geo, env, 0, 0, 0, false);
}
export function create(ctx) {
  const { scene, pixels } = ctx;
  Object.assign(ctx.settings, {
    ao: 1,
    bloom: 0.39,
    threshold: 0.69,
    exposure: 1.14,
    vignette: 1.6,
  });
  studio(ctx, { power: 0.36, intensity: 0.74, key: 0xff9a87, rim: 0x8398ff, edge: 2.4, env: 0.46 });
  sceneQuad(
    scene,
    `void main(){vec2 p=st-.5;gl_FragColor=vec4(vec3(.003,.004,.009)+vec3(.048,.021,.066)*exp(-11.*dot(p,p)),1.);}`,
  );
  const u = uniforms({
    t: 0,
    x: 0,
    probe: 0,
    pumpOn: 1,
    probeOn: 1,
    spread: 0,
    streak: 0,
    signal: 1,
  });
  u.pixels = pixels;
  bench(ctx);
  pulses(ctx, u);
  const rnd = seed(167);
  const m = shade(
    u,
    `uniform float t,x,probe,pixels,streak,signal;varying float a;varying vec3 tint;
 void main(){
 float q=fract(position.z+t*.39),ang=position.x*6.283;
 float i=exp(-probe*probe*.58)*signal;
 float r=position.y*(.046+q*(.26+.11*streak));
 vec3 p=vec3(cos(ang)*r+streak*q*.116,q*1.89,sin(ang)*r);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(pixels*.023/max(.1,-mv.z),1.2,13.);
 a=(.11+.79*i)*(.25+position.y*.66);
 tint=mix(vec3(1.,.35,.1),vec3(.53,.35,1.),q);
 }`,
    `varying vec3 tint;varying float a;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(tint*exp(-16.*dot(q,q)),a);}`,
    lightBlend,
  );
  cloud(scene, m, generate(2200, () => [rnd(), rnd(), rnd()]).flat());
  const dust = moteField(ctx, 1500, [9, 3.8, 6], 0xb6abdc, 0.012, 0.41);
  const core = glints(scene, [[0, 0, 0, 2.8, 0xffc2ff]], pixels);
  const red = new T.PointLight(0xff2805, 2.1, 5),
    blue = new T.PointLight(0x455aff, 2.1, 5);
  scene.add(red, blue);
  const poses = [
    [0, 0.04, 0, 0.38, 0.21, 13.26, 41],
    [-3.69, 0, 0, 1.09, 0.24, 4.14, 40],
    [0, 0.22, 0, 0.31, -0.08, 5.8, 36],
    [0, 1.55, 0, -0.17, -0.62, 4.9, 36],
    [0, 0.21, 0, 0.055, 0.942, 13.51, 47],
  ];
  return {
    camera(s) {
      return orbit(poses, s, { yaw: 0.116, pitch: 0.026, zoom: 0.025 });
    },
    fit: (s, m, a) =>
      s.compact ? Math.max(1, Math.min(2.36, 1.04 / a)) : Math.max(0.986, 1.635 / a),
    limits: () => [-0.25, 1.53],
    constrain(p) {
      p[4] = Math.max(p[4], Math.asin(Math.max(-1, (-1.42 - p[1]) / p[5])));
    },
    frame(s, m) {
      const pump = s.channel !== 2,
        probe = s.channel !== 1;
      u.pumpOn.value = +pump;
      u.probeOn.value = +probe;
      u.x.value = m.position;
      u.probe.value = m.probe;
      u.spread.value = m.spread;
      u.t.value = s.t;
      u.streak.value = m.streak;
      u.signal.value = +probe;
      core.material.uniforms.power.value = probe
        ? 0.44 + Math.exp(-m.probe * m.probe * 1.4) * 1.5
        : 0.2;
      red.intensity = 2.1 * (1 - smooth(5.39, 6.3, Math.abs(m.position)));
      blue.intensity = 2.1 * (1 - smooth(5.39, 6.3, Math.abs(m.probe)));
      red.position.x = m.position;
      blue.position.x = m.probe;
      red.visible = pump;
      blue.visible = probe;
      dust(s.t);
    },
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  metal,
  mount,
  mesh,
  shade,
  pass,
  coords,
  sceneQuad,
  studio,
  seed,
  cloud,
  uniforms,
  orbit,
  tau,
  sin,
  cos,
  generate,
  sign,
  canvasMap,
  shadowBlob,
  tiled,
  mix,
  ease,
  smooth,
} from '../../shared/frontier/world.js';
import { parts, pitch } from './cell.js';
const holes = [];
for (let k = 0; k < 4; k++)
  for (let j = 0; j < 3; j++) {
    const a = (k * Math.PI) / 2;
    holes.push([1.89 * cos(a) - (j - 1) * 1.24 * sin(a), 1.89 * sin(a) + (j - 1) * 1.24 * cos(a)]);
  }
function frame(w, h, r, depth, aperture = false) {
  const s = new T.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  if (w > 4) {
    for (const [u, v] of holes) {
      const hole = new T.Path();
      hole.absarc(u, v, 0.12, 0, tau, true);
      s.holes.push(hole);
    }
  }
  if (aperture) {
    const path = new T.Path();
    path.moveTo(-1.41, -1.46);
    path.lineTo(-1.41, 1.46);
    path.lineTo(1.41, 1.46);
    path.lineTo(1.41, -1.46);
    path.closePath();
    s.holes.push(path);
  }
  const thick = depth > 0.1;
  const geo = new T.ExtrudeGeometry(s, {
    steps: 1,
    depth,
    curveSegments: 7,
    bevelEnabled: true,
    bevelThickness: thick ? 0.019 : 0.006,
    bevelSize: thick ? 0.018 : 0.005,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}
function materialPack() {
  const r = seed(793);
  const scratch = canvasMap(
    512,
    512,
    (c, w, h) => {
      c.fillStyle = '#858585';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = `rgba(${r() > 0.5 ? '0,0,0' : '255,255,255'},.082)`;
        c.fillRect(r() * w, r() * h, r() * w, 0.68);
      }
    },
    false,
  );
  tiled(scratch, 1, 1);
  const polished = metal(0xc3cdd5, 0.91, 0.29, { roughnessMap: scratch, roughness: 0.58 });
  const mat = metal(0x3b5063, 0.73, 0.39),
    seal = metal(0x182837, 0.16, 0.6),
    washer = metal(0x9ca9b5, 0.87, 0.26);
  const anode = metal(0xbb6941, 0.75, 0.32),
    cathode = metal(0x2b777d, 0.58, 0.37);
  return { polished, mat, seal, washer, anode, cathode };
}
function drawLayer(ctx, root, i, u, f) {
  const h = parts[i][1],
    casework = i === 0 || i === 8,
    bipolar = i === 1 || i === 7,
    meshLayer = i === 2 || i === 6;
  const b = ctx.fabric.batch(root, false),
    m = i < 4 ? f.anode : f.cathode;
  if (casework) {
    mesh(root, frame(4.27, 4.34, 0.27, h), i ? f.mat : f.polished);
    const side = i ? 1 : -1;
    for (const [z, y] of holes) {
      b.disc(side * 0.242, y, -z, 0.192, 0.076, f.washer, 28, 0, 0, Math.PI / 2);
      b.disc(side * 0.326, y, -z, 0.155, 0.14, f.polished, 6, 0, 0, Math.PI / 2);
      b.disc(side * 0.404, y, -z, 0.073, 0.024, f.seal, 6, 0, 0, Math.PI / 2);
    }
    for (const y of [-1.22, 1.22])
      for (const z of [-1.06, 1.06]) {
        b.disc(side * 0.33, y, z, 0.249, 0.25, f.polished, 24, 0, 0, Math.PI / 2);
        b.disc(side * 0.57, y, z, 0.176, 0.47, f.washer, 24, 0, 0, Math.PI / 2);
        for (let j = 0; j < 4; j++)
          b.hoop(side * (0.66 + j * 0.048), y, z, 0.181, 0.014, f.mat, 0, Math.PI / 2);
        b.disc(side * 0.812, y, z, 0.132, 0.011, f.seal, 24, 0, 0, Math.PI / 2);
      }
    for (let j = 0; j < 12; j++)
      b.round(side * 0.225, -0.66 + 0.113 * j, 0, 0.04, 0.046, 2.94, 0.015, i ? f.seal : f.washer);
    sign(
      root,
      i ? 'CATHODE  /  H₂' : 'O₂   /   ANODE',
      1.33,
      0.16,
      [side * 0.235, 0.867, 0],
      (side * Math.PI) / 2,
      '#e4ffff',
      0,
      true,
    );
  } else if (bipolar) {
    mesh(root, frame(4.14, 4.16, 0.19, h), m);
    for (const side of [-1, 1]) {
      b.round(side * (h * 0.5 + 0.009), 0, 0, 0.016, 3.07, 2.98, 0.006, f.seal);
      for (let j = 0; j < 29; j++) {
        const y = -1.366 + 0.097 * j;
        b.box(side * (h * 0.5 + 0.032), y, 0, 0.031, 0.055, 2.56, i === 1 ? f.anode : f.washer);
        b.box(
          side * (h * 0.5 + 0.032),
          y + 0.052,
          1.277 * (j % 2 ? 1 : -1),
          0.031,
          0.079,
          0.062,
          m,
        );
      }
      for (const y of [-1.5, 1.5]) {
        b.box(side * (h * 0.5 + 0.032), y, 0, 0.032, 0.05, 2.95, m);
        b.box(side * (h * 0.5 + 0.032), 0, y, 0.032, 3.05, 0.05, m);
      }
    }
  } else {
    const membrane = i === 4;
    mesh(
      root,
      frame(4.1, 4.12, 0.2, h, true),
      membrane ? metal(0xf8f5e2, 0.04, 0.65) : meshLayer ? f.seal : m,
    );
    const shader = shade(
      u,
      pass,
      coords +
        `
   uniform float moment,power;
   void main(){
    vec2 p=pos.xy;
    vec2 pitch=p*${meshLayer ? '18.' : '32.'};
    float hole=length(fract(pitch)-.5);
    float aa=min(.24,length(fwidth(pitch))*.4);
    float net=smoothstep(.253-aa,.314+aa,hole);
    float z=sin(15.*p.y+moment+cos(11.*p.x-moment))+sin(8.*p.x-.54*moment);
    vec3 c=${membrane ? 'vec3(.15,.83,.75)*(.89+.105*z*power)+.21' : meshLayer ? 'mix(vec3(.018,.026,.041),vec3(.39,.45,.48),net)' : i < 4 ? 'mix(vec3(.084,.028,.012),vec3(.71,.33,.09),net)' : 'mix(vec3(.023,.064,.09),vec3(.12,.39,.42),net)'};
    gl_FragColor=vec4(c,${membrane ? '.81' : meshLayer ? '.37+.63*net' : '.4+.5*net'});
   }`,
      { side: T.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false },
    );
    const g = new T.PlaneGeometry(2.85, 2.94);
    mesh(root, g, shader, 0, 0, 0, false).rotation.y = Math.PI / 2;
  }
  b.flush();
}
function particles(ctx, u) {
  const random = seed(86);
  const p = shade(
    u,
    `attribute float kind;
 uniform float moment,power,pixels,gap,mode,section;varying float type,mask,weight;
 void main(){
  type=kind;
  float travel=fract(position.x+moment*(.33+.17*position.z));
  float side=kind==1.?-1.:1.;
  // Keep visible bubbles outside the machined lands, on the membrane side.
  float x=kind==0.?(travel-.5)*(.32+gap*2.35):side*(.13+gap*3.);
  float y=position.y,z=position.z*2.48-1.24;
  if(kind>.5){
   float row=floor(position.z*28.);
   y=-1.318+row*.097;
   z=mix(-1.23,1.23,mod(row,2.)==0.?travel:1.-travel);
  }
  vec3 point=vec3(x,y,z)+vec3(.008*sin(moment*3.+z*5.),.006*sin(moment*7.+x),.019*cos(moment+4.*y));
  vec4 mv=modelViewMatrix*vec4(point,1.);
  mask=step(fract(position.x*129.+position.z*37.),power)*step(.0,-mv.z)*step(.0001,power);
  if(mode>.5&&mode<1.5&&kind!=0.)mask=0.;
  if(mode>1.5&&kind==0.)mask=0.;
  if(section==2.&&kind!=1.)mask=0.;
  if(section==4.&&kind!=2.)mask=0.;
  if(section==3.&&kind!=0.)mask=0.;
  weight=smoothstep(.0,.11,travel)*(1.-smoothstep(.84,1.,travel));
  gl_PointSize=clamp(pixels*(.048+fract(position.z*37.)*.052)*projectionMatrix[1][1]*.49/max(.05,-mv.z),1.,42.);
  gl_Position=projectionMatrix*mv;
 }`,
    `varying float type,mask,weight;
 void main(){
  vec2 uv=gl_PointCoord*2.-1.;float r=length(uv);if(r>1.||mask<.5)discard;
  vec3 tint=type<.5?vec3(.0,.94,.8):(type<1.5?vec3(.98,.18,.02):vec3(.015,.34,.96));
  float rim=smoothstep(.59,.96,r);float shine=exp(-24.*dot(uv+.32,uv+.32));
  gl_FragColor=vec4(tint*(.71+rim)+vec3(1.9*shine),weight*(.86+.14*rim));
 }`,
    { transparent: true, depthWrite: false },
  );
  const spray = cloud(
    ctx.scene,
    p,
    generate(1230, () => [random(), (random() - 0.5) * 2.64, random()]).flat(),
    { kind: [generate(1230, (i) => (i < 480 ? 0 : i < 730 ? 1 : 2)), 1] },
  );
  spray.renderOrder = 7;
}
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx, {
    sky: 0xe3f6ff,
    ground: 0xb7b6ae,
    power: 1.44,
    intensity: 2.28,
    edge: 1.61,
    env: 0.84,
  });
  Object.assign(ctx.settings, {
    exposure: 1.1,
    grain: 0.35,
    ao: 0.97,
    vignette: 0.23,
    bloom: 0.067,
  });
  sceneQuad(
    scene,
    `void main(){
 vec3 c=mix(vec3(.46,.65,.71),vec3(1.35,1.48,1.49),smoothstep(.15,1.,st.y));
 vec2 grid=abs(fract((st-.5)*vec2(86.,48.))-.5);
 float mask=(1.-smoothstep(.0,.061,min(grid.x,grid.y)))*.037;
 gl_FragColor=vec4(c+mask,1.);
 }`,
  );
  const u = uniforms({ moment: 0, gap: 0, mode: 0, power: 1, section: 0 });
  u.pixels = ctx.pixels;
  const finish = materialPack(),
    layers = parts.map((_, i) => {
      const g = mount(scene);
      drawLayer(ctx, g, i, u, finish);
      return g;
    });
  const shadow = shadowBlob(scene, 0, -2.29, 0, 8.4, 5, 0.52, 0x172435);
  const box = mount(scene);
  const f = ctx.fabric.batch(box, false);
  for (const y of [-2.24, 2.24])
    for (const z of [-2.27, 2.27])
      for (let j = 0; j < 2; j++)
        f.box(
          0.0,
          y * (1 - j * 0.092),
          z * (0.902 + j * 0.098),
          0.12,
          j ? 0.426 : 0.043,
          j ? 0.046 : 0.426,
          0x03988e,
        );
  f.flush();
  const rods = mount(scene),
    tieMetal = metal(0x9ca9b5, 0.87, 0.26, { transparent: true, depthWrite: false }),
    sides = ctx.fabric.batch(rods, false);
  for (const [z, y] of holes) sides.disc(0, y, -z, 0.072, 2, tieMetal, 10, 0, 0, Math.PI / 2);
  sides.flush();
  particles(ctx, u);
  let opening, travel;
  const duration = 2.16;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const cameras = [
    [0, 0.04, 0, 0.662, 0.28, 16.36, 35.5],
    [0, 0, 0, 1.02, 0.26, 12.6, 36],
    [-1.8, 0, 0, 0.98, 0.09, 9.01, 37],
    [0, 0.1, 0, 0.27, 0.02, 5.67, 39],
    [0, 0.1, 0, -1.028, 0.27, 9.37, 36],
  ];
  return {
    visit(s, from, to) {
      // Let the camera clear the end plates before they move apart.
      travel =
        from !== to && from < 2 && to < 2 && !reduced.matches && opening !== undefined
          ? { at: 0, from: opening, to: s.spread }
          : null;
    },
    camera(s, m) {
      const pose = orbit(cameras, s, { speed: 0.19, yaw: 0.065, pitch: 0.021, zoom: 0.022 });
      if (s.view === 0)
        pose[5] = 12.2 + (travel || reduced.matches ? s.spread : (opening ?? s.spread)) * 0.062;
      if (s.view === 2 || s.view === 4) {
        const i = s.view === 2 ? 1 : 7;
        pose[0] = m.spots[i];
        pose[3] = s.view === 2 ? 0.92 : -0.93;
      }
      if (s.view === 3) pose[3] = 0.38 + 0.03 * sin(s.t * 0.21);
      return pose;
    },
    pick(ray) {
      const hits = ray.intersectObjects(
        layers.filter((layer) => layer.visible),
        true,
      );
      if (!hits.length) return;
      let node = hits[0].object;
      while (node && node.parent !== scene) node = node.parent;
      const index = layers.indexOf(node);
      if (index >= 0) return 'layer:' + index;
    },
    frame(s, m, dt, pose) {
      if (travel && (s.spread !== travel.to || reduced.matches)) travel = null;
      if (opening === undefined || s.view >= 2 || reduced.matches) opening = s.spread;
      else if (travel) {
        travel.at += dt;
        opening = mix(travel.from, travel.to, ease(travel.at / duration));
        if (travel.at >= duration) travel = null;
      } else opening = mix(opening, s.spread, 1 - Math.exp(-dt * 10));
      if (Math.abs(opening - s.spread) < 0.09) opening = s.spread;
      u.section.value = s.view;
      u.moment.value = s.t;
      u.gap.value = opening * 0.0118;
      u.power.value = m.flow;
      u.mode.value = s.channel;
      const cut = s.view === 2 || s.view === 3 || s.view === 4;
      layers.forEach((g, i) => {
        g.position.x = pitch(i, opening);
        g.visible =
          s.view === 2
            ? i <= 1
            : s.view === 3
              ? Math.abs(i - 4) <= 1
              : s.view === 4
                ? i >= 7
                : true;
      });
      box.position.x = pitch(s.layer, opening);
      box.visible = !cut && s.view !== 1;
      rods.scale.x = pitch(8, opening) + 0.2;
      tieMetal.opacity = 1 - smooth(7, 32, opening);
      rods.visible = opening < 32 && !cut;
      shadow.scale.x = 0.51 + opening * 0.0069;
      shadow.visible = pose[4] > 0;
      return opening !== s.spread || Boolean(travel);
    },
    transition: duration,
    dissolve: (a, b) => a >= 2 || b >= 2,
  };
}

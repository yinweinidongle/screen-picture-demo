/* SPDX-License-Identifier: MIT */
import {
  T,
  V,
  mesh,
  mount,
  metal,
  canvasMap,
  join,
  tau,
  seed,
  generate,
  color,
  shade,
  pass,
  coords,
  veil,
  shape,
  cloud,
  uniforms,
  studio,
  sceneQuad,
  shadowBlob,
  orbit,
  rail,
  currents,
  sin,
  cos,
} from '../../shared/frontier/world.js';
function coating() {
  return canvasMap(1536, 1536, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, '#eaff70');
    f.addColorStop(0.53, '#bde741');
    f.addColorStop(1, '#6ca438');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#213119';
    g.fillRect(0, 26, w, 9);
    g.fillRect(0, h - 41, w, 8);
    g.fillRect(235, 100, 3, 1336);
    g.font = '900 61px Arial';
    g.fillText('+', 84, 166);
    g.fillText('−', 84, h - 142);
    g.font = '900 258px Arial';
    g.fillText('Li⁺', 305, 385);
    g.font = 'bold 38px Arial';
    g.fillText('CYLINDRICAL    /    CELL', 319, 477);
    g.font = 'bold 208px Arial';
    g.fillText('01', 320, 1309);
    g.font = 'bold 31px monospace';
    g.fillText('ENERGY  LAB', 320, 1368);
    g.fillRect(307, 535, 900, 4);
    g.fillRect(307, 1070, 900, 4);
    for (let i = 0; i < 74; i++) g.fillRect(307 + i * 12, 590, 3 + ((i * 71) % 6), 92);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 29; j++) g.fillRect(318 + 31 * j, 775 + 31 * i, 4, 4);
    g.save();
    g.translate(1231, 1260);
    g.rotate(-Math.PI / 2);
    g.font = 'bold 65px Arial';
    g.fillText('LITHIUM ION', 0, 0);
    g.restore();
  });
}
function winding(ctx, u) {
  const { scene, fabric } = ctx;
  const battery = mount(scene, -0.95, 0, 0);
  battery.rotation.set(0.09, 0.28, 0.45);
  const common = fabric.batch(battery, false),
    steel = metal(0xc5d1d7, 0.89, 0.245),
    poly = metal(0x171b1c, 0.12, 0.29),
    nickel = metal(0xb2b5a6, 0.84, 0.42),
    copper = metal(0xdc8552, 0.78, 0.28),
    black = metal(0x2c2d30, 0.4, 0.31),
    sep = metal(0xf3f2d9, 0.16, 0.47);
  const shell = mesh(
    battery,
    new T.CylinderGeometry(1.335, 1.335, 6.08, 104, 1, true, 1.16, tau - 1.115),
    steel,
    0,
    -0.45,
    0,
    false,
  );
  shell.material.side = T.DoubleSide;
  const skin = metal(0xffffff, 0.21, 0.49, { map: coating() });
  const wrap = mesh(
    battery,
    new T.CylinderGeometry(1.36, 1.36, 5.81, 110, 1, true, 1.22, tau - 1.244),
    skin,
    0,
    -0.45,
    0,
    false,
  );
  skin.side = T.DoubleSide;
  skin.map.wrapS = T.RepeatWrapping;
  skin.map.repeat.x = 1.55;
  skin.map.offset.x = -1.083;
  for (const y of [-3.48, 2.58]) {
    common.hoop(0, y, 0, 1.31, 0.06, steel, Math.PI / 2, 0, 0, 76);
    common.hoop(0, y - (y > 0 ? 0.074 : -0.074), 0, 1.33, 0.03, poly, Math.PI / 2, 0, 0, 76);
  }
  common.disc(0, -3.53, 0, 1.315, 0.12, steel, 84);
  common.disc(0, -3.612, 0, 1.07, 0.085, nickel, 56);
  common.disc(0, -0.32, 0, 0.169, 6.14, poly, 24);
  // Four continuous spiral sheets with separate exposed edges.
  for (const [j, m] of [black, copper, sep, nickel].entries()) {
    const turn = (u, v, edge) => {
      const a = u * tau * 12 + 0.285 + j * 0.038,
        r = 0.2 + 0.963 * u + 0.018 * j + (edge ? v * 0.016 : 0);
      return [r * sin(a), edge ? 2.678 : (v - 0.5) * 5.92 - 0.282, r * cos(a)];
    };
    const geom = join([
      shape(768, 1, (u, v) => turn(u, v, false)),
      shape(768, 1, (u, v) => turn(u, v, true)),
    ]);
    const mat = m.clone();
    mat.side = T.DoubleSide;
    mesh(battery, geom, mat, 0, 0, 0, false);
  }
  const crown = mount(battery),
    b = fabric.batch(crown, false);
  b.disc(0, 0, 0, 1.21, 0.145, sep, 64);
  b.hoop(0, 0.073, 0, 1.026, 0.044, copper, Math.PI / 2);
  b.disc(0, 0.19, 0, 0.87, 0.124, copper, 56);
  b.disc(0, 0.33, 0, 1.196, 0.107, poly, 64);
  b.disc(0, 0.469, 0, 1.28, 0.14, nickel, 64);
  b.hoop(0, 0.49, 0, 1.28, 0.084, steel, Math.PI / 2);
  b.disc(0, 0.627, 0, 0.67, 0.25, steel, 60);
  b.disc(0, 0.78, 0, 0.626, 0.088, steel, 64);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    b.box(0.663 * cos(a), 0.66, 0.663 * sin(a), 0.081, 0.103, 0.25, poly, 0, -a);
    b.box(0.971 * cos(a), 0.548, 0.971 * sin(a), 0.262, 0.023, 0.058, poly, 0, -a);
  }
  b.box(0, 0.83, 0, 0.45, 0.015, 0.061, poly);
  b.box(0, 0.83, 0, 0.061, 0.015, 0.45, poly);
  b.flush();
  const foil = mount(battery);
  const foils = [0xbb7945, 0x212933, 0xe3edec, 0x647884, 0xc1ced3];
  for (let j = 0; j < 5; j++) {
    const geom = shape(64, 3, (a, b) => {
      const x = 0.32 + a * 3.65,
        y = (b - 0.5) * 5.03 - 0.24 + a * 0.23,
        z = 1.1 + 0.105 * cos(a * 5.3) + a * a * (1.39 - j * 0.66) - 0.054 * j;
      return [x, y, z];
    });
    const mat = shade(
      { tint: { value: color(foils[j]) }, index: { value: j }, ...u },
      pass,
      coords +
        `
    uniform vec3 tint;uniform float index,travel;
    void main(){
      float stripe=sin(st.x*1420.+st.y*12.);
      float grain=fract(sin(dot(floor(st*721.),vec2(11.27,72.73)))*43567.);
      float side=.55+.45*cos(st.x*8.+index*.6);
      vec3 base=tint*(.76+.28*grain+.052*stripe)*(.31+side);
      if(index==1.||index==3.)base*=.62+.83*grain;
      if(index==2.)base+=vec3(.08,.15,.16)*sin(st.y*450.);
      float shine=pow(.5+.5*cos(st.x*6.3+index*.55+.22*sin(travel)),15.);
      base+=vec3(.7,.82,.95)*shine*.23;
      gl_FragColor=vec4(base,1.);
    }`,
      { side: T.DoubleSide },
    );
    mesh(foil, geom, mat, 0, 0, 0, false);
  }
  common.flush();
  const group = mount(scene);
  const floor = shadowBlob(group, -0.1, -4.15, 0, 8.3, 3.82, 0.92, 0x000000);
  battery.updateMatrixWorld();
  const cap = battery.localToWorld(V([0, 4.198, 0])).toArray(),
    base = battery.localToWorld(V([0, -3.61, 0])).toArray();
  const path = [
    cap,
    [-3.01, 4.35, -0.6],
    [-4.62, 3.5, -0.2],
    [-4.86, -1.54, 0.12],
    [-3.5, -3.98, 0.16],
    [0.23, -3.98, base[2]],
    base,
  ];
  const lead = rail(group, path, 0.03, metal(0xb3ff67, 0.38, 0.49), 70, false, true);
  const pin = mesh(
    battery,
    new T.CylinderGeometry(0.026, 0.026, 0.63, 10),
    lead.material,
    0,
    3.885,
    0,
    false,
  );
  const current = currents(group, [lead.userData.curve], {
    tint: 0xbfff54,
    base: 0.1,
    width: 7,
    glow: 2.67,
    segments: 90,
    radius: 0.055,
    speed: 0.79,
  });
  return { battery, group, foil, crown, current, floor, lead, pin };
}
function fine(ctx, u) {
  const group = mount(ctx.scene),
    b = ctx.fabric.batch(group, false),
    r = seed(769);
  const ball = metal(0xffffff, 0.42, 0.25),
    edge = metal(0x828d98, 0.66, 0.34);
  for (let side of [-1, 1]) {
    b.box(side * 4.18, 0, 0, 0.149, 5.41, 3.69, side === 1 ? 0xc67d4b : 0xafc4cd);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 14; j++)
        for (let k = 0; k < 3; k++) {
          const x = side * (2.39 + 0.69 * k + 0.17 * r()),
            y = -2.44 + j * 0.37 + (i % 2) * 0.101,
            z = (i - 4) * 0.389;
          const v = side > 0 ? 0.131 : 0.146;
          b.ball(
            x,
            y,
            z,
            v,
            v,
            v,
            [ball, side < 0 ? (k % 2 === 0 ? 0x97b9ce : 0x417197) : 0x41434b],
            8,
          );
          if (j < 13) b.pipe([x, y, z], [x, y + 0.37, z], 0.026, edge, 5);
          if (k !== 2) b.pipe([x, y, z], [x + side * 0.706, y, z], 0.025, edge, 5);
        }
  }
  b.flush();
  const film = shade(
    u,
    pass,
    coords +
      `
 void main(){vec2 d=fract(st*vec2(23.,31.))-.5;if(length(d)<.327)discard;
 gl_FragColor=vec4(.62,.81,.79,.47+.24*length(d));}`,
    veil,
  );
  const membrane = mesh(group, new T.PlaneGeometry(3.7, 5.44), film, 0, 0, 0, false);
  membrane.rotation.y = 1.5708;
  const dots = shade(
    u,
    `uniform float travel,charge,pixels,flow;
 attribute float index;varying float strength;
 void main(){
 float f=fract(position.z+travel*.63);
 vec3 p=vec3(index<charge?3.48:-3.48,position.y,position.x);
 p.x+=.39*cos(index*91.)+.047*sin(travel*3.+index);
 if(index>239.){p.x=mix(-2.57,2.57,f);p.y+=.1*cos(13.*f+index);p.z+=.16*sin(9.*f+index);}
 vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
 gl_PointSize=clamp(pixels*.142/max(.01,-q.z),1.,82.);strength=index>239.?flow:.87;
 }`,
    `varying float strength;
 void main(){vec2 a=gl_PointCoord*2.-1.;float d=length(a);if(d>1.||strength<.1)discard;
 float lit=sqrt(max(0.,1.-d*d));vec3 col=vec3(.41,1.,.03)*(.46+lit)+vec3(pow(max(0.,1.-length(a+.24)),6.)*1.7);
 if((abs(a.x)<.066||abs(a.y)<.066)&&max(abs(a.x),abs(a.y))<.41)col*=.08;
 gl_FragColor=vec4(col,1.);}`,
  );
  cloud(group, dots, generate(324, (i) => [(r() - 0.5) * 3.24, (r() - 0.5) * 4.93, r()]).flat(), {
    index: [generate(324, (i) => i), 1],
  });
  const wire = [
    [-4.12, 0.96, 0],
    [-4.94, 2.32, 0],
    [-3.88, 3.59, 0],
    [3.79, 3.59, 0],
    [4.94, 2.32, 0],
    [4.12, 0.96, 0],
  ];
  const lead = rail(group, wire, 0.039, edge, 72, false, true);
  const current = currents(group, [lead.userData.curve], {
    tint: 0xff964f,
    glow: 5,
    base: 0.27,
    width: 10,
    speed: 1,
    radius: 0.058,
    segments: 96,
  });
  return { group, current, lead };
}
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx, { power: 0.96, env: 1.12, key: 0xdbe6ff, intensity: 2.2, rim: 0xe9ff94, edge: 3.48 });
  Object.assign(ctx.settings, {
    exposure: 1.26,
    bloom: 0.15,
    ao: 0.99,
    threshold: 1.1,
    vignette: 0.9,
  });
  sceneQuad(
    scene,
    `void main(){vec2 p=st-vec2(.48,.51);vec3 rgb=vec3(.004,.006,.007)+vec3(.053,.072,.084)*exp(-10.*dot(p,p));
 float k=.5+.5*sin(1470.*(st.x+st.y));rgb+=k*.0015;gl_FragColor=vec4(rgb,1.);}`,
  );
  const u = uniforms({ travel: 0, charge: 0, flow: 1 });
  u.pixels = ctx.pixels;
  const model = winding(ctx, u),
    micro = fine(ctx, u);
  const poses = [
    [0.018, 0.23, 0.46, 0.203, 0.36, 16.69, 39],
    [1.28, 0.29, 0.71, 1.32, 0.34, 14.74, 39],
    [0, 0.36, 0, 0.19, 0.14, 15.93, 39],
    [-2.32, 0.1, 0, -0.73, 0.09, 6.24, 42],
    [0, 0.34, 0, 0.033, 1.01, 15.32, 46],
  ];
  return {
    camera(s, m) {
      const p = orbit(poses, s, { yaw: 0.12, speed: 0.132, zoom: 0.034, pitch: 0.036 });
      if (s.view === 3) {
        p[0] = s.electrode * 2.66;
        p[3] = -s.electrode * 0.49;
      }
      return p;
    },
    dissolve: (a, b) => a < 2 !== b < 2,
    frame(s, m) {
      const fine = s.view >= 2;
      model.battery.visible = model.group.visible = !fine;
      micro.group.visible = fine;
      model.lead.visible = micro.lead.visible = s.circuit;
      model.pin.visible = !s.explode && s.circuit;
      model.foil.visible = s.unroll;
      model.crown.position.y = 2.78 + (s.explode ? 0.61 : 0);

      for (const c of [model.current, micro.current]) {
        c.tick(s.chargeFlow * 2.5);
        c.obj.visible = m.moving && s.circuit;
      }
      u.travel.value = s.chargeFlow;
      u.charge.value = m.negative;
      u.flow.value = m.moving ? 1 : 0;
    },
    labels(s, m) {
      if (s.view !== 2) return [];
      return [-1, 0, 1].map((j, i) => ({
        id: 'electrode' + i,
        name: ['正极', '隔膜', '负极'][i],
        at: [j * 3.18, 2.13, 1.7],
        cmd: i === 1 ? 'view:4' : 'side:' + j,
      }));
    },
  };
}

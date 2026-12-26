/* SPDX-License-Identifier: MIT */
import {
  T,
  uniforms,
  noise,
  shade,
  sceneQuad,
  mesh,
  mount,
  attr,
  tau,
  cos,
  sin,
  orbit,
  seed,
  color,
  cloud,
  lightBlend,
  generate,
  mix,
} from '../../shared/frontier/world.js';
import { vertex, fragment } from './tissue.js';
function ribbons(count, cols, rows) {
  const g = new T.BufferGeometry(),
    uv = [],
    idx = [],
    strands = [];
  for (let strip = 0; strip < count; strip++) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const a = strands.length,
          b = a + cols + 1;
        strands.push(strip);
        uv.push(i / cols, j / rows);
        if (i < cols && j < rows) idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
  }
  g.setIndex(idx);
  attr(g, 'uv', uv, 2);
  attr(g, 'strand', strands);
  attr(g, 'position', new Float32Array(strands.length * 3), 3);
  return g;
}
const palettes = [
  [0x116dcc, 0x37d9ff, 0xff4720],
  [0x282bec, 0x58eaff, 0x578fff],
  [0x351bd2, 0x824fff, 0xfd3b78],
];
export function create(ctx) {
  const { scene, cheap } = ctx;
  Object.assign(ctx.settings, {
    bloom: 0.39,
    threshold: 0.54,
    exposure: 0.96,
    ao: 0,
    vignette: 1.19,
  });
  const water = uniforms({ seconds: 0 });
  sceneQuad(
    scene,
    noise +
      `
 uniform float seconds;
 void main(){
 vec3 d=normalize(ray);
 float h=clamp(.38+.93*d.y,0.,1.);
 vec2 p=vec2(d.x/(1.36+d.y),d.z/(1.36+d.y));
 float haze=fb2(p*4.+seconds*.012);
 float shafts=n2(vec2(p.x*37.+seconds*.15,p.y*4.))*.36+.64*n2(vec2(p.x*13.,p.y*3.-seconds*.041));
 vec3 c=mix(vec3(.0009,.0035,.016),vec3(.001,.05,.119),h*h);
 c+=vec3(.001,.105,.19)*haze*(.3+h*1.2)*smoothstep(.13,.95,shafts);
 c+=vec3(.001,.029,.083)*exp(-length(st-vec2(.38,.88))*5.);
 gl_FragColor=vec4(c,1.);
 }`,
    water,
  );
  const pigment = uniforms({
    turns: 0,
    seconds: 0,
    current: 1,
    cool: color(0),
    hot: color(0),
    core: color(0),
  });
  const detail = cheap ? 0.62 : 1;
  const stock = [
    ['UMBRELLA', 1, 192, 55],
    ['GUT', 1, 148, 30],
    ['LACE', 8, 9, 120],
    ['THREAD', 102, 2, 72],
  ];
  const schools = [false, true].map((small) =>
    stock.map(([key, count, c, r]) => [
      key,
      ribbons(
        small ? Math.max(1, Math.ceil(count * 0.35)) : count,
        small ? Math.ceil(c * 0.4) : Math.max(2, Math.ceil(c * detail)),
        small ? Math.ceil(r * 0.41) : Math.ceil(r * detail),
      ),
    ]),
  );
  const specimens = generate(10, (i) => {
    const body = mount(scene);
    const u = {
      ...pigment,
      ...uniforms({ gain: i ? 0.067 + 0.035 * (i % 3) : 0.84, seedId: i * 0.329 }),
    };
    for (const [name, geo] of schools[i ? 1 : 0]) {
      const mat = shade(u, vertex, fragment, {
        ...lightBlend,
        defines: { [name]: 1 },
        side: T.DoubleSide,
        depthTest: false,
      });
      mat.forceSinglePass = true;
      const o = mesh(body, geo, mat, 0, 0, 0, false);
      o.name = name;
      o.frustumCulled = false;
    }
    return { body, u };
  });
  const dust = seed(239);
  const count = cheap ? 1600 : 4700;
  const flecks = cloud(
    scene,
    shade(
      { ...pigment, pixels: ctx.pixels },
      `
 uniform float seconds,pixels,current;attribute float code;varying float density,blur;
 void main(){
 float t=seconds, l=fract(code*.775);
 vec3 q=position+vec3(.36*cos(t*.54+code)*current,.49*sin(t*.42+code*10.),.32*sin(t*.31+code));
 vec4 mv=modelViewMatrix*vec4(q,1.);
 gl_Position=projectionMatrix*mv;
 float size=(.011+.057*l)*pixels/max(-mv.z,.1);
 blur=smoothstep(4.,9.,size);
 gl_PointSize=clamp(size*(1.+blur*2.),1.,48.);
 density=(.043+.84*pow(l,4.))*(.74+.26*cos(code*6.+t))*(1.-blur*.95);
 }`,
      `varying float density,blur; void main(){float r=length(gl_PointCoord-.5)*2.;
 float s=exp(-r*r*6.)+.07*exp(-324.*(r-.79)*(r-.79))*blur;
 gl_FragColor=vec4(vec3(.47,.86,1.)*s*density,1.);}`,
      lightBlend,
    ),
    generate(count, () => [(dust() - 0.5) * 29, (dust() - 0.5) * 26, (dust() - 0.5) * 26]).flat(),
    { code: [generate(count, () => dust() * 53), 1] },
  );
  const hero = specimens[0].body;
  const focus = (x, y, z) =>
    new T.Vector3(x, y, z).applyQuaternion(hero.quaternion).add(hero.position).toArray();
  const offsets = [
    [-5.18, 2.13, -5, 0.62],
    [5.24, -3.21, -6, 0.72],
    [7.92, 3.19, -12, 0.55],
    [-2.3, -4.76, -8, 0.83],
    [1.5, 6, -6, 0.63],
    [-6.75, -2.1, -3, 0.46],
    [5.5, 1.83, -4, 0.39],
    [-0.6, 3, -15, 0.56],
    [3.5, -0.2, -13, 0.32],
  ];
  return {
    camera(s, m) {
      const t = s.t;
      hero.rotation.set(
        0.13 + 0.055 * sin(0.44 * t),
        0.07 * sin(t * 0.53),
        -0.45 + 0.053 * sin(0.48 * t),
      );
      hero.position.set(
        0.18 + 0.15 * sin(0.28 * t),
        -0.041 + 0.15 * sin(0.36 * t) + 0.092 * cos(m.wave - 0.97),
        0,
      );
      const at = (p, yaw, pitch, d, fov) => [...focus(...p), yaw, pitch, d, fov];
      return orbit(
        [
          [0, 0.06, 0, 0.11, 0.063, 8.75, 41],
          at([0, 1.54, 0], 1.45, 1.05, 5.82, 38),
          at([-0.07, 0.07, 0], -0.78, -0.53, 5.37, 47),
          at([0.89, 1.23, 0.39], 0.87, 0.19, 2.39, 44),
          [0, -0.18, -2.5, -0.12, 0.08, 15.77, 46],
        ],
        s,
        { yaw: 0.071, pitch: 0.02, zoom: 0.019 },
      );
    },
    fit(s, m, a) {
      return a < 0.86 ? Math.min(1.56, 0.71 / a) : 1;
    },
    frame(s, m) {
      const t = s.t;
      pigment.turns.value = s.turn;
      water.seconds.value = pigment.seconds.value = s.clock;
      pigment.current.value = 0.21 + s.drift * 0.016;
      const [cool, core, hot] = palettes[s.palette];
      pigment.hot.value.setHex(hot);
      pigment.cool.value.setHex(cool);
      pigment.core.value.setHex(core);
      specimens.forEach(({ body, u }, i) => {
        if (i) {
          const [x, y, z, size] = offsets[i - 1];
          body.position.set(
            x + 0.38 * cos(i + t * 0.17),
            y + 0.53 * sin(i * 4 + t * 0.37) + 0.092 * cos(m.wave - 0.97 + i * 0.329 * tau),
            z,
          );
          body.scale.setScalar(size);
          body.rotation.set(0.15 * cos(i * 24), 0.4 * i, 0.68 * cos(i * 4 + t * 0.23));
          u.gain.value = (s.view === 4 ? 0.31 : 0.055) * (0.65 + 0.16 * (i % 3));
        }
        body.children[3].visible = s.filament;
      });
      flecks.visible = true;
    },
    labels(s) {
      return s.labels
        ? [
            { id: 'bell', name: '伞体', sub: '收缩与舒张', cmd: 'aim:1', at: focus(0, 2.35, 0) },
            { id: 'mouth', name: '口腕', cmd: 'aim:2', at: focus(-0.15, -0.55, 0.19) },
            { id: 'rim', name: '伞缘', cmd: 'aim:3', at: focus(1.28, 1.38, 0.04) },
          ]
        : [];
    },
  };
}

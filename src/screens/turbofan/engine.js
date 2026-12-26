/* SPDX-License-Identifier: MIT */
import {
  T,
  mount,
  tau,
  sin,
  cos,
  rail,
  lit,
  spine,
  samples,
  generate,
  mix,
  shade,
  noise,
} from '../../shared/frontier/world.js';
import { finish, polar, fasteners, turned, lathe, pack, ring, blade, vanes } from './alloy.js';

const cut = 1.69,
  end = tau - 0.83;
export const offsets = [2.55, 1.47, 0.46, -0.47, -1.34, -2.32];
function jacket(group, skin, lining, profile, cutSide, edge) {
  const [lo, hi] = cutSide ? [end, cut + tau] : [cut, end];
  const pieces = [[], []];
  for (const [z1, r1, z2, r2] of profile) {
    pieces[0].push(
      turned(
        [
          [z1, r1],
          [z2, r2],
        ],
        lo,
        hi,
        72,
      ),
    );
    pieces[1].push(
      turned(
        [
          [z1, r1 - 0.073],
          [z2, r2 - 0.073],
        ],
        lo,
        hi,
        72,
      ),
    );
  }
  for (const [z, r] of [[...profile[0]], profile.at(-1).slice(2)])
    pieces[0].push(
      turned(
        [
          [z, r],
          [z, r - 0.073],
        ],
        lo,
        hi,
        72,
      ),
    );
  pack(group, skin, pieces[0]);
  pack(group, lining, pieces[1]);
  if (!cutSide) {
    pack(
      edge.parent,
      edge.mat,
      [lo, hi].flatMap((a) =>
        profile.map(([z, r, z1, r1]) =>
          turned(
            [
              [z, r],
              [z, r - 0.073],
              [z1, r1 - 0.073],
              [z1, r1],
            ],
            a - 0.007,
            a + 0.007,
            2,
          ),
        ),
      ),
    );
    for (const a of [lo, hi]) {
      const q = profile.map(([z, r]) => polar(r - 0.034, a, z)),
        tail = profile.at(-1);
      q.push(polar(tail[3] - 0.034, a, tail[2]));
      rail(edge.parent, q, 0.036, edge.mat, q.length * 6);
    }
  }
}

function combustor(parent, heat) {
  const u = { fire: heat.power, clock: heat.clock };
  const fire = shade(
    u,
    `varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    noise +
      `
 uniform float fire,clock;varying vec2 st;
 void main(){
  float a=st.x*6.283185;
  vec2 q=vec2(sin(a),cos(a));
  float h=st.y;
  float wobble=sin(a*18.+1.61*sin(16.*h-clock*4.+a*6.));
  float jet=.45+.55*cos(a*18.+wobble*.36);
  float field=sin(33.*h-8.*clock+wobble)+sin(54.*a+7.*h-clock);
  float light=(.56+.49*jet+.075*field)*smoothstep(-.1,.21,h)*(1.-.54*smoothstep(.47,.94,h));
  vec3 c=mix(vec3(.95,.043,.002),vec3(3.58,1.21,.162),smoothstep(.25,1.04,light));
  gl_FragColor=vec4(c*(.24+.79*fire),1.);
 }`,
    { side: T.DoubleSide },
  );
  lathe(
    parent,
    fire,
    [
      [-0.67, 0.71],
      [-0.88, 0.808],
      [-1.22, 0.815],
      [-1.56, 0.734],
      [-1.68, 0.692],
    ],
    0,
    tau,
    108,
  );
}

export function assemble(ctx, heat) {
  const { scene, fabric } = ctx;
  const groups = generate(6, () => mount(scene));
  const [front, booster, compressor, burner, turbine, tail] = groups;
  const close = [],
    rims = [];
  const low = [mount(front), mount(booster), mount(turbine)];
  const high = [mount(compressor), mount(turbine)];
  const mat = (...args) => finish(args[0], heat, ...args.slice(1));
  const bladeMetal = mat(0x7d96aa, 0.91, 0.021),
    bright = mat(0xbfc8ce, 0.94, 0.012),
    titanium = mat(0x8395a5, 0.76),
    shadow = mat(0x344454, 0.53),
    rubber = mat(0x172231, 0.23);
  const shell = mat(0x19465b, 0.47, 0.008),
    enamel = mat(0x0a2131, 0.33, 0.007);
  const nickel = mat(0xcca97e, 0.85),
    ceramic = mat(0x765939, 0.76),
    copper = mat(0xbe602d, 0.47),
    orange = mat(0xff5308, 0.16, 0.006);
  const edge = lit(0xf58b3a, 1.44);
  const rotorBlade = blade(),
    guideBlade = blade(false, true);
  const statics = groups.map((g) => fabric.batch(g, false));
  const [fan, lp, hp, can, hpt, exit] = statics;
  const spinning = [...low, ...high].map((g) => fabric.batch(g, false));
  const [main, lc, lt, hc, ht] = spinning;
  const cowl = (group, finish, lining, profile) => {
    const other = mount(group),
      outline = mount(group);
    jacket(group, finish, lining, profile, false, { parent: outline, mat: edge });
    jacket(other, finish, lining, profile, true);
    close.push(other);
    rims.push(outline);
    return other;
  };
  // Fan inlet, rolled lip and abradable lining.
  lathe(
    front,
    bright,
    [
      [2.94, 1.934],
      [3.14, 1.934],
      [3.32, 1.96],
      [3.398, 1.99],
      [3.427, 2.038],
      [3.399, 2.1],
      [3.304, 2.16],
      [3.1, 2.196],
      [2.945, 2.204],
      [2.94, 1.934],
    ],
    0,
    tau,
    150,
  );
  lathe(
    front,
    enamel,
    [
      [2.914, 2.211],
      [2.936, 2.211],
      [2.953, 2.204],
      [2.953, 1.934],
      [2.859, 1.934],
      [2.859, 2.165],
    ],
    0,
    tau,
    136,
  );
  cowl(front, shell, rubber, [
    [2.924, 2.211, 2.462, 2.232],
    [2.462, 2.232, 2.064, 2.223],
  ]);
  cowl(booster, shell, rubber, [
    [2.06, 2.221, 1.4, 2.199],
    [1.4, 2.199, 0.89, 2.123],
    [0.89, 2.123, 0.35, 2.01],
  ]);
  for (const [parent, specs] of [
    [
      front,
      [
        [2.855, 2.205, 0.026, orange],
        [2.808, 2.215, 0.008, nickel],
        [2.36, 2.235, 0.012, titanium],
        [2.082, 2.227, 0.021, shadow],
      ],
    ],
    [
      booster,
      [
        [2.042, 2.224, 0.024, rubber],
        [1.39, 2.2, 0.014, rubber],
        [0.5, 2.051, 0.036, orange],
        [0.377, 2.023, 0.034, bright],
      ],
    ],
  ]) {
    const missing = mount(parent);
    close.push(missing);
    for (const [z, r, w, m] of specs) {
      const p = ring(z + w, z - w, r - 0.056, r + 0.004, 0.002);
      lathe(parent, m, p, cut, end, 62);
      lathe(missing, m, p, end, tau + cut, 55);
    }
  }
  fasteners(fan, bright, 2.935, 2.185, 52, 0.02, 0.014, cut, end);
  fasteners(lp, bright, 2.043, 2.205, 46, 0.024, 0.018, cut, end);
  lathe(
    front,
    shadow,
    [
      [2.9, 1.936],
      [2.88, 1.924],
      [2.55, 1.924],
      [2.03, 1.93],
      [2.04, 2.153],
    ],
    cut,
    end,
  );
  const hiddenLiner = mount(front);
  close.push(hiddenLiner);
  lathe(
    hiddenLiner,
    shadow,
    [
      [2.9, 1.936],
      [2.88, 1.924],
      [2.55, 1.924],
      [2.03, 1.93],
      [2.04, 2.153],
    ],
    end,
    cut + tau,
  );
  // Airfoil carousel, retaining ring and spinner with painted spiral.
  vanes(main, blade(true), bladeMetal, 2.47, 0.474, 1.902, 22, 0.777);
  lathe(low[0], shadow, ring(2.849, 2.102, 0.12, 0.54, 0.045));
  lathe(low[0], bright, ring(2.88, 2.826, 0.39, 0.523, 0.014));
  fasteners(main, rubber, 2.873, 0.485, 22, 0.018, 0.023);
  const cap = (t) => [3.523 - 0.662 * t, 0.449 * Math.sin(Math.pow(t, 0.62) * Math.PI * 0.5)];
  lathe(low[0], enamel, samples(36, cap));
  rail(
    low[0],
    samples(150, (t) => {
      const [z, r] = cap(0.009 + 0.865 * t);
      return polar(r, t * 7.75 + 0.52, z + 0.008);
    }),
    0.026,
    lit(0xf7f5df, 0.99),
    146,
  );
  // Outlet guide vanes and booster drum.
  for (let i = 0; i < 34; i++) {
    const a = (tau * i) / 34;
    if ((a > 0.09 && a < 1.66) || a > 5.48) continue;
    lp.custom(guideBlade, ...polar(0.985, a, 1.675), 0.967, 0.269, 0.506, titanium, 0, 0, a);
  }
  cowl(booster, titanium, shadow, [
    [2.021, 1.05, 1.8, 1.128],
    [1.8, 1.128, 1.032, 1.045],
  ]);
  lathe(
    booster,
    bright,
    [
      [1.978, 0.985],
      [2.034, 1.008],
      [2.013, 1.051],
      [1.978, 1.09],
    ],
    cut,
    end,
  );
  // A pair of coaxial shafts are exposed in the separated view.
  lathe(scene, bright, ring(3.26, -4.42, 0.035, 0.124, 0.021));
  lathe(scene, ceramic, ring(1.39, -2.44, 0.129, 0.196, 0.015));
  const stage = (rotating, base, rotor, stator, z, baseR, tip, step, n, material, bladeFinish) => {
    lathe(
      rotating,
      material,
      ring(z + 0.49 * step, z - 0.49 * step, 0.201, baseR, 0.019),
      0,
      tau,
      60,
    );
    vanes(
      rotor,
      rotorBlade,
      bladeFinish,
      z + 0.148 * step,
      baseR - 0.005,
      tip,
      n,
      Math.min(0.22, step * 0.61),
    );
    rotor.hoop(0, 0, z + 0.378 * step, baseR, 0.013, shadow, 0, 0, 0, 56);
    for (let j = 0; j < n + 3; j++) {
      const a = (tau * (j + 0.3)) / (n + 3);
      if (a > cut && a < end)
        stator.custom(
          guideBlade,
          ...polar(baseR + 0.022, a, z - 0.312 * step),
          tip - baseR + 0.016,
          step * 0.53,
          step * 0.55,
          titanium,
          0,
          0,
          a,
        );
    }
  };
  for (let i = 0; i < 3; i++)
    stage(
      low[1],
      booster,
      lc,
      lp,
      1.839 - 0.313 * i,
      0.48 + 0.032 * i,
      1.005 - 0.018 * i,
      0.314,
      35 + i * 4,
      shadow,
      bladeMetal,
    );
  cowl(compressor, shadow, rubber, [
    [1.02, 1.059, 0.745, 1.029],
    [0.745, 1.029, -0.54, 0.955],
  ]);
  for (let i = 0; i < 8; i++)
    stage(
      high[0],
      compressor,
      hc,
      hp,
      0.916 - 0.194 * i,
      0.539 + 0.019 * i,
      0.947 - 0.0145 * i,
      0.194,
      42 + i * 3,
      i % 2 ? titanium : shadow,
      i < 5 ? bright : nickel,
    );
  for (const [parent, batch, z, rad] of [
    [booster, lp, 1.035, 1.068],
    [compressor, hp, 0.99, 1.088],
    [compressor, hp, -0.507, 1.01],
    [burner, can, -0.557, 1.035],
    [burner, can, -1.545, 1.08],
    [turbine, hpt, -1.664, 1.043],
    [turbine, hpt, -3.22, 1.169],
    [tail, exit, -3.28, 1.16],
  ]) {
    lathe(parent, titanium, ring(z + 0.024, z - 0.032, rad - 0.154, rad, 0.008), cut, end, 54);
    fasteners(batch, bright, z + 0.019, rad - 0.044, 42, 0.027, 0.02, cut, end);
  }
  // Annular burner, feed lines, injector heads and heat shields.
  cowl(burner, ceramic, rubber, [
    [-0.543, 0.972, -0.823, 1.046],
    [-0.823, 1.046, -1.517, 1.01],
    [-1.517, 1.01, -1.652, 0.939],
  ]);
  combustor(burner, heat);
  lathe(burner, nickel, ring(-0.6, -1.652, 0.207, 0.563, 0.058));
  lathe(burner, ceramic, [
    [-0.528, 0.473],
    [-0.535, 0.761],
    [-0.58, 0.831],
    [-0.66, 0.835],
    [-0.735, 0.789],
    [-0.741, 0.735],
    [-0.57, 0.665],
  ]);
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18;
    can.pipe(polar(0.757, a, -0.672), polar(0.77, a, -0.845), 0.061, shadow, 16);
    can.pipe(polar(0.77, a, -0.766), polar(0.778, a, -0.867), 0.044, nickel, 14);
    const pts = [
      polar(0.98, a, -0.604),
      polar(1.12, a, -0.696),
      polar(1.109, a + 0.035, -0.961),
      polar(0.845, a + 0.089, -1.023),
    ];
    if (a > cut && a < end) rail(burner, pts, 0.018, bright, 14);
  }
  for (let i = 0; i < 6; i++) {
    const z = -0.79 - i * 0.147,
      r = 0.831 + 0.014 * cos(i * 0.9);
    lathe(burner, i % 2 ? ceramic : nickel, ring(z, z - 0.045, r - 0.067, r, 0.008), 0, tau, 64);
    fasteners(can, shadow, z, r - 0.013, 36, 0.009, 0.009);
  }
  // High and low turbines, hot exhaust casing and tapered plug.
  cowl(turbine, shadow, rubber, [
    [-1.655, 0.958, -2.34, 1.052],
    [-2.34, 1.052, -3.243, 1.147],
  ]);
  for (let i = 0; i < 2; i++)
    stage(
      high[1],
      turbine,
      ht,
      hpt,
      -1.81 - 0.294 * i,
      0.589 - 0.024 * i,
      0.829 + 0.064 * i,
      0.297,
      45,
      ceramic,
      nickel,
    );
  for (let i = 0; i < 4; i++)
    stage(
      low[2],
      turbine,
      lt,
      hpt,
      -2.374 - 0.24 * i,
      0.546 - 0.039 * i,
      0.936 + 0.037 * i,
      0.24,
      40 - i * 2,
      shadow,
      bladeMetal,
    );
  cowl(tail, titanium, shadow, [
    [-3.265, 1.141, -3.56, 1.108],
    [-3.56, 1.108, -3.956, 0.964],
  ]);
  lathe(tail, bright, ring(-3.923, -3.991, 0.88, 0.978, 0.021));
  lathe(tail, shadow, [
    [-3.22, 0.216],
    [-3.25, 0.5],
    [-3.47, 0.571],
    [-3.76, 0.515],
    [-4.16, 0.361],
    [-4.58, 0.14],
    [-4.633, 0.08],
    [-4.639, 0.003],
  ]);
  lathe(tail, nickel, [
    [-3.571, 0.56],
    [-3.628, 0.547],
  ]);
  vanes(exit, guideBlade, titanium, -3.411, 0.506, 1.056, 12, 0.135);
  // Brackets, harnesses, split flanges and actuators, each moves with its own module.
  for (let i = 1; i < 6; i++) {
    const start = [0, 1.977, 0.931, -0.673, -1.73, -3.33][i],
      stop = [0, 1.118, -0.47, -1.47, -3.149, -3.82][i];
    const radius = [0, 1.14, 1.044, 1.072, 1.139, 1.102][i];
    const harness = [],
      clamps = [],
      body = statics[i],
      len = start - stop;
    for (let k = 0; k < 11; k++) {
      const t = 1.84 + k * 0.372,
        z = start - len * 0.22;
      const r = radius + 0.071;
      body.box(...polar(r, t, z), 0.171, 0.12, 0.231, k % 2 ? shadow : titanium, 0, 0, t);
      body.pipe(
        polar(r + 0.026, t, start - 0.16),
        polar(r + 0.026, t, stop + 0.054),
        0.046,
        bright,
        12,
      );
      body.pipe(
        polar(r + 0.026, t, z - 0.038),
        polar(r + 0.026, t, z - len * 0.31),
        0.065,
        k % 3 ? titanium : nickel,
        12,
      );
    }
    for (let j = 0; j < 5; j++) {
      const a = 1.63 + 0.066 * j,
        b = 0.08 * sin(j);
      const path = samples(20, (x) =>
        polar(
          radius + 0.126 + b * 0.48,
          a + 0.102 * sin(x * 6 + j * 0.3) + 0.31 * x,
          mix(start, stop, x),
        ),
      );
      harness.push(spine(path, 28, 6, 0.017));
      for (const t of [4, 13, 18]) clamps.push(spine([path[t - 1], path[t]], 3, 7, 0.024));
    }
    pack(groups[i], i % 2 ? copper : bright, harness);
    pack(groups[i], shadow, clamps);
  }
  // Boost the contrast of the trim tabs on the outer barrel.
  for (const [p, z, r] of [
    [fan, 2.55, 2.216],
    [lp, 1.73, 2.191],
  ])
    for (let j = 0; j < 13; j++) {
      const a = cut + 0.14 + j * 0.276;
      p.box(...polar(r + 0.013, a, z), 0.034, 0.125, 0.218, enamel, 0, 0, a);
      p.box(...polar(r + 0.032, a, z), 0.021, 0.064, 0.178, titanium, 0, 0, a);
    }
  for (const b of statics.concat(spinning)) b.flush();
  return { groups, low, high, close, rims };
}

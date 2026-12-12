/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  shade,
  metal,
  lit,
  sign,
  lathe,
  rail,
  glints,
  generate,
  color,
  source,
  shadowBlob,
  orbit,
  uniforms,
  clamp,
  cos,
  sin,
  tau,
  currents,
  smooth,
} from '../../shared/frontier/world.js';
import { horizon, skyUniforms, lightSky, atmosphere } from '../../shared/frontier/horizon.js';
import { mirrors } from './field.js';
function surround(ctx, u) {
  const deck = shade(
    u,
    atmosphere +
      `
 varying vec3 grid;
 void main(){grid=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    atmosphere +
      `varying vec3 grid;void main(){
 vec2 p=grid.xy;
 float radius=length(p),theta=atan(p.y,p.x);
 float grain=vapour(p*.21);
 vec3 sand=mix(vec3(.19,.077,.029),vec3(.53,.33,.182),grain);
 float road=abs(sin(theta*6.))*radius;
 float loop=min(abs(radius-53.3),abs(radius-109.8));
 float walk=min(min(road*.23,loop*.44),abs(radius-15.77));
 sand=mix(sand,vec3(.17,.103,.068),.91*(1.-smoothstep(.82,.87,walk)));
 sand=mix(sand,vec3(.29,.25,.21),1.-smoothstep(14.44,14.64,radius));
 vec3 light=mix(vec3(.044,.065,.171),vec3(1.,.96,.88),day);
 vec3 ground=light*sand*(.33+.75*max(sun.y,0.))+.073*glow*sand;
 ground+=.023*noise2(p*7.)*light;
 float walkway=exp(-abs(radius-14.)*1.45)*(1.+.67*cos(theta*30.));
 float park=exp(-dot(p,p)*.008);
 float aisles=(.12+.14*cos(radius*.95))*exp(-road*2.6)*step(18.,radius);
 ground+=(1.-day)*(vec3(.32,.116,.021)*(walkway+aisles)+vec3(.043,.066,.103)*park);
 ground+=vec3(.23,.063,.013)*(1.-day)*exp(-abs(radius-5.)*1.39)*park;
 float dp=dot(vec3(p.x,0.,-p.y),-normalize(vec3(sun.x,.00001,sun.z)));
 float q=length(vec3(p.x,0.,-p.y)+vec3(sun.x,0.,sun.z)*dp/max(.02,length(sun.xz)));
 ground*=1.-.52*day*smoothstep(0.,1.,dp)*(1.-smoothstep(.15,.63,q))*step(dp,20./max(.12,sun.y));
 vec3 eye=cameraPosition-vec3(p.x,0.,-p.y);
 float haze=smoothstep(32.,380.,length(eye))*(1.-.78*smoothstep(.2,.93,normalize(eye).y));
 gl_FragColor=vec4(mix(ground,horizon*.84,haze*.84),1.);}`,
  );
  const g = mesh(ctx.scene, new T.PlaneGeometry(720, 720), deck, 0, 0, 0, false);
  g.rotation.x = -Math.PI / 2;
}
function complex(ctx) {
  const { scene, fabric, pixels } = ctx;
  const b = fabric.batch(scene, false),
    silver = metal(0xced3d1, 0.57, 0.37),
    dark = 0x363e44;
  const capture = lit(0xfff3ad, 5.6);
  const profile = [
    [1.7, 0.04],
    [1.6, 0.65],
    [1.16, 1.75],
    [0.83, 4.25],
    [0.55, 14.96],
    [0.74, 16.12],
    [1.23, 16.45],
    [1.25, 16.7],
  ];
  mesh(scene, lathe(profile, 52), metal(0xd0cbc3, 0.025, 0.77), 0, 0, 0, false);
  b.disc(0, 18.12, 0, 1.06, 2.77, capture, 56);
  const lamps = [];
  for (const h of [16.72, 19.52]) {
    b.disc(0, h, 0, 1.42, 0.25, dark, 56);
    for (let j = 0; j < 2; j++)
      b.hoop(0, h + 0.1 + j * 0.11, 0, 1.4, 0.015, silver, Math.PI / 2, 0, 0, 58);
    for (let i = 0; i < 40; i++) {
      const a = (i * tau) / 40;
      b.disc(cos(a) * 1.4, h + 0.147, sin(a) * 1.4, 0.012, 0.28, silver, 5);
      if (i % 8 === 0) lamps.push([cos(a) * 1.41, h + 0.28, sin(a) * 1.41, 0.48, 0xff9353]);
    }
  }
  b.disc(0, 19.79, 0, 1, 0.35, silver, 44);
  b.disc(0, 20.08, 0, 0.48, 0.41, dark, 32);
  b.disc(0, 20.6, 0, 0.037, 1.21, dark, 8);
  lamps.push([0, 21.22, 0, 0.86, 0xff4328]);
  for (let j = 0; j < 56; j++) {
    const a = (tau * j) / 56;
    b.disc(cos(a) * 1.063, 18.12, sin(a) * 1.063, 0.023, 2.7, j % 7 ? capture : dark, 5);
  }
  for (let i = 0; i < 16; i++) {
    b.disc(0, 3 + i * 0.8, 0, 0.92 - i * 0.024, 0.029, 0x898782, 40);
    b.box(0.04, 3 + i * 0.8, 0.95 - i * 0.021, 0.14, 0.36, 0.025, 0x373f47);
  }
  for (let i = 0; i < 4; i++) {
    const z = 0.65 + 0.16 * i;
    b.pipe([0.23, 1.21, z], [0.23, 16.71, z], 0.078, i % 2 ? silver : dark);
  }
  shadowBlob(scene, 0, 0.039, 0, 4, 3.8, 0.74);
  const valves = [];
  for (let k = 0; k < 2; k++) {
    const x = 6.81,
      z = -3.3 + 6.6 * k,
      tone = k ? 0xb85631 : 0x3d7b9b;
    shadowBlob(scene, x, 0.034, z, 4.28, 4.46, 0.89);
    b.disc(x, 0.17, z, 2.82, 0.34, dark, 56);
    b.disc(x, 1.67, z, 2.552, 2.89, silver, 64);
    b.disc(x, 3.19, z, 2.56, 0.2, 0xe4e1d9, 56);
    b.disc(x, 2.33, z, 2.564, 0.36, tone, 64);
    b.disc(x, 3.36, z, 0.87, 0.2, 0xb7bec3, 36);
    for (let i = 0; i < 6; i++)
      b.hoop(x, 0.38 + i * 0.56, z, 2.554, 0.021, 0x777d87, Math.PI / 2, 0, 0, 59);
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48,
        X = x + cos(a) * 2.51,
        Z = z + sin(a) * 2.51;
      b.disc(X, 3.37, Z, 0.016, 0.25, dark, 6);
      if (i % 12 === 0) lamps.push([X, 3.58, Z, 0.92, 0xffbb65]);
    }
    b.hoop(x, 3.5, z, 2.51, 0.019, dark, Math.PI / 2, 0, 0, 58);
    for (let i = 0; i < 24; i++) b.box(x + 2.617, 0.08 + i * 0.143, z, 0.063, 0.023, 0.39, dark);
    for (const h of [-1, 1]) b.disc(x + 2.62, 1.88, z + 0.2 * h, 0.019, 3.66, dark, 8);
    sign(
      scene,
      (k ? 'HOT' : 'COLD') + '    0' + (k + 1),
      1.56,
      0.31,
      [x + 2.464, 2.29, z + 0.817],
      1.25,
      '#fff',
      0,
      true,
    );
    const path = [
      [x, 3.49, z],
      [x, 3.83, z],
      [x - 3.15, 3.83, z],
      [x - 3.42, 0.87, z],
      [0.22 + k * 0.5, 0.87, z],
      [0.22 + k * 0.5, 1.5, 0.9],
    ];
    rail(scene, path, 0.09, silver, 36);
    valves.push(
      currents(scene, [path], {
        tint: k ? 0xff6621 : 0x25c7ff,
        speed: 0.68,
        reverse: k === 1,
        base: 0.18,
        glow: 1.85,
        width: 3,
        radius: 0.098,
        phase: 0,
        segments: 36,
        sides: 8,
      }),
    );
  }
  for (let i = 0; i < 4; i++) {
    const x = -5.2 - (i % 2) * 4,
      z = i < 2 ? -4.22 : 3.38;
    shadowBlob(scene, x, 0.032, z, 4.2, 6, 0.78);
    b.box(x, 1.12, z, 3.56, 2.2, 6.86, 0xaf9f8d);
    b.box(x, 2.29, z, 3.78, 0.19, 6.94, silver);
    b.box(x + 1.8, 1.25, z, 0.07, 0.81, 6.54, 0x293741);
    for (let k = -3; k <= 3; k++) b.box(x + 1.85, 1.1, z + k * 1.03, 0.08, 2.12, 0.068, 0xdac8aa);
    for (let k = -1; k <= 1; k++) {
      b.disc(x, 2.49, z + k * 2.1, 0.87, 0.24, 0x34363b, 28);
      b.hoop(x, 2.624, z + k * 2.1, 0.81, 0.036, silver, Math.PI / 2);
      for (let j = 0; j < 5; j++)
        b.box(x, 2.63, z + k * 2.1, 0.09, 0.06, 1.4, 0x8e9699, 0, j * 0.628);
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * tau,
      x = 14 * cos(a),
      z = 14 * sin(a);
    b.disc(x, 0.29, z, 0.03, 0.58, dark, 5);
    if (i % 3 === 0) lamps.push([x, 0.66, z, 1.13, 0xffbd56]);
  }
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * tau;
    for (let r = 18; r < 148; r += 6) lamps.push([r * sin(a), 0.48, r * cos(a), 1.55, 0xffc271]);
  }
  b.flush();
  const lights = glints(scene, lamps, pixels),
    fire = glints(
      scene,
      generate(9, (i) => [0, 17.09 + i * 0.264, 0, 13.8, 0xffab36]),
      pixels,
      1.04,
    );
  fire.material.depthTest = false;
  const tint = new T.Color(),
    litSalt = new T.Color(0xffefc1);
  const moon = source(scene, 0x729fea, 0, [-4, 10, -3]);
  const yard = new T.PointLight(0xffc285, 0, 21, 1.65);
  yard.position.set(10, 5.5, 2);
  scene.add(yard);
  const flood = new T.PointLight(0x94bbff, 0, 19, 1.1);
  flood.position.set(3.1, 1.1, -0.48);
  scene.add(flood);
  const glitter = glints(
    scene,
    generate(950, (i) => {
      const a = 2.4 * i,
        alt = 0.035 + Math.abs(sin(i * 37.13)) * 0.87;
      return [
        cos(a) * cos(alt) * 455,
        455 * sin(alt),
        sin(a) * cos(alt) * 455,
        0.23 + (0.58 * (i % 21)) / 21,
        0xe8f1ff,
      ];
    }),
    pixels,
    0.4,
  );
  const windowFinish = lit(0xf6b75c, 0.64),
    facades = fabric.batch(scene, false);
  for (const x of [-3.35, -7.35])
    for (const z of [-4.22, 3.38])
      for (let j = -8; j <= 8; j++)
        facades.box(x, 1.28, z + j * 0.36, 0.044, 0.63, 0.29, windowFinish);
  for (let j = 0; j < 4; j++)
    facades.hoop(0, 16.02 - 3.55 * j, 0, 0.86 - 0.11 * (3 - j), 0.015, windowFinish, Math.PI / 2);
  facades.flush();
  return (s, m) => {
    const night = 1 - m.day;
    moon.intensity = night * 1.17;
    yard.intensity = night * 19.4;
    flood.intensity = night * 7.8;
    windowFinish.color.set(0xffb568).multiplyScalar(0.014 + night * 2.96);
    glitter.material.uniforms.power.value = night * 0.9;
    const sunPower = m.flux / 918;
    const { x, y, z } = ctx.cam.position;
    const far = smooth(10, 32, Math.hypot(x, y - 18.1, z));
    capture.color
      .copy(tint.set(0x77482b))
      .lerp(litSalt, smooth(0, 0.33, sunPower))
      .multiplyScalar(0.22 + (2.45 + 3.41 * far) * Math.sqrt(sunPower));
    lights.material.uniforms.power.value = 0.07 + (1 - m.day) * 2.48;
    fire.material.uniforms.power.value = Math.sqrt(sunPower) * (0.118 + 0.372 * far);
    for (const v of valves) {
      v.tick(s.t);
      v.obj.visible = s.paths;
      v.u.alpha.value = m.active ? 0.96 : 0.18;
    }
  };
}
export function create(ctx) {
  const { scene } = ctx;
  Object.assign(ctx.settings, {
    bloom: 0.34,
    threshold: 1,
    exposure: 0.96,
    ao: 0.81,
    vignette: 0.82,
  });
  const u = skyUniforms();
  u.tracking = { value: 1 };
  u.flux = { value: 1 };
  horizon(ctx, u, { elevation: 0.34 });
  surround(ctx, u);
  const sun = source(scene, 0xffdab6, 2.8, [1, 1, 0]);
  const fill = new T.HemisphereLight(0xc1dcff, 0xa57e67, 0.92);
  scene.add(fill);
  const updateField = mirrors(ctx, u),
    facility = complex(ctx),
    look = new T.Color();
  const views = [
    [0, 9.05, 0, 1.352, 0.118, 54.5, 35.2],
    [17.4, 1.56, 10, 1.02, 0.066, 14.7, 46],
    [0, 17.86, 0, 1.84, 0.184, 9.76, 39],
    [6.25, 1.7, 0.33, 1.05, 0.45, 17.6, 44],
    [0, 2, 0, 0.11, 1.27, 212, 55],
  ];
  return {
    camera(s, m) {
      return orbit(views, s, { speed: 0.048, yaw: 0.11, pitch: 0.017, zoom: 0.037 });
    },
    transition: 3.35,
    clip: (s, m, p) => [Math.max(0.06, p[5] * 0.001), 950],
    constrain(p) {
      p[4] = Math.max(p[4], Math.asin(clamp((1.31 - p[1]) / p[5], -0.99, 0.97)));
    },
    limits: () => [-0.77, 1.522],
    frame(s, m, dt, p) {
      const { sun: axis, day } = m;
      lightSky(u, axis, day, s.t);
      u.tracking.value = smooth(0.0, 0.116, axis[1]);
      u.flux.value = m.flux / 922;
      sun.position.fromArray(axis);
      sun.intensity = day * 3.12;
      sun.color.copy(look.setRGB(1, 0.56 + 0.33 * axis[1], 0.28 + 0.52 * axis[1]));
      fill.intensity = 0.27 + day * 1.02;
      fill.color.setRGB(0.22 + 0.6 * day, 0.34 + 0.46 * day, 1);
      updateField(s.beams && m.tracking);
      facility(s, m);
    },
    labels(s, m) {
      return s.view === 3
        ? [
            { id: 'a', at: [6.81, 3.53, -3.3], name: '冷盐罐', sub: '01', cmd: 'salt:0' },
            { id: 'b', at: [6.81, 3.53, 3.3], name: '热盐罐', sub: '02', cmd: 'salt:1' },
          ]
        : [];
    },
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  mount,
  metal,
  lit,
  canvasMap,
  shape,
  uniforms,
  sceneQuad,
  shade,
  noise,
  seed,
  generate,
  cos,
  sin,
  tau,
  mix,
} from '../../shared/frontier/world.js';

export function twilight(ctx) {
  const u = uniforms({ night: 0, t: 0 });
  const light = `
 uniform float night,t;
 const vec3 sun=normalize(vec3(.198,.063,-1.));
 vec3 sky(vec3 d){
   float a=max(0.,d.y);
   vec3 gold=mix(vec3(1.65,.45,.216),vec3(.82,.343,.346),smoothstep(.023,.196,a));
   gold=mix(gold,vec3(.144,.119,.283),1.-exp(-a*3.947));
   gold=mix(gold,vec3(.052,.052,.17),smoothstep(.21,.83,a));
   float sunlit=clamp(dot(d,sun),0.,1.);
   gold+=vec3(3.76,2.346,1.3)*(.216*pow(sunlit,9.)+.354*pow(sunlit,77.)+.33*pow(sunlit,388.)+1.86*smoothstep(.99879,.99896,sunlit));
   vec3 midnight=mix(vec3(.034,.073,.157),vec3(.0013,.003,.018),1.-exp(-a*5.));
   return mix(gold,midnight,night);
 }
 `;
  sceneQuad(
    ctx.scene,
    noise +
      light +
      `
 void main(){
   vec3 d=normalize(ray);
   vec3 c=sky(d);
   if(d.y>.029){
     vec2 p=d.xz/(.06+d.y)*vec2(.337,.511)+t*.003;
     float w=fb2(p+vec2(.82,.31)*fb2(p*1.6));
     float cloud=smoothstep(.51,.73,w)*smoothstep(.02,.13,d.y);
     c=mix(c,c*.47+vec3(.481,.253,.268)*(1.-night),cloud*.73);
     float spark=hash21(floor(d.xy*475.));
     c+=night*vec3(.44,.71,.887)*smoothstep(.99877,.99998,spark)*(1.-smoothstep(.01,.45,length(fract(d.xy*475.)-.5)));
     float moon=clamp(dot(d,normalize(vec3(.208,.191,-1.))),0.,1.);
     c+=night*(.177*pow(moon,109.)+1.26*smoothstep(.99942,.99947,moon))*vec3(.72,.82,1.);
   }
   if(d.y<.23){
    float theta=atan(d.x,d.z);
    for(int i=0;i<3;i++){
     float k=float(i);
     float h=.097*fb2(vec2(theta*2.139,9.1*k))+.013*fb2(vec2(theta*62.19,9.1*k))+.004-.023*k;
     h*=.65+.22*cos(theta*4.1+k);
     float a=1.-smoothstep(h-.001,h+.00094,d.y);
     vec3 col=mix(vec3(.427,.167,.182),vec3(.07,.057,.098),k*.43);
     c=mix(c,mix(col,vec3(.019,.029,.057),night),a);
    }
   }
   gl_FragColor=vec4(c,1.);
 }`,
    u,
  );
  const water = mesh(
    ctx.scene,
    new T.PlaneGeometry(2600, 2600),
    shade(
      u,
      `
 varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
 `,
      noise +
        light +
        `
 varying vec3 p;
 void main(){
   vec3 v=normalize(cameraPosition-p);
   vec2 a=p.xz*vec2(.688,1.91);
   float dist=length(cameraPosition-p);
   float f=1.-smoothstep(26.,150.,dist);
   float n=n2(a*.49+t*.341)+.49*n2(2.71*a-t*.446);
   vec3 normal=normalize(vec3((.013+.085*f)*(n-.76),1.,(.012+.073*f)*(n2(-a*.661+t*.241)-.5)));
   vec3 refl=reflect(-v,normal);
   vec3 c=sky(refl)*vec3(.376,.462,.612)+vec3(.006,.014,.034);
   c+=vec3(2.9,1.12,.565)*pow(max(.0,dot(sun,refl)),614.)*(1.-night);
   c+=night*vec3(.11,.42,.547)*pow(max(.0,dot(normalize(vec3(.208,.191,-1.)),refl)),261.);
   vec2 horiz=normalize(v.xz);
   float across=atan(horiz.x,horiz.y)*37.+.614*n;
   float luminosity=smoothstep(.51,.806,n2(vec2(across,.093*t)));
   float reflection=exp(-11.*max(.0,v.y))*luminosity*(.26+.61*n);
   c+=vec3(.53,.22,.075)*reflection*night;
   c=mix(c,mix(vec3(.279,.138,.129),vec3(.013,.034,.079),night),smoothstep(73.,340.,dist)*.396);
   gl_FragColor=vec4(c,1.);
 }`,
    ),
    0,
    -1.46,
    0,
  );
  water.rotation.x = -Math.PI / 2;
  return u;
}

function ferris(ctx, mat) {
  const { ink, white, orange, lemon, steel, beacon, pink } = mat;
  const wheel = mount(ctx.scene, 71, 21.44, -37);
  wheel.rotation.y = -0.23;
  const root = mount(wheel);
  const ch = ctx.fabric.batch(root, false),
    b = ctx.fabric.batch(wheel, false);
  for (const j of [-1, 1]) {
    b.pipe([0, 0, j * 2.7], [-9, -20, j * 5.3], 0.67, white);
    b.pipe([0, 0, j * 2.7], [9, -20, j * 5.3], 0.67, white);
    b.beam([-6.31, -14, j * 4.52], [6.31, -14, j * 4.52], 0.472, white);
    ch.hoop(0, 0, 1.54 * j, 17.07, 0.193, white, 0, 0, 0, 96);
    ch.hoop(0, 0, 1.54 * j, 15.774, 0.108, pink, 0, 0, 0, 96);
    ch.hoop(0, 0, j * 1.84, 17.221, 0.072, beacon, 0, 0, 0, 96);
  }
  ch.hoop(0, 0, 0, 4.41, 0.174, lemon, 0, 0, 0, 64);
  b.disc(0, 0, 0, 1.67, 7, ink, 32, Math.PI / 2);
  b.disc(0, 0, 0, 1.298, 7.3, beacon, 32, Math.PI / 2);
  const cabins = generate(24, (i) => {
    const a = (tau * i) / 24,
      x = 17 * cos(a),
      y = 17 * sin(a);
    for (const j of [-1, 1]) {
      ch.pipe([x, y, j * 1.54], [0, 0, -j], 0.058, white, 5);
      ch.pipe(
        [x, y, j * 1.54],
        [15.77 * cos(a + 0.26), 15.77 * sin(a + 0.26), j * 1.54],
        0.081,
        white,
        6,
      );
      ch.ball(x, y, j * 1.849, 0.234, 0.234, 0.237, beacon, 6);
    }
    ch.pipe([x, y, -1.64], [x, y, 1.64], 0.138, ink);
    const car = mount(root, x, y, 0),
      c = ctx.fabric.batch(car, false);
    c.box(0, -1.164, 0, 1.891, 1.28, 1.99, ink);
    c.box(0, -1.211, 0, 1.683, 1.04, 2.064, i % 3 ? beacon : pink);
    c.round(0, -1.996, 0, 2.107, 0.744, 2.122, 0.233, i % 2 ? orange : lemon);
    c.round(0, -0.357, 0, 2.183, 0.392, 2.177, 0.172, white);
    c.flush();
    return car;
  });
  ch.flush();
  b.flush();
  return (t) => {
    root.rotation.z = t * 0.1;
    for (const cabin of cabins) cabin.rotation.z = -root.rotation.z;
  };
}
function signboard(scene, mat) {
  const art = canvasMap(1024, 256, (g, w, h) => {
    g.fillStyle = '#123448';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff6333';
    g.fillRect(0, 0, w, 14);
    g.fillRect(0, h - 14, w, 14);
    g.font = 'italic 900 163px Arial';
    g.fillStyle = '#ffe7ad';
    g.textAlign = 'center';
    g.fillText('SUNSET', w / 2, 194, 946);
  });
  const m = metal(0xffffff, 0.26, 0.59, {
    map: art,
    emissiveMap: art,
    emissive: 0xffffff,
    emissiveIntensity: 0.481,
  });
  const p = mesh(scene, new T.PlaneGeometry(17, 4.25), m, -40, 7.6, -7);
  p.rotation.y = -0.26;
}

export function park(ctx, mat) {
  const { scene } = ctx,
    { steel, pink, white, orange, lemon, ink, concrete, beacon } = mat;
  const rnd = seed(907);
  const b = ctx.fabric.batch(scene, false);
  b.box(-39, -0.81, -44, 334, 1.726, 111, concrete);
  for (let i = 0; i < 128; i++) b.box(-39, 0.055, 11 - i * 0.868, 334, 0.018, 0.054, steel);
  for (let k = 0; k < 8; k++) {
    const z = -9 - 10.37 * k;
    b.box(-39, 0.067, z, 334, 0.022, 0.177, white);
    b.box(-39, 0.071, z - 1, 334, 0.022, 0.062, orange);
  }
  const far = metal(0x353449, 0.134, 0.61),
    roof = metal(0x6e4350, 0.21, 0.5);
  const windows = lit(0xff9d61, 1.24);
  mat.windows = windows;
  // Continuous distant quay behind the skyline. Its lit edge also draws
  // the shoreline in the overhead view.
  b.disc(0, -2.52, 0, 218, 1.115, far, 92);
  b.hoop(0, -0.826, 0, 221, 0.245, windows, Math.PI / 2, 0, 0, 128);
  for (let i = 0; i < 142; i++) {
    const t = (i * tau) / 142,
      r = 237 + rnd() * 73;
    const baseX = 262 * sin(t),
      baseZ = 262 * cos(t);
    b.box(baseX, -1.777, baseZ, 16.81, 4.288, 88, far, 0, t);
    b.box(baseX, 1.063, baseZ, 16, 0.524, 79, ink, 0, t);
    for (let j = 0; j < 5; j++) {
      const a = t + j * 0.00879;
      b.box(sin(a) * 219, 0.596, cos(a) * 219, 0.877, 0.739, 0.919, windows);
    }
    const x = sin(t) * r,
      z = cos(t) * r;
    const h = 5 + rnd() ** 2 * 35,
      w = 6 + rnd() * 10;
    b.box(x, h * 0.5 - 1.43, z, w, h, w * 0.83, [far, i % 4 ? 0x8f91a7 : 0xd7a699]);
    b.box(x, h - 1.42, z, w * 0.365, 1.63, w * 0.312, far);
    if (i % 4 === 0) b.pipe([x, h, z], [x, h + 5.38, z], 0.131, ink, 5);
    for (let k = 0; k < 10; k++) {
      const h1 = h * (0.14 + 0.77 * rnd());
      b.box(x + w * (rnd() - 0.5) * 0.871, h1, z, 1.07, 0.622, w * 0.845, windows);
    }
  }
  for (let i = 0; i < 118; i++) {
    const x = -204 + i * 2.792;
    for (const z of [11.257, -99.6]) {
      b.pipe([x, -3, z], [x, 0.832, z], 0.093, steel, 7);
      if (i % 4 === 0) {
        b.pipe([x, 0.51, z], [x, 4.646, z], 0.096, ink);
        b.ball(x, 4.726, z, 0.316, 0.398, 0.316, beacon, 8);
      }
    }
  }
  b.box(-40, 0.893, 11.21, 332, 0.131, 0.138, white);
  b.box(-40, 0.81, -99.641, 332, 0.131, 0.138, white);
  // Boardwalk booths with striped awnings, edge lighting and a promenade.
  for (let j = 0; j < 23; j++) {
    const x = -158 + j * 10.826,
      z = -39.362 + sin(j * 0.532) * 6;
    if (x > 33) continue;
    const h = 3.17 + rnd() * 2.099;
    b.box(x, h / 2, z, 8.633, h, 5.778, j % 3 === 1 ? white : roof);
    b.box(x, h * 0.56, z + 2.909, 7.06, h * 0.63, 0.08, ink);
    b.box(x, h * 0.13, z + 3, 7.69, 0.22, 0.34, windows);
    for (let k = -4; k <= 4; k++) {
      b.box(
        x + k * 0.99,
        h + 0.26,
        z + 1.693,
        0.993,
        0.23,
        4.09,
        k % 2 ? white : j % 3 ? orange : lemon,
        0.374,
      );
    }
    b.box(x, h + 0.88, z, 9, 0.188, 0.261, j % 2 ? pink : beacon);
  }
  // Station and canopy at the end of the brake run.
  b.box(-127, 2.386, -75, 35, 4.916, 13.32, roof);
  b.box(-127, 4.92, -75, 36, 0.341, 13.955, concrete);
  for (const z of [-80.7, -69.3]) {
    b.box(-127, 5.41, z, 36, 1.128, 5.72, ink);
    b.box(-127, 11.11, z, 36.53, 0.48, 7.134, orange);
    b.box(-127, 10.701, z, 36, 0.172, 7.036, beacon);
    for (let i = -4; i <= 4; i++) b.box(-127 + i * 4.24, 8.17, z, 0.266, 5.5, 0.34, white);
  }
  const tree = metal(0x1d5849, 0.037, 0.816),
    bark = metal(0x573533, 0.038, 0.832);
  const palm = shape(5, 12, (a, t) => [
    t,
    0.25 * sin(t * 3.518) - 0.251 * t,
    (a - 0.5) * 0.29 * sin(t * Math.PI),
  ]);
  tree.side = T.DoubleSide;
  for (let i = 0; i < 153; i++) {
    const x = rnd() * 306 - 198,
      z = i < 39 ? -93 : rnd() * 18 - 42;
    const h = 3.47 + 6.756 * rnd(),
      lean = (rnd() - 0.5) * 2.36;
    b.pipe([x, 0, z], [x + lean, h, z], 0.169, bark, 6);
    for (let k = 0; k < 8; k++) {
      const size = h * (0.29 + 0.153 * rnd());
      b.custom(
        palm,
        x + lean,
        h,
        z,
        size,
        size,
        size,
        [tree, k % 2 ? 0x9bb483 : 0xfbf9df],
        0,
        (k * tau) / 8,
        0.408 * rnd(),
      );
    }
  }
  for (let i = 0; i < 23; i++) {
    const x = -184 + i * 13.1,
      z = -48;
    b.box(x, 0.113, z, 9.11, 0.11, 0.215, white);
  }
  for (let i = -1; i <= 1; i += 2)
    b.pipe([-40 + 6.9 * i, 0, -7 + 1.74 * i], [-40 + 6.9 * i, 8.4, -7 + 1.74 * i], 0.28, steel);
  b.flush();
  signboard(scene, mat);
  return ferris(ctx, mat);
}

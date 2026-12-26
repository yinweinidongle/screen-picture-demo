/* SPDX-License-Identifier: MIT */
import {
  T,
  sceneQuad,
  noise,
  mesh,
  shade,
  mount,
  seed,
  orbit,
  sin,
  cos,
  tau,
  deg,
  cloud,
  lightBlend,
  clamp,
} from '../../shared/frontier/world.js';
import { slope, fromKm, radius, equator } from './orbit.js';
import { optics } from './optics.js';

function sky(ctx) {
  sceneQuad(
    ctx.scene,
    noise +
      `
 void main(){
  vec3 d=normalize(ray);
  float g=dot(d,normalize(vec3(.638,.81,.33)));
  float dust=fbm(d*6.9+fbm(d*2.03));
  float nebula=exp(-12.*abs(g+.42*dust-.17))*pow(dust,2.9);
  vec3 c=vec3(.00135,.0018,.00356)+vec3(.047,.065,.132)*nebula;
  c+=vec3(.003,.004,.009)*max(0.,1.-length(st-.5)*1.77)*dust;
  gl_FragColor=vec4(c,1.);
 }`,
  );
  const rnd = seed(772),
    p = [],
    f = [];
  for (let i = 0; i < 18100; i++) {
    const y = rnd() * 2 - 1,
      r = Math.sqrt(1 - y * y),
      t = rnd() * tau;
    p.push(180 * sin(t) * r, 180 * y, 180 * cos(t) * r);
    f.push(rnd() ** 9, rnd(), rnd());
  }
  cloud(
    ctx.scene,
    shade(
      { pixels: ctx.pixels },
      `
 attribute vec3 spark;uniform float pixels;varying vec3 a;
 void main(){
   a=spark;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_PointSize=clamp((1.32+7.6*spark.x*spark.x)*pixels/930.,1.,12.);
 }`,
      `
 varying vec3 a;
 void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float d=dot(q,q);
  vec3 c=mix(vec3(.597,.78,1.24),vec3(1.12,.946,.766),a.y);
  float core=exp(-d*(4.+23.*a.x));
  gl_FragColor=vec4(c*(.048+1.77*a.x)*(.64+.58*a.z),core+.081*exp(-d*4.7));
 }`,
      { ...lightBlend },
    ),
    p,
    { spark: [f, 3] },
  );
}

function satellites(root, u) {
  const material = shade(
    u,
    `
 varying vec3 v,p;
 void main(){
  v=normal;p=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    noise +
      `
 varying vec3 v,p;uniform vec3 sun;
 void main(){
  vec3 n=normalize(v);
  float light=max(0.,dot(n,sun));
  float crater=fbm(n*7.)*.63+n3(n*41.)*.25;
  vec3 grey=mix(vec3(.262,.264,.261),vec3(.93,.817,.72),crater);
  gl_FragColor=vec4(grey*(.018+1.19*pow(light,.7)),1.);
 }`,
  );
  return [
    [-5.46, 0.44, -3.87, 0.132],
    [7.85, -0.26, -2.88, 0.146],
    [4.8, 0.09, -6.7, 0.091],
    [-6.34, 0.1, 6.3, 0.048],
  ].map(([x, y, z, r]) => mesh(root, new T.SphereGeometry(r, 34, 18), material, x, y, z));
}

function debris(root, u, small) {
  const rnd = seed(770),
    n = small ? 1356 : 2960;
  const ice = mount(root);
  const m = shade(
    u,
    `
 uniform float t;
 varying vec3 N,model;
 varying float value;
 void main(){
  mat3 m=mat3(instanceMatrix);
  vec3 ctr=instanceMatrix[3].xyz;
  float a=t*(.34+.15*sin(ctr.x*45.)),c=cos(a),s=sin(a);
  mat3 spin=mat3(c,-s,0.,s,c,0.,0.,0.,1.);
  vec3 q=m*(spin*position);
  N=normalize(m*(spin*normal));
  model=position;
  value=.76+.33*sin(ctr.z*81.+ctr.y*15.);
  ctr.x+=sin(t*.33+ctr.z*5.)*.033-.017*t;
  ctr.x=mod(ctr.x+2.6,5.2)-2.6;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(ctr+q,1.);
 }`,
    noise +
      `
 varying vec3 model,N;varying float value;
 uniform vec3 sun;
 void main(){
  float f=fbm(model*11.);
  vec3 n=normalize(N+.16*(f-.5));
  float spec=pow(max(0.,dot(n,normalize(vec3(0.,0.,1.)+sun))),15.);
  vec3 col=mix(vec3(.289,.254,.213),vec3(.867,.847,.83),f);
  col*=.083+.909*max(0.,dot(n,sun));
  gl_FragColor=vec4((col+.135*spec)*value,1.);
 }`,
  );
  const dummy = new T.Object3D();
  for (let j = 0; j < 3; j++) {
    const count = Math.floor(n / [1, 5, 38][j]);
    const g = new T.IcosahedronGeometry(1, [0, 1, 3][j]),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const f =
        1 +
        0.129 * sin(x * 7 + y * 3) * cos(z * 3.72) +
        0.063 * cos(y * 8 + z * 23) +
        0.066 * sin(z * 15 + x * 4);
      p.setXYZ(i, x * f, y * f, z * f);
    }
    g.computeVertexNormals();
    const rocks = new T.InstancedMesh(g, m, count);
    for (let i = 0; i < count; i++) {
      const h = (rnd() - 0.5) * (0.148 + 0.047 * j);
      const z = 4.08 + 1.5 * rnd(),
        size = (0.54 + rnd() * 0.55) * [0.003, 0.009, 0.024][j];
      dummy.position.set((rnd() - 0.5) * 5.2, h, z);
      dummy.rotation.set(tau * rnd(), tau * rnd(), tau * rnd());
      dummy.scale.set(size * (1 + 0.43 * rnd()), size * 0.697, size * (0.72 + 0.38 * rnd()));
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.frustumCulled = false;
    ice.add(rocks);
  }
  return ice;
}

export function create(ctx) {
  Object.assign(ctx.settings, {
    ao: 0,
    threshold: 0.8,
    bloom: 0.135,
    vignette: 1.14,
    exposure: 0.921,
    grain: 0.64,
  });
  sky(ctx);
  const root = mount(ctx.scene);
  root.rotation.z = slope;
  const { u, sphere, ring } = optics(root, slope);
  const moons = satellites(root, u);
  const bits = debris(root, u, ctx.cheap);
  const orbitSeed = moons.map((x) => x.position.clone());
  return {
    camera(s, m) {
      return orbit(
        [
          [0, 0, 0, 0.012, 0.358, 21.9, 27.7],
          [0, -0.19, 0.27, -0.669, 0.137, 12.81, 31],
          [0, -0.47, 0.22, 0.723, 0.085, 10.36, 32],
          [0, 1.26, 0, -1.55, 1.162, 9.13, 39],
          [0, 0.027, 0, 0.006, 0.0097, 5.723, 60],
        ],
        s,
        {
          yaw: s.view === 4 ? 0.014 : s.view === 3 ? 0.032 : 0.09,
          pitch: s.view === 4 ? 0.0027 : 0.012,
          zoom: s.view === 4 ? 0.005 : 0.022,
          speed: 0.106,
        },
      );
    },
    fit(s, m, a) {
      return s.view === 0
        ? Math.max(0.94, Math.min(2.45, (a < 1 ? 1.058 : 1.65) / a))
        : s.view === 4
          ? 1
          : Math.max(1, Math.min(1.62, (a < 1 ? 0.743 : 1.29) / a));
    },
    clip: (s) => (s.view === 4 ? [0.002, 400] : [0.02, 400]),
    dissolve: (a, b) => a === 4 || b === 4,
    frame(s, m) {
      const angle = deg(s.sun),
        az = deg(s.azimuth);
      u.sun.value.set(-sin(az) * cos(angle), sin(angle), cos(az) * cos(angle));
      u.shadow.value = s.shadow ? 1 : 0;
      u.t.value = s.t;
      u.dotRing.value = s.scan && s.view !== 4 ? fromKm(s.distance) : -1;
      bits.visible = s.view === 4;
      moons.forEach((o, i) => {
        const p = orbitSeed[i],
          t = (s.t * 0.029) / (1 + 0.4 * i);
        o.position.set(p.x * cos(t) + p.z * sin(t), p.y, p.z * cos(t) - p.x * sin(t));
      });
    },
    pick(ray, s) {
      if (s.view === 4) return 'aim:0';
      const hit = ray.intersectObjects([sphere, ring])[0];
      if (hit?.object === ring)
        return 'ring:' + Math.round((hit.point.length() / radius) * equator);
      if (hit?.object === sphere) return 'aim:' + (s.view === 0 ? 1 : 0);
    },
  };
}

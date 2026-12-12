/* SPDX-License-Identifier: MIT */
import {
  T,
  noise,
  uniforms,
  put,
  sceneQuad,
  seed,
  mesh,
  randomField,
  clamp,
} from '../../shared/prism/objects.js';
import { caldera, elevation } from './terrain.js';

function sky(scene, u) {
  sceneQuad(
    scene,
    noise +
      `
 uniform float t,heat,scan;
 void main(){
   vec3 p=normalize(ray),sun=normalize(vec3(-.17,.1,-.9));
   float s=max(0.,dot(p,sun));
   float d=max(.0,p.y);
   float h=pow(1.-d,5.);
   vec3 sky=mix(vec3(.019,.026,.078),vec3(.73,.25,.089),h);
   sky+=pow(s,8.)*vec3(.97,.49,.18)+pow(s,380.)*vec3(4.,1.57,.29);
   vec3 uv=p/(max(.0,p.y)+.07);
   vec3 v=vec3(uv.x*.31+.005*t,uv.z*.33,.39);
   float cloud=smoothstep(.31,.61,fbm(v+fbm(v*2.24)*.32));
   sky=mix(sky,vec3(.065,.049,.071)*(.42+.92*h+.87*s),cloud*.84);
   sky*=1.-.62*smoothstep(.27,.73,d);
   float r=atan(p.x,p.z);
   for(int i=0;i<3;i++){
     float j=float(i);
     float y=.073-.056*j+.218*(fb2(vec2(cos(r),sin(r))*5.7+j*7.4)-.5)+.021*(fb2(p.xz*52.)-.5);
     sky=mix(sky,mix(vec3(.17,.121,.144),vec3(.031,.041,.077),.44*j),smoothstep(-.001,.003,y-p.y));
   }
   sky=mix(sky,vec3(.062,.043,.051),smoothstep(.0,.24,-p.y));
   gl_FragColor=vec4(mix(sky,vec3(.009,.012,.091),scan*.94),1.);
 }`,
    u,
  );
}
// Bake spectral density and directional shading once. Billboards have finite
// lifetimes and grow downwind. Adjacent puffs don't share the same phase.
function plumeMap() {
  const f = randomField(6, 932),
    n = 192;
  const data = new Uint8Array(n * n * 4);
  const density = (x, y) =>
    1 - Math.hypot(x, y) + 0.48 * f(x * 3.2, y * 3.2) + 0.093 * f(x * 19, y * 19, 4);
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) / n) * 2 - 1,
      y = (Math.floor(i / n) / n) * 2 - 1;
    const D = density(x, y),
      d = density(x - 0.03, y + 0.034);
    data[4 * i] = clamp(0.42 + 2.35 * (D - d) + 0.34 * y - 0.31 * x) * 255;
    data[4 * i + 1] = clamp(f(5 * x, 5 * y) + 0.52) * 255;
    data[4 * i + 2] = clamp(1 - Math.hypot(x, y)) * 255;
    data[4 * i + 3] = 255 * clamp((D - 0.16) * 2.75) * clamp(6 * (1 - Math.hypot(x, y)));
  }
  const tex = new T.DataTexture(data, n, n);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
function plume(ctx, u) {
  const rnd = seed(44),
    count = ctx.cheap ? 64 : 114;
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
  g.setAttribute(
    'nonce',
    new T.InstancedBufferAttribute(Float32Array.from({ length: 4 * count }, rnd), 4),
  );
  g.instanceCount = count;
  const sm = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...u, ash: { value: plumeMap() } },
    vertexShader: `attribute vec4 nonce;uniform float t,q,wind,cut;
 varying vec2 v;varying float a,light;
 void main(){
   float life=fract(nonce.x+t*(.081+nonce.z*.047));
   float age=life*life;
   float rot=nonce.z*6.283+life*(nonce.y-.5)*5.;
   float angle=nonce.w*6.283;float expand=(.27+1.52*life)*(.54+.73*q);
   vec3 p=vec3(.0,4.95+(.8+11.*q)*life,.0);
   p.xz+=vec2(sin(angle),cos(angle))*nonce.y*expand;
   p.x+=age*wind*.615; p.z-=.8*life;
   if(cut>.5)p.z=-abs(p.z);
   v=uv;vec2 pt=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*position.xy;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   mv.xy+=pt*(.64+4.4*life)*(.5+.67*nonce.z)*(.63+.71*q);
   a=smoothstep(.01,.15,life)*(1.-smoothstep(.61,.985,life))*(.29+.54*q)*smoothstep(.68,2.6,-mv.z);
   light=exp(-life*7.)*q;
   gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `uniform sampler2D ash;uniform float scan;varying vec2 v;varying float a,light;
 void main(){
    vec4 cloud=texture2D(ash,v);
    vec3 C=vec3(.018,.014,.019)+vec3(.12,.084,.073)*pow(cloud.r,2.4)+vec3(.021)*cloud.g;
    C+=vec3(2.72,.287,.017)*light*(.44+cloud.r+cloud.g*.44);
    gl_FragColor=vec4(C,a*cloud.a*(1.-scan*.91));
 }`,
  });
  const m = mesh(ctx.scene, g, sm, 0, 0, 0, false);
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}
function fountains(ctx, u) {
  const rand = seed(819);
  const count = ctx.cheap ? 1910 : 5200;
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(Float32Array.from({ length: count * 3 }, rand), 3),
  );
  geo.setAttribute(
    'phase',
    new T.Float32BufferAttribute(Float32Array.from({ length: count }, rand), 1),
  );
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    blending: T.AdditiveBlending,
    transparent: true,
    uniforms: { ...u, H: ctx.pixels },
    vertexShader: `attribute float phase;uniform float t,q,wind,H,cut,scan;
 varying vec3 beam;varying vec2 slant;varying float alum;
 void main(){
  float speed=.237+.624*position.y;
  float a=fract(t*speed+phase);float angle=position.x*6.283185;
  float height=(.24+4.35*q)*(.22+.78*pow(position.z,2.));
  float radius=(.16+a*(6.86-5.5*position.z))*(.21+.98*q);
  vec2 p=vec2(cos(angle),sin(angle))*radius+wind*a*a*.069;
  vec3 local=vec3(p.x,4.52+height*(a*4.-a*a*4.6),p.y);
  vec3 velocity=vec3(cos(angle),height*(4.-9.2*a)/max(.14,radius),sin(angle));
  slant=normalize((mat3(viewMatrix)*velocity).xy+vec2(.0001));
  alum=(1.-smoothstep(.49,.94,a))*smoothstep(.01,.1,a)*(.2+q*.73)*(1.-.97*scan);
  if(cut>.5&&p.y>.0)alum=0.;
  beam=mix(vec3(3.7,.52,.03),vec3(1.56,.051,.003),a)*(.28+1.92*position.y);
  vec4 X=modelViewMatrix*vec4(local,1.);
  gl_Position=projectionMatrix*X;
  gl_PointSize=clamp((.011+.049*position.y)*H*projectionMatrix[1][1]/max(1.,-X.z),1.2,36.);
 }`,
    fragmentShader: `varying vec3 beam;varying vec2 slant;varying float alum;
 void main(){vec2 d=gl_PointCoord-.5;d.y*=-1.;vec2 a=vec2(dot(slant,d),2.94*dot(slant,vec2(-d.y,d.x)));float l=dot(a,a);
 gl_FragColor=vec4(beam,alum*(exp(-14.*l)+.088*exp(-9.*dot(d,d))));}`,
  });
  const p = new T.Points(geo, mat);
  p.frustumCulled = false;
  p.renderOrder = 3;
  ctx.scene.add(p);
}
export function create(ctx, s) {
  const u = uniforms({ t: 0, heat: 0, front: 0, q: 0, wind: 0, scan: 0, cut: 0 });
  Object.assign(ctx.settings, {
    bloom: 0.196,
    threshold: 0.73,
    ao: 0.75,
    exposure: 1.09,
    grain: 0.6,
    vignette: 0.81,
  });
  sky(ctx.scene, u);
  const section = caldera(ctx, u);
  plume(ctx, u);
  fountains(ctx, u);
  return {
    camera(s, m) {
      const d = 0.069 * Math.sin(s.t * 0.084);
      return [
        [0, 4.66, 0, 0.568 + d, 0.137, 26.38, 39],
        [0, 5.03, 0, 1.14 + d, 1.165, 8.08, 49],
        [1.9, 3.34, 4.75, 0.98 + d, 0.26, 6.2, 47],
        [0, 2.74, 0, 0.12 + d, 1.306, 25, 50],
        [0, -0.13, 0, 0.0, 0.045, 27.4, 40],
      ][s.view];
    },
    fit: (s, m, a) => (s.compact ? Math.max(1, Math.min(1.36, 0.75 / a)) : 1),
    limits: (s) => (s.view === 4 ? [-0.12, 0.72] : [0.046, 1.548]),
    dissolve: (a, b) => a >= 3 || b >= 3,
    frame(s, m) {
      section.visible = s.view === 4;
      put(u, {
        t: m.t,
        q: m.q,
        heat: m.heat,
        front: m.front,
        wind: m.wind,
        scan: +(s.view === 3),
        cut: +section.visible,
      });
    },
    labels(s, m) {
      if (s.view === 4)
        return [
          [0.11, -3.14, '岩浆房'],
          [0.02, 2, '主通道'],
          [-3.3, 1.31, '岩脉'],
        ].map(([x, y, name], i) => ({
          id: 'm' + i,
          at: [x, y, 0.1],
          name,
          cmd: i === 1 ? 'view:1' : 'view:3',
        }));
      if (s.view === 3)
        return [
          [1.35, 5.1],
          [-3.3, 1.27],
          [3.83, -1.48],
        ].map(([x, z], i) => ({
          id: 'tm' + i,
          at: [x, elevation(x, z) + 0.15, z],
          name: ['A', 'B', 'C'][i] + ' · ' + Math.round(182 + 740 * m.channels[i]) + ' °C',
          cmd: 'view:2',
        }));
      return [];
    },
  };
}

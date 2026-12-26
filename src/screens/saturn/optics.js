/* SPDX-License-Identifier: MIT */
import {
  T,
  noise,
  shade,
  uniforms,
  shape,
  mesh,
  sin,
  cos,
  tau,
  lightBlend,
} from '../../shared/frontier/world.js';
import { inner, outer, fromKm, radius, density } from './orbit.js';

function profile() {
  const n = 4096,
    data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = inner + ((outer - inner) * (i + 0.5)) / n;
    const v = density(r);
    data.set(
      [
        v * 255,
        Math.max(
          0,
          Math.min(
            1,
            0.36 + 0.28 * Math.sin(3.6 * i) + 0.09 * cos(i * 1.257) + 0.19 * sin(r / 421),
          ),
        ) * 255,
        (r > 91975 && r < 117570 ? 0.9 : r > 122050 ? 0.71 : 0.42) * 255,
        255,
      ],
      4 * i,
    );
  }
  const texture = new T.DataTexture(data, n, 1);
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const vertex = `
 varying vec3 p;
 varying vec3 eye;
 uniform float tilt;
 void main(){
   p=position;
   float c=cos(tilt),s=sin(tilt);
   vec3 q=cameraPosition;
   eye=vec3(c*q.x+s*q.y,c*q.y-s*q.x,q.z);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const common = `
 varying vec3 p,eye;
 uniform vec3 sun;
 uniform float tilt,t,shadow,dotRing,scale;
 uniform sampler2D atlas;
 vec3 sampleRing(float r) {
   float x=(r*60268./3.-69100.)/72000.;
   return texture2D(atlas, vec2(clamp(x,0.,1.),.5)).rgb*step(0.,x)*step(x,1.);
 }
 float sq(float a){return a*a;}
 float bell(float x,float k){return exp(-x*x/(k*k));}
`;

const giant =
  common +
  noise +
  `
 // Coherent equatorial jets, a rotating hexagonal polar collar and
 // altitude-dependent shear. Axis coordinates avoid a seam at the meridian.
 vec3 gas(vec3 unit){
   float y=unit.y;
   float lon=atan(unit.x,unit.z);
   float az=.19*t*(.81+.15*cos(y*13.)+.08*cos(44.*y));
   float c=cos(az),s=sin(az);
   vec3 q=vec3(c*unit.x-s*unit.z,y,s*unit.x+c*unit.z);
   float polar=length(q.xz);
   float angle=lon-az;
   float corner=cos(mod(angle+3.14159,1.0471976)-.523598);
   float hex=polar*corner;
   float vel=.004+.015*bell(y-.536,.05)+.013*bell(y+.39,.055);
   float storm=fbm(q*19.+vec3(.012*t,0.,.021*t));
   float fine=n3(q*141.+36.*storm);
   float lat=y+vel*(storm-.5)+.0016*(fine-.5);
   float jet=n2(vec2(lat*43.,2.78))*.5+n2(vec2(lat*113.,.066))*.28+n2(vec2(lat*333.,5.))*.15+n2(vec2(lat*674.,15.63))*.07;
   float warm=smoothstep(.22,.85,.64+.14*cos(24.*lat)+.135*cos(51.*lat-.34)-.44*abs(lat)+.64*(jet-.5));
   float haze=.76+.58*jet+.04*(fine-.5)+.061*(storm-.49);
   vec3 c1=mix(vec3(.382,.325,.253),vec3(.949,.738,.443),warm)*haze;
   c1=mix(c1,vec3(.873,.741,.517),.7*bell(lat-.031,.137));
   c1=mix(c1,vec3(.89,.654,.365),.57*bell(lat+.245,.055));
   c1+=vec3(.263,.238,.196)*(bell(lat-.335,.017)+.55*bell(lat+.196,.0067)+.49*bell(lat-.616,.026)+.8*bell(lat-.41,.006));
   c1*=1.-.124*bell(lat+.22,.009)-.17*bell(lat-.504,.013)-.141*bell(lat+.493,.032);
   c1+=vec3(.61,.59,.53)*smoothstep(.543,.772,storm)*bell(lat-.536,.055);
   c1=mix(c1,vec3(.19,.227,.214)*(.51+jet),smoothstep(.665,.975,abs(lat))*.79);
   c1=mix(c1,vec3(.139,.252,.263)*(.67+storm),(1.-smoothstep(.205,.219,hex+.009*(storm-.5)))*step(.8,y));
   c1+=vec3(.22,.214,.186)*bell(hex-.213+.006*(storm-.5),.009)*step(.8,y);
   c1=mix(c1,vec3(.022,.036,.042),.73*bell(polar,.062));
   return c1;
 }
 void main(){
   vec3 u=normalize(p/vec3(1.,.902,1.)),N=normalize(u/vec3(1.,.902,1.));
   vec3 v=normalize(eye-p);
   float light=dot(N,sun);
   float view=max(dot(v,N),0.);
   float path=-p.y/(abs(sun.y)<.001?.001:sun.y);
   float r=length((p+sun*path).xz);
   vec3 ring=sampleRing(r);
   float through=exp(-ring.r*1.85/max(.039,abs(sun.y)));
   float occlusion=mix(1.,.037+.963*through,shadow*step(0.,path)*smoothstep(.001,.021,abs(sun.y)));
   float nd=pow(max(0.,light+.073),.61)*occlusion;
   float air=pow(clamp(1.-view,0.,1.),3.19);
   float halfLight=smoothstep(-.36,.46,light);
   float rays=.014+.026*smoothstep(.03,.78,abs(u.y));
   vec3 rgb=gas(u)*(.916*nd+.006+rays*halfLight+.007*max(0.,-u.y));
   rgb=mix(rgb,vec3(.289,.436,.64)*(.14+.86*occlusion),air*(.06+.94*halfLight)*.81);
   rgb+=air*air*(.004+.33*halfLight)*vec3(1.18,1.07,.894)*occlusion;
   rgb+=vec3(.009,.015,.027)*(.19+.69*air);
   gl_FragColor=vec4(rgb,1.);
 }`;

const rings =
  common +
  `
 void main(){
   float r=length(p.xz);
   vec3 d=sampleRing(r);
   vec3 v=normalize(eye-p);
   // Intersection of each fragment's solar ray with the oblate spheroid.
   vec3 e=vec3(1.,1./.902,1.);
   vec3 q=p*e,l=normalize(sun*e);
   float proj=dot(-q,l);
   float miss=length(q+l*max(0.,proj));
   float exposed=mix(1.,smoothstep(2.975,3.022,miss),shadow);
   float optical=d.r;
   float mu=abs(v.y);
   float mu0=abs(sun.y);
   float sunSide=step(0.,v.y*sun.y);
   float opacity=1.-exp(-optical*1.21/max(.029,mu));
   float scattered=(.12+1.14*pow(mu0,.56))*(.04+.89*d.r+.39*d.g);
   float darkside=.13+.448*exp(-3.5*optical);
   float lighting=mix(darkside,1.,sunSide);
   vec3 ice=mix(vec3(.402,.275,.19),vec3(.935,.801,.658),d.b);
   ice=mix(ice,vec3(.643,.635,.668),smoothstep(6.37,6.85,r)*.43);
   vec3 reflected=ice*(.014+.716*scattered*exposed*lighting);
   reflected+=.042*vec3(.679,.484,.324)*smoothstep(3.,5.64,r)*(.96-d.r*.59);
   float scan=abs(r-dotRing);
   float mark=1.-smoothstep(.0,.003+max(.002,fwidth(r)),scan);
   gl_FragColor=vec4(reflected+mark*vec3(1.56,.83,.294),max(opacity,mark));
 }`;

export function optics(root, tilt) {
  const u = uniforms({
    atlas: profile(),
    tilt,
    sun: new T.Vector3(),
    t: 0,
    shadow: 1,
    dotRing: -1,
    scale: 1,
  });
  const planet = new T.SphereGeometry(radius, 160, 92);
  planet.scale(1, 0.902, 1);
  const sphere = mesh(root, planet, shade(u, vertex, giant));
  const ringGeo = shape(384, 1, (u, v) => [
    fromKm(v ? outer : inner) * cos(u * tau),
    0,
    fromKm(v ? outer : inner) * sin(u * tau),
  ]);
  const ring = mesh(
    root,
    ringGeo,
    shade(u, vertex, rings, { transparent: true, depthWrite: false, side: T.DoubleSide }),
  );
  ring.renderOrder = 3;
  // A thin volume at the limb. Evaluate the tangent altitude of the eye
  // ray directly, so the halo stays narrow in close and distant views.
  const shell = new T.SphereGeometry(radius * 1.061, 144, 72);
  shell.scale(1, 0.902, 1);
  const glow = mesh(
    root,
    shell,
    shade(
      u,
      vertex,
      common +
        `
 void main(){
  vec3 e=vec3(1.,1./.902,1.);
  vec3 v=normalize((p-eye)*e),o=eye*e;
  vec3 q=o-dot(o,v)*v;
  float alt=max(0.,length(q)-3.);
  float light=smoothstep(-.32,.88,dot(normalize(q*e),sun));
  vec3 rgb=vec3(.203,.357,.615)*exp(-alt*39.)+vec3(.45,.476,.504)*exp(-alt*130.);
  gl_FragColor=vec4(rgb*(.04+light),.47);
 }`,
      { side: T.BackSide, ...lightBlend },
    ),
  );
  glow.renderOrder = 1;
  return { u, sphere, ring };
}

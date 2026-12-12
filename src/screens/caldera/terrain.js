/* SPDX-License-Identifier: MIT */
import {
  T,
  noise,
  randomField,
  shape,
  mesh,
  tau,
  clamp,
  smooth,
} from '../../shared/prism/objects.js';
const ridge = randomField(7, 81);
function profiles(angle, r) {
  let a = angle;
  a += 0.09 * Math.sin(a * 6 + r * 0.45) + 0.033 * Math.cos(r * 1.119 + a * 3.18);
  const fx = Math.cos(a),
    fz = Math.sin(a);
  const v =
    0.49 * ridge(fx * 9.746, fz * 9.746, 5) + 0.73 * ridge(fx * 4.561 + r * 0.05, fz * 4.561, 5);
  return v;
}
export function elevation(x, z) {
  const r = Math.hypot(x, z),
    a = Math.atan2(x, z),
    channel = profiles(a, r);
  const k = clamp((r - 1.64) / 13.22);
  const seam = 0.39 * ridge(x * 0.55, z * 0.55, 6) + 0.125 * ridge(x * 2, z * 2, 4);
  const floor = 5.35 - 1.66 * (1 - smooth(0.59, 1.69, r));
  let h = r < 1.64 ? floor : 5.35 * Math.pow(1 - k, 1.55);
  h +=
    (channel * (0.84 + 1.26 * Math.sin(tau * 0.5 * k)) -
      0.171 * Math.abs(Math.sin(21 * a + channel * 4 + r * 0.74)) +
      seam) *
    (0.35 + 0.65 * smooth(0.4, 3.8, r)) *
    (1 - smooth(9, 16, r));
  h += channel * 0.58 * smooth(0.52, 1.31, r) * (1 - smooth(1.56, 2.24, r));
  return (
    h +
    smooth(10, 28, r) *
      (0.24 + 4.9 * Math.abs(ridge(x * 0.07, z * 0.07)) + 1.1 * ridge(x * 0.38, z * 0.38, 5))
  );
}
const heatFns = `
vec3 lava(float h){
 h=clamp(h,0.,1.);
 return h*(vec3(.74,.022,.002)+h*vec3(4.,.46,.003)+pow(h,6.)*vec3(2.,2.5,.47));
}
vec3 thermal(float h){
 h=clamp(h,0.,1.);
 return mix(mix(vec3(.007,.009,.055),vec3(.39,.028,.36),smoothstep(.08,.42,h)),mix(vec3(1.8,.126,.004),vec3(2.1,2.6,1.12),smoothstep(.67,1.,h)),smoothstep(.34,.67,h));
}
`;
const rockVertex = `varying vec3 p,N;void main(){p=position;N=normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export function caldera(ctx, u) {
  const { scene, cheap } = ctx;
  const GEO = shape(
    cheap ? 240 : 432,
    cheap ? 116 : 208,
    (a, b) => {
      const radius = 0.013 + b * 9.32 + b ** 4 * 8.7 + b ** 14 * 32.5,
        x = radius * Math.sin(a * tau),
        z = radius * Math.cos(a * tau);
      return [x, elevation(x, z), z];
    },
    true,
  );
  const rock = ctx.texture('rock');
  rock.wrapS = rock.wrapT = T.RepeatWrapping;
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...u, rock: { value: rock } },
    vertexShader: rockVertex,
    fragmentShader:
      noise +
      heatFns +
      `
 varying vec3 p,N;uniform sampler2D rock;uniform float t,q,heat,front,scan,cut;
 float band(float x,float w,float shift){
   float e=abs(x+shift);return (1.-smoothstep(.0,1.,e/w))*.64+.36*exp(-e/(2.4*w));
 }
 void main(){
   if(cut>.5&&p.z>.0) discard;
   float r=length(p.xz);vec3 n=normalize(mix(normalize(N),normalize(cross(dFdx(p),dFdy(p))),.31));
   if(n.y<0.)n=-n;
   vec3 fw=abs(n);fw*=fw;fw/=max(.01,fw.x+fw.y+fw.z);
   vec3 rock0=texture2D(rock,p.xz*.41).rgb*fw.y+texture2D(rock,p.zy*.37).rgb*fw.x+texture2D(rock,p.xy*.425).rgb*fw.z;
   vec2 c=p.xz;
   vec2 d=c/max(r,.02);
   float grain=texture2D(rock,c*1.8).r;
   float chisel=fb2(c*3.9);
   float jitter=chisel-.5+(fb2(c*1.14)-.5)*1.68;

   float order=0.;

   for(int i=0;i<11;i++){
     float j=float(i);
     float a=j*.5711986+.239*sin(4.55*j)+.31;
     float w=.089*sin(1.76*j+r*1.74)+.22*sin(3.87*j+r*.82);
     vec2 local=vec2(sin(a),cos(a));
     if(dot(d,local)<.39)continue;
     float off=dot(c,vec2(local.y,-local.x))+w+.51*jitter+sin(r*.54+7.*j)*r*.084;
     float width=mix(.036,.156,.5+.5*cos(j*2.622))*(1.-.46*smoothstep(4.,13.,r))*(.46+.78*heat);
     float y=off+.4*jitter;float track=band(off,width,.0);
     float l=1.7+(6.2+4.31*cos(j*1.71))*front+max(q,.4)*.94;
     float tributary=.76*band(y,.44*width,smoothstep(2.6,6.,r)*(r*.153-.1*sin(2.*r+j)));
     float hot=max(track,tributary)*(1.-smoothstep(l-.61,l+.39,r));
     order=max(order,hot);
   }
   float cell=fb2((d*(r-t*.34)+jitter*.047)*6.3);
   float crust=smoothstep(.28,.68,cell*.78+chisel*.17+grain*.25);
   float lake=(1.-smoothstep(1.12,1.57,r+jitter*.39))*(.46+.5*heat);
   float fl=max(lake,pow(order,.66)*1.01)*(.37+crust*.81);
   float radiance=fl*1.07;
   vec3 K=normalize(vec3(-.63,.42,-.6));
   vec3 base=rock0*vec3(.224,.189,.17)*(.36+chisel*1.22+grain*.6);
   vec3 L=vec3(.27,.29,.39)+vec3(1.44,.86,.48)*max(dot(n,K),0.);
   vec3 col=base*L*(.3+.85*smoothstep(.04,.96,n.y));
   float light=q*(.08+max(.0,dot(n,normalize(vec3(.0,6.1,.0)-p))))/(1.+dot(c,c)*.18);
   col+=vec3(1.,.121,.012)*light*(.33+.93*grain);
   col+=lava(radiance)+vec3(.42,.036,.0012)*order;
   vec3 dir=p-cameraPosition;
   float fog=1.-exp(-max(0.,length(dir)-11.)*.044);
   vec3 air=mix(vec3(.041,.059,.088),vec3(.144,.081,.06),exp(-abs(p.x+7.)*.103));
   col=mix(col,air,fog*.96);
   if(scan>.5) {
     float temp=.047+fl*.96+light*.58+rock0.x*.18+chisel*.18;
     float contours=1.-smoothstep(0.,.045+fwidth(p.y),abs(fract(p.y*2.)-.5));
     col=thermal(temp)+contours*vec3(.068,.023,.063);
   }
   gl_FragColor=vec4(col,1.);
 }`,
  });
  mesh(scene, GEO, mat);
  // A section through the same landscape elevation field; the surface ends
  // exactly at the section, including the breached central crater.
  const cut = shape(430, 2, (a, b) => {
    const x = (a - 0.5) * 38;
    return [x, -6 + b * (6 + elevation(x, 0)), 0.004];
  });
  const section = mesh(
    scene,
    cut,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: u,
      vertexShader: rockVertex,
      fragmentShader:
        noise +
        heatFns +
        `
 varying vec3 p,N;uniform float heat,t;
 void main(){
  vec2 d=p.xy;float cells=fb2(d*1.43);
  float h=d.y-.11*d.x+.52*cells-.32*sin(.87*d.x);
  float r=length(vec2(d.x*.4,d.y+3.23))-.15*cells;
  float l=abs(d.x+.12*sin(1.9*d.y)+.25*(cells-.59))*(1.2-.12*d.y);
  float side=min(abs(d.y-.69*d.x+.975+.25*cells),abs(d.y+.341*d.x+.68+.15*sin(5.*d.x)));
  float v=max(1.-smoothstep(.12,.47,l),max(.97-smoothstep(.81,1.2,r),.84-smoothstep(.02,.14,side)+min(0.,(4.-abs(d.x)))));
  float shell=.37+.52*fract(h*1.88)+.17*sin(h*26.);
  float cracks=abs(fb2(vec2(h*4.,d.x*.51))-.5);
  vec3 base=vec3(.073,.045,.042)*shell*(.11+2.*cracks+.34*cells)*(.79+.21*sin(h*4.));
  float tube=1.-smoothstep(.26,1.22,l);
  float edge=exp(-abs(1.-r)*2.);
  vec3 z=base+vec3(.31,.043,.009)*(tube+edge);
  z+=lava(clamp(v,0.,1.)*(fb2(p.xy*3.7-vec2(0.,t*1.2))*.77+.39)*(.9+.36*heat));
  gl_FragColor=vec4(z,1.);
 }`,
    }),
  );
  return section;
}

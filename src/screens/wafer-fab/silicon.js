/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh } from '../../shared/voyage/fabric.js';
import { dies, radius, pitch, count } from './process.js';
const mask = `varying vec2 xy;
varying vec3 point;
uniform float passage,scan,mapping,inspection,pitch,side,macro,shutter;
uniform sampler2D wafer;
uniform vec2 selected;
float outline(vec2 p,vec2 halfWidth){
 vec2 d=abs(p)-halfWidth;
 return max(d.x,d.y);
}
float rectangle(vec2 p,vec2 h,float w){
 float a=outline(p,h);float aa=max(.00032,length(fwidth(p))*.4);
 return 1.-smoothstep(w-aa,w+aa,abs(a));
}
vec3 spectral(float p){
 return .53+.47*cos(6.2831853*(p+vec3(.0,.32,.67)));
}
void main(){
 vec2 m=xy/pitch;
 vec2 cell=floor(m+.5),f=fract(m+.5)-.5;
 vec2 coord=(cell+floor(side*.5)+.5)/side;
 float rad=length(xy),inside=step(rad,1.46);
 float datum=texture2D(wafer,coord).r;
 float coverage=step(.08,datum)*inside;
 vec3 view=normalize(cameraPosition-point);
 vec3 r=reflect(-view,vec3(0.,1.,0.));
 float grazing=pow(1.-abs(view.y),3.);
 float theta=atan(r.z,r.x);
 float spec=.31*sqrt(max(0.,view.y))+.55*view.x+.12*r.z;
 float phase=dot(xy,vec2(.312,-.16))+spec*.96+sin(r.z*5.)*.194+cos(theta)*.153;
 vec3 a=spectral(phase+.32);
 vec3 b=spectral(phase*.64-.26);
 float ribbon=.38*exp(-abs(r.x-.34)*7.)+.86*exp(-abs(r.x+r.z*.29+.13)*14.);
 vec3 tint=vec3(.008,.011,.049)+a*a*.53+b*b*.24+ribbon*a*.64;
 float light=pow(max(0.,cos((r.x+.31)*4.+r.z*1.1)),12.)*.57;
 vec3 reflection=vec3(.49,.73,1.)*(.012+.26*light+.19*ribbon);
 float die=1.-smoothstep(.468,.493,max(abs(f.x),abs(f.y)));
 float field=step(.26,fract(cell.x*.5+cell.y*.5+.03));
 float etched=rectangle(f,vec2(.432),.012);
 float micro=rectangle(f-vec2(.184,.1),vec2(.185,.25),.009);
 micro+=rectangle(f+vec2(.216,0.),vec2(.136,.36),.012);
 micro+=rectangle(f-vec2(.182,-.262),vec2(.185,.087),.009);
 vec2 u=fract(f*vec2(10.,15.))-.5;
 float blocks=rectangle(u,vec2(.281,.3),.06)*(.031+.057*field);
 vec2 wires=abs(fract((f+.02)*vec2(32.,28.))-.5);
 float contacts=(1.-step(.22,max(wires.x,wires.y)))*step(.373,max(abs(f.x),abs(f.y)));
 float fine=1.-smoothstep(.02,.099,length(fwidth(m)));
 float etchedAmount=1.-smoothstep(passage*3.-1.56,passage*3.-1.48,xy.x);
 vec3 film=tint*(.53+.14*field)+reflection;
 film*=.81+.12*cos(9.8*cell.x+3.74*cell.y);
 film+=vec3(.85,.61,.34)*contacts*.53*fine;
 film+=vec3(.42,.75,1.)*blocks*fine;
 film+=vec3(.9,.77,.59)*(.08*etched+.22*micro*fine);
 if(macro>.01){
    vec3 dieCol=mix(vec3(.016,.025,.064),film*.55,.82);
    vec2 regions=abs(f-vec2(.175,.089));
    float insideCore=1.-step(.17,max(regions.x,regions.y*.69));
    float lane=1.-smoothstep(.19,.24,abs(fract((f.y+step(.16,f.x)*.113)*49.)-.5));
    float plates=rectangle(fract(f*vec2(11.,16.))-.5,vec2(.413,.39),.038)*insideCore;
    float ram=rectangle(fract((f+.37)*vec2(20.,14.))-.5,vec2(.36,.4),.031)*(1.-insideCore);
    float via=1.-step(.156,length(fract(f*vec2(17.,25.))-.5));
    float feed=(1.-step(.36,max(abs(f.x),abs(f.y))))*(1.-insideCore);
    dieCol+=vec3(.63,.32,.14)*(ram*.34+plates*.21+lane*feed*.32);
    dieCol+=vec3(.56,.82,.91)*(.66*contacts+.31*micro+.28*etched+.48*via);
    float skew=sin(dot(cell,vec2(1.8,2.6)));
    float crack=abs(f.y-.49*f.x*skew-.018*sin(f.x*32.+cell.x)-.011*cos(79.*f.x)-.086*skew);
    float fault=(1.-smoothstep(.004,.031,crack))*(1.-smoothstep(.16,.42,abs(f.x)));
    if(datum>.74)dieCol=mix(dieCol,vec3(1.21,.09,.044),fault);
    if(datum>.37&&datum<.74)dieCol+=vec3(.87,.48,.08)*exp(-length((f-.07)*vec2(.75,1.4))*8.);
    film=dieCol;
 }
 film=mix(film,tint*.63+reflection*.73,.21*(1.-etchedAmount));
 if(mapping>.001){
   vec3 category=datum<.38?vec3(.013,.225,.207):datum<.72?vec3(.78,.32,.026):vec3(1.,.052,.04);
   film=mix(film,category*(.6+.4*field)+film*.22,mapping*.88);
 }
 vec3 col=mix(vec3(.037,.038,.089)+tint*.41,film,die*coverage);
 col+=vec3(.47,.5,.71)*pow(grazing,1.1);
 col+=vec3(.69,.8,.94)*(.09+.27*ribbon)*rectangle(f,vec2(.487),.009)*coverage;
 col+=vec3(.53,.71,.85)*smoothstep(1.466,1.487,rad);
 float exposed=exp(-abs(xy.x-passage*3.+1.5)*49.)*shutter;
 float scanned=exp(-abs(xy.y-scan*3.+1.5)*92.)*inspection*(1.-macro);
 col+=scanned*vec3(.04,1.73,1.42)+exposed*vec3(1.6,.53,3.61);
 float pointBox=rectangle(m-selected,vec2(.5),mix(.03,.008,macro));
 col+=vec3(1.73,1.29,.45)*pointBox*max(inspection,mapping);
 gl_FragColor=vec4(col,1.);
}`;
export function silicon(ctx) {
  const root = mount(ctx.scene);
  const b = ctx.fabric.batch(root);
  b.disc(0, -0.028, 0, radius, 0.046, 0xa7c9da, 128);
  b.hoop(0, -0.021, 0, radius - 0.005, 0.009, 0xe5f0ff, Math.PI / 2, 0, 0, 152);
  b.flush();
  const data = new Uint8Array(count * count);
  for (const d of dies) data[d.key] = [66, 141, 234][d.status];
  const texture = new T.DataTexture(data, count, count, T.RedFormat);
  texture.needsUpdate = true;
  const u = {
    wafer: { value: texture },
    side: { value: count },
    macro: { value: 0 },
    pitch: { value: pitch },
    selected: { value: new T.Vector2() },
    passage: { value: 0 },
    mapping: { value: 0 },
    scan: { value: 0 },
    shutter: { value: 0 },
    inspection: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 xy;varying vec3 point;
   void main(){
    xy=vec2(position.x,-position.y);
    vec4 v=modelMatrix*vec4(position,1.);
    point=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;
   }`,
    fragmentShader: mask,
  });
  const face = mesh(root, new T.CircleGeometry(radius, 160), mat, 0, 0, 0, false);
  face.rotation.x = -Math.PI / 2;
  return {
    root,
    face,
    update(s, m) {
      const d = m.selected;
      root.position.set(m.x, m.lift, m.z);
      u.selected.value.set(d.i, d.j);
      u.mapping.value = s.map ? (s.view === 4 ? 0.61 : 0.99) : 0;
      u.macro.value = +(s.view === 4);
      u.shutter.value = m.shutter;
      u.passage.value = m.expose;
      u.scan.value = m.scan;
      u.inspection.value = m.step === 4 ? 1 : 0;
    },
  };
}

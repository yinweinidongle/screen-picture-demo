/* SPDX-License-Identifier: MIT */
// Surfaces in the local frame of a swimming medusa. Waves in the distal
// tissue lag behind the muscle ring and decay towards the end of the stroke.
const tissue = `
 uniform float turns, seconds, current, gain, seedId;
 uniform vec3 cool, core, hot;
 varying vec2 st;
 varying vec3 eye,p;
 varying float pigment, spark, bend;
 const float TAU=6.28318530718;
 float pulse(float x){
   float f=fract(x);
   return smoothstep(.02,.31,f)*(1.-smoothstep(.31,.93,f));
 }
`;
export const vertex =
  tissue +
  `
 attribute float strand;
 void main(){
  st=uv;
  float v=uv.y;
  float phase=turns+seedId;
  float time=seconds+seedId*8.;
  float wave=TAU*phase;
  float flow=current;
  pigment=0.;spark=0.;bend=0.;
  #if defined(UMBRELLA) || defined(GUT)
    float a=TAU*uv.x;
    float angle=v*1.86;
    float k=pulse(phase+.08*(1.-v));
    float lobe=sin(24.*a+.27*sin(a*8.));
    float radius=sin(angle)*(1.-.23*k*smoothstep(.02,1.,v))*(1.51+.025*lobe*v*v+.041*cos(8.*a)*v);
    float y=1.42+cos(angle)*(1.17+.18*k)+.045*v*v*lobe+.058*sin(a*3.+time)*v;
    y+=.05*sin(48.*a)*pow(v,11.);
    #ifdef GUT
     float f=sin(a*4.+time*.28)*.5+.5;
     radius=(.43+.54*f)*sin(v*3.12)+.065;
     radius+=.047*sin(a*46.+21.*v+wave)*v;
     y=2.41-1.52*v+.09*f;
    #endif
    p=vec3(cos(a)*radius,y,sin(a)*radius);
    pigment=.5+.5*cos(8.*a);
    bend=k;
  #else
    float id=strand;
    float l=fract(id*.651+.1);
    float a=TAU*(id*.618034+.2);
    float contract=pulse(phase-v*.45);
    float curl=sin(a*4.+5.*v-time*1.28);
    float w=uv.x*2.-1.;
    #ifdef LACE
      float q=v*25.+id*3.8-time*2.1;
      float r=.18+.14*l+.17*sin(7.*v+id+time*.52);
      float theta=a+2.77*v+.28*sin(q*.31)+w*(.75+.18*sin(q));
      float frill=sin(q*4.5+sin(q*.8)*3.+w)*.046+sin(q*1.24+3.*w)*.08;
      float span=(.22+.12*curl+.06*sin(q*1.5))*(.24+.76*sin(v*3.14));
      r+=w*span+frill*(.1+w*w);
      r+=.16*sin(v*9.+id)*v;
      float y=1.49-v*(2.96+l*1.12)+w*.072*sin(q*1.7);
      p=vec3(cos(theta)*r,y,sin(theta)*r);
      p.x+=.36*sin(v*4.35-time*.72)*v*flow;
      p.z+=.21*cos(v*8.+a-time)*v*flow;
      p.x-=.46*v*v;
      spark=frill; pigment=l;
    #else
      // Fine filaments originate on the scalloped edge. The width vector
      // faces the lens, avoiding vanishing strips during macro orbits.
      float R=sin(1.86)*(1.-.23*contract)*(1.51+.025*sin(24.*a+.27*sin(8.*a))+.041*cos(a*8.));
      float h=1.42+cos(1.86)*(1.17+.18*contract)+.045*sin(24.*a+.27*sin(8.*a))+.058*sin(a*3.+time)+.05*sin(48.*a);
      float radial=R*(1.-.45*sin(v*3.6)+.15*sin(v*8.+time*1.25+a)*v);
      float len=1.04+4.43*l;
      float s=sin(a*1.6+time+v*9.3)*.18+sin(v*31.-id+time*1.8)*.037;
      radial+=s*v*flow;
      float theta=a+.25*v*sin(v*6.+time+.012*id);
      p=vec3(radial*cos(theta),h-len*v,radial*sin(theta));
      p.x-=flow*(.05*len+.95)*v*v;
      p.xz+=flow*vec2(.33,.15)*sin(vec2(6.,7.)*v+a-time*.67)*v;
      p.x+=.09*v*sin(23.*v+id-time);
      float width=(.0047+.0069*l)*mix(1.,.16,pow(v,3.));
      p+=vec3(1.,0.,0.)*mat3(modelViewMatrix)*width*w;
      pigment=l; spark=.36+.64*pow(max(0.,cos(97.*v+id+wave*1.)),7.);
    #endif
    p.y+=.083*sin(wave-6.*v)*v;
  #endif
  vec4 mv=modelViewMatrix*vec4(p,1.);
  eye=mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`;
export const fragment =
  tissue +
  `
 float grain(vec2 v){
  vec3 p3=fract(vec3(v.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float line(float x,float k){
   float q=abs(fract(x+.5)-.5);
   return exp(-q*q/k);
 }
 void main(){
  float x=st.x,v=st.y;
  float a=x*TAU;
  float t=seconds+seedId*8.;
  vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
  float f=clamp(abs(dot(n,normalize(eye))),.0,1.);
  float rim=pow(1.-f,2.8);
  float op=1.;
  vec3 col=vec3(0.);
  #ifdef UMBRELLA
   float u=x*32.+.16*sin(7.*v+8.*a)+.037*sin(v*28.-a*24.);
   float b=smoothstep(.01,.22,v);
   float split=sin(min(.56,v-.34)*5.5)*smoothstep(.28,.5,v)*.21;
   float veins=(line(u*.5,.00075)+.16*line(2.*u,.003)+.58*(line(u-split,.0008)+line(u+split,.0007)))*b;
   float edge=pow(v,14.);
   float ripple=.6+.4*sin(a*26.+3.*sin(a*4.));
   float net= .036*line(u*4.+1.5*sin(v*21.+a*8.),.012)*line(v*15.+sin(u*7.),.04);
   vec2 dots=vec2(x*230.,v*91.);
   float d=grain(floor(dots));
   float specks=step(.68,d)*(1.-smoothstep(.016,.135,length(fract(dots)-vec2(.5+.22*cos(30.*d),.5+.23*sin(38.*d)))));
   float band=line((v-.976)*6.,.005)+.57*line((v-.911)*5.,.003);
   float spec=pow(abs(dot(n,normalize(vec3(-.51,.61,.54)))),34.);
   float streak=pow(abs(dot(n,normalize(vec3(.75,.2,.5)))),48.);
   float bright=pow(clamp(.5+.5*sin(13.*v-TAU*turns),0.,1.),12.);
   col=mix(cool,hot,.06+.52*pigment*v);
   col*=.036+.061*b+.043*ripple+net;
   col+=core*(veins*(.15+.67*bright)+.06*line(u,.078))*b;
   col+=hot*(.42*veins+edge*(1.13+1.62*ripple)+band*.74+(.036+v*edge)*bright);
   col+=mix(cool,core,.57)*(specks*(1.56+2.3*v)*b+1.21*rim+spec*.61+streak*.51);
   col+=mix(core,hot,.52)*(.012+.255*pow(1.-v,8.));
   float cap=pow(1.-v,2.);
   col+=hot*(.17*cap+.013*b);
   // The far membrane is seen through the near membrane and the water in between.
   op=gl_FrontFacing?.71:.29;
  #elif defined(GUT)
   float marks=.178+line(x*41.+sin(v*13.),.039)*.14;
   col=mix(hot,core,.16+pigment*.23)*(marks+.78*rim)*(.6+.21*cos(31.*v));
   op=.77;
  #elif defined(LACE)
   float edge=pow(abs(x*2.-1.),6.);
   float rib=line(x*5.+sin(v*55.+3.*x)*.51,.009);
   float stripe=.6+.4*cos(v*123.+sin(x*8.)*2.);
   col=mix(core,hot,.2+.72*pigment)*(.069+.57*rim+.54*edge+.061*stripe+.052*rib);
   col+=cool*(edge*.25+.082*rim);
   op=(1.-smoothstep(.7,1.,v))*(.60+.23*pigment);
  #else
   col=mix(cool,hot,pigment)*(.52+.92*spark)+core*.14*spark;
   op=pow(1.-v,.53)*(.41+.48*pigment)*(1.-smoothstep(.35,1.,abs(x*2.-1.)));
  #endif
  gl_FragColor=vec4(col,op*gain);
 }`;

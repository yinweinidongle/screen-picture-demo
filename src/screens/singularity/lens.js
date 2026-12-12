/* SPDX-License-Identifier: MIT */
import { noise } from '../../shared/prism/objects.js';
export const lensShader =
  noise +
  `
uniform float clockT,light,mu,doppler,diagram,blue,stepSize;
uniform sampler2D grain;
vec3 stars(vec3 p,float density,float amount){
 vec3 cell=p*density,idx=floor(cell);
 float dice=hash31(idx);
 vec3 n=fract(cell)-vec3(.25+hash31(idx.zzx+1.)*.5,.2+hash31(idx.yxz+9.)*.6,.5);
 float size=.014+dice*.035;
 float r=dot(n,n);
 return mix(vec3(.41,.68,1.),vec3(1.,.71,.41),hash31(idx-3.7))*amount*
 smoothstep(.83,1.,dice)*(exp(-r/size)*.084+exp(-r*12./size)*2.8);
}
vec3 sky(vec3 p){
 vec3 band=normalize(vec3(.4,.78,-.24));
 float mask=exp(-abs(dot(p,band)) * 5.);
 float dust=fbm(p*6.21+4.5);
 float v=mask*(.34+dust)*smoothstep(.31,.79,dust);
 vec3 c=vec3(.00076,.0016,.0043)+vec3(.017,.025,.046)*v;
 c+=stars(p,112.,.84)+stars(p,223.,.57)+stars(p,37.,.28);
 return c;
}
float grainAt(vec2 p){return textureLod(grain,p/256.,.01).r;}
vec4 gas(vec3 p,vec3 eye){
 float r=length(p);
 float v=3./max(r,2.7);
 vec2 az=normalize(p.xz);
 float a=atan(az.x,az.y);
 float speed=pow(v,1.53);
 float flow=a-clockT*speed;
 float tilt=dot(vec3(az.y,0.,-az.x),eye);
 float beam=1.+tilt*doppler*.73*sqrt(v);
 float peak=pow(beam,2.28);
 vec2 swirl=vec2(cos(flow),sin(flow))*4.5;
 float disk=r+.199*grainAt(swirl+vec2(r*1.3,0.))+.103*sin(5.*a-2.*r)+.054*cos(a*19.+r*3.);
 float ripple=0.;
 vec2 d=vec2(disk*3.17,8.);
 float w=.52;
 for(int i=0;i<5;i++){
   ripple+=grainAt(d+swirl)*w;d*=2.17;swirl=mat2(1.03,1.32,-1.32,1.03)*swirl;w*=.499;
 }
 float rings=sin(disk*62.1+ripple*6.)*.15+.765;
 float flame=1.84*ripple*ripple*rings+.23*grainAt(d*.157);
 float outer=1.-smoothstep(7.4,17.,disk);
 float inner=smoothstep(2.89,3.4,disk+.2*ripple);
 float profile=outer*inner*pow(v,3.48)*(.146+2.42*flame);
 float ambient=exp(-.53*abs(disk-3.2))*.116*outer;
 float val=(profile+ambient)*peak*light;
 float t=clamp((beam-.13)*.39+v*.56-.31+ripple*.2,0.,1.);
 vec3 cool=mix(vec3(.123,.047,.427),vec3(.13,.54,1.),t);
 vec3 gold=mix(vec3(.99,.066,.0065),vec3(1.,.57,.237),t*t);
 vec3 hot=mix(gold,cool,blue);
 hot=mix(hot,vec3(1.,.932,.842),smoothstep(.74,1.11,t)*(.3+.32*flame));
 vec3 col=hot*val*2.4;
 float tau=clamp(profile*2.66+ambient,.0,.97)*min(1.,light*2.);
 return vec4(col,tau);
}
void main(){
 vec3 eye=normalize(cameraPosition),n=normalize(ray);
 if(diagram>.5){gl_FragColor=vec4(sky(n)*.51,1.);return;}
 float dist=length(cameraPosition);
 float cosine=dot(n,eye);
 vec3 across=normalize(n-cosine*eye+vec3(.0000001));
 float b=max(dist*length(cross(n,eye))/sqrt(max(.01,1.-mu/dist)),.02);
 float u=1./dist;
 float du=sqrt(max(.0000001,1./(b*b)-u*u+mu*u*u*u));
 vec3 axis=eye,perp=across;
 vec3 color=vec3(.0);
 float trans=1.;
 float da=stepSize,c=cos(da),s=sin(da);
 bool caught=false;
 float prevY=axis.y;float side=prevY>=0.?1.:-1.;

 for(int i=0;i<80;i++){
    float old=u,vin=du;
    du+=.5*da*u*(1.5*mu*u-1.);
    u+=da*du;
    du+=.5*da*u*(1.5*mu*u-1.);
    vec3 last=axis;
    axis=c*axis+s*perp;perp=c*perp-s*last;
    if(axis.y*side<.0){
      float f=prevY/(prevY-axis.y);
      float isect=mix(old,u,f)+f*(1.-f)*((1.-f)*(vin*da-u+old)+f*(u-old-da*du));
      if(isect>.055&&isect<.417){
       vec3 hit=normalize(mix(last,axis,f))/isect;
       vec4 m=gas(hit,eye);
       color+=trans*m.rgb;
       trans*=1.-m.a;
      }
      side=-side;
    }
    prevY=axis.y;
    if(u>=1.){caught=true; break;}
    if(u<=.0001){axis=normalize(mix(last,axis,old/max(old-u,.00001)));break;}
 }
 vec3 dir=axis;
 if(!caught)color+=sky(dir)*trans;
 float delta=abs(b-2.602);
 float limb=mu*(.47*exp(-delta*118.)+.207*exp(-delta*23.)+.037*exp(-delta*4.7));
 float d=dot(cross(eye,across),vec3(0.,1.,0.));
 vec3 tone=mix(vec3(1.,.455,.196),vec3(.215,.54,1.),blue);

 color+=limb*tone*(1.+d*.56*doppler)*light;
 float atmosphere=exp(-abs(b-3.)*.79)*.017*mu*smoothstep(2.15,2.79,b);
 color+=tone*atmosphere*light;
 gl_FragColor=vec4(color,1.);
}`;

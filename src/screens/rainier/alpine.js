/* SPDX-License-Identifier: MIT */
export const surfaceShader = `
varying vec3 p;
uniform sampler2D relief,stone;
uniform vec3 sun;
uniform float rise,clock,snowline,contours,mode,route,air;
uniform vec2 scan,pick;
uniform float picked;

vec3 textureNoise(vec2 uv){return texture2D(stone,uv/256.).rgb;}
float fineLine(float n,float px){
  float d=max(fwidth(n),.0001);
  return (1.-smoothstep(.0,d*px,abs(fract(n+.5)-.5)))*(1.-smoothstep(.22,.89,d));
}
vec3 colorMap(float e){
  vec3 c=mix(vec3(.012,.082,.12),vec3(.087,.395,.335),smoothstep(.75,2.36,e));
  c=mix(c,vec3(.92,.563,.227),smoothstep(2.3,3.4,e));
  return mix(c,vec3(1.15,1.18,1.25),smoothstep(3.4,4.32,e));
}
float patina(vec2 q){
  vec2 v=q+textureNoise(q*.36).xy*.55;
  return textureNoise(v).r*.58+textureNoise(v*2.47).g*.29+textureNoise(v*4.61).b*.13;
}
void main(){
  vec2 ground=p.xz;
  float h=p.y/rise;
  vec4 map=texture2D(relief,(ground/24.+.5)*(768./769.)+.5/769.);
  vec2 n=map.xy*2.-1.;
  float up=sqrt(max(.001,1.-dot(n,n)));
  vec3 normal=normalize(vec3(n.x,up,n.y));
  vec3 view=normalize(cameraPosition-p);
  float road=distance(ground,scan);
  float dist=length(cameraPosition-p);
  float farFade=smoothstep(9.5,12.,max(abs(ground.x),abs(ground.y)));
  vec3 coarse=textureNoise(ground*3.13);
  vec3 medium=textureNoise(ground*13.72+coarse.rg*1.39);
  vec3 fines=textureNoise(ground*63.79+medium.bg*.95);
  vec3 grit=textureNoise(ground*163.06+fines.r*.82);
  vec2 strata=vec2(ground.x-ground.y*.61,h+.09*ground.x+.032*ground.y);
  float stoneLedge=patina(strata*vec2(23.,139.)+medium.rg);
  float ice=patina(ground*vec2(6.8,21.)+coarse.bg);
  float crack=1.-smoothstep(.021,.126,abs(ice-.419)+medium.r*.098);
  float rock=dot(vec4(coarse.r,medium.g,fines.r,grit.g),vec4(.31,.27,.24,.18));
  float slope=1.-up;
  float cold=h-snowline+(ice-.5)*.47+(rock-.5)*.31-n.x*.14;
  float snow=smoothstep(-.149,.17,cold);
  snow*=1.-smoothstep(.158,.442,slope+.68*(rock-.53)-.048*(h-2.84)+.09*(stoneLedge-.5));
  float fir=(1.-smoothstep(1.54,2.14,h+coarse.r*.32))*(1.-smoothstep(.16,.36,slope));
  float glacier=snow*(1.-smoothstep(.021,.157,slope))*(1.-smoothstep(2.91,3.55,h));
  // Separate long, wind-scoured slabs from the high-frequency granite and ice.
  vec3 rockColor=mix(vec3(.069,.06,.064),vec3(.292,.268,.255),stoneLedge);
  rockColor*=clamp(rock*1.65,.26,1.4);
  vec3 trees=mix(vec3(.008,.042,.037),vec3(.061,.104,.067),fines.g*grit.r*1.18);
  vec3 base=mix(rockColor,trees,fir);
  vec3 snowColor=mix(vec3(.664,.72,.786),vec3(1.,.981,.909),ice);
  snowColor=mix(snowColor,vec3(.407,.743,.876),glacier*(.44+.32*medium.g));
  snowColor*=1.-crack*.32*(.51+1.08*slope);
  base=mix(base,snowColor,snow);
  vec3 small=fines-.5+.62*(grit-.5)+.27*(medium-.5);
  small.y*=.35;
  vec3 m=normalize(normal+small*mix(.91,.141,snow));
  float diffuse=max(0.,dot(m,sun));
  float shade=map.a;
  float ao=map.b;
  vec3 sky=mix(vec3(.052,.103,.21),vec3(.101,.21,.436),.5+.5*m.y);
  vec3 bounce=vec3(.113,.049,.018)*max(0.,-m.x)*(1.-shade)*.38;
  vec3 col=base*(sky*ao+bounce);
  col+=base*vec3(1.88,.876,.342)*diffuse*shade*(.81+.19*ao);
  float sparkle=pow(max(0.,dot(m,normalize(view+sun))),28.);
  col+=vec3(1.,.627,.424)*sparkle*.37*shade*snow;
  col*=.71+.29*ao;
  if(mode>.5){
    float grade=degrees(atan(length(n)/max(.001,up)/rise));
    vec3 ramp=mode<1.5?colorMap(h):mix(mix(vec3(.018,.144,.175),vec3(.32,.68,.49),smoothstep(2.,24.,grade)),mix(vec3(1.18,.412,.083),vec3(.62,.028,.019),smoothstep(38.,62.,grade)),smoothstep(22.,37.,grade));
    col=mix(col,ramp*(.42+.41*diffuse+.23*shade)*ao,.87);
  }
  float major=fineLine(h*2.,1.24);
  float minor=fineLine(h*10.,.77);
  vec3 ink=mix(vec3(1.1,1.24,1.29),vec3(.016,.076,.103),smoothstep(.188,.473,col.g));
  col=mix(col,ink,contours*(major*.44+minor*.232));
  float haze=1.-exp(-max(0.,dist-2.)*.032);
  vec3 lightFog=mix(vec3(.204,.362,.591),vec3(.66,.602,.541),smoothstep(1.83,4.533,h));
  col=mix(col,lightFog,haze*(.8-.28*smoothstep(2.,4.,h)));
  float plume=textureNoise(ground*.47+vec2(-.018*clock,.014*clock)).g;
  float bank=smoothstep(.0,.77,1.92-h+plume*.6);
  col=mix(col,vec3(.36,.522,.76),bank*.68*air);
  float survey=1.-smoothstep(0.,.2,road);
  float ring=abs(road-.362*fract(clock*.42));
  float pulse=(1.-smoothstep(.0,.016+fwidth(road),ring))*(1.-fract(clock*.42));
  col+=vec3(1.95,.57,.089)*route*(survey*.41+.88*pulse);
  float marker=length(ground-pick);
  float outline=1.-smoothstep(.0,.012+fwidth(marker),abs(marker-.162));
  col+=vec3(.43,1.32,1.42)*picked*(outline+.66*(1.-smoothstep(0.,.056,marker)));
  col=mix(col,vec3(.393,.51,.703),farFade*.94);
  gl_FragColor=vec4(col,1.);
}`;

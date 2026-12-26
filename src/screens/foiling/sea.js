/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  sceneQuad,
  shape,
  noise,
  shade,
  uniforms,
  seed,
  mix,
  clamp,
  cloud,
  generate,
  sin,
  cos,
} from '../../shared/frontier/world.js';

// A periodic height field. Store two central differences along with height,
// then sample separate advecting scales with filtered derivatives in the sea.
function ripples() {
  const n = 256,
    field = new Float32Array(n * n),
    rgba = new Uint8Array(n * n * 4);
  const rnd = seed(97211);
  for (const f of [4, 8, 16, 32, 64, 128]) {
    const grid = Array.from({ length: f * f }, rnd),
      a = (i, j) => grid[(i % f) * f + (j % f)];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * f) / n,
          v = (y * f) / n,
          i = Math.floor(u),
          j = Math.floor(v);
        let p = u - i,
          q = v - j;
        p *= p * (3 - 2 * p);
        q *= q * (3 - 2 * q);
        const k = mix(mix(a(i, j), a(i + 1, j), p), mix(a(i, j + 1), a(i + 1, j + 1), p), q);
        field[y * n + x] += (k - 0.5) * Math.pow(f / 4, -0.73);
      }
  }
  const at = (i, j) => field[((j + n) % n) * n + ((i + n) % n)];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      rgba.set(
        [
          clamp(0.5 + 4.61 * (at(i + 1, j) - at(i - 1, j))) * 255,
          clamp(0.5 + 4.61 * (at(i, j + 1) - at(i, j - 1))) * 255,
          clamp(0.5 + at(i, j) * 0.92) * 255,
          rnd() * 255,
        ],
        (j * n + i) * 4,
      );
  const t = new T.DataTexture(rgba, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const sky = `
 uniform float t,travel,damp,sub,heel,ride,knots,foam;
 uniform sampler2D swell;
 const vec3 sol=vec3(-.713,.365,-.598);
 vec3 air(vec3 d){
  float v=max(0.,d.y);
  float s=max(0.,dot(d,sol));
  vec3 c=mix(vec3(.524,.836,1.072),vec3(.018,.29,.724),1.-exp(-v*6.11));
  c=mix(c,vec3(.015,.119,.37),smoothstep(.29,1.1,v));
  c+=vec3(1.48,1.21,.911)*(pow(s,14.)*.327+.537*pow(s,150.)+11.*pow(s,1789.));
  return c;
 }
`;
const horizon =
  sky +
  noise +
  `
 void main(){
   vec3 d=normalize(ray);
   vec3 c=air(d);
   if(sub>.5){
    c=mix(vec3(.001,.033,.052),vec3(.016,.368,.434),smoothstep(-.62,.57,d.y));
    float beam=fb2(d.xz*vec2(57.,2.)/(.89-.25*d.y)+t*.043);
    c+=.121*vec3(.16,.8,1.)*beam*smoothstep(-.47,.44,d.y);
   }else{
    if(d.y>.009){
     vec2 uv=d.xz/(.084+d.y)*.255;
     vec3 a=texture2D(swell,uv*.402+t*.002).rgb;
     float b=texture2D(swell,uv+a.rg*.04-t*.003).b;
     float c1=smoothstep(.527,.852,a.b*.67+.33*b);
     c=mix(c,vec3(1.24,1.29,1.32),c1*.78);
     c+=vec3(.45,.49,.51)*smoothstep(.68,.815,b)*.4;
    }
    if(d.y<.182){
     float a=atan(d.x,d.z);
     for(int j=0;j<3;j++){
       float h=float(j);
       float mountain=fb2(vec2(a*2.38+h*16.,4.14));
       float line=.013+(.078-.021*h)*mountain+.012*fb2(vec2(a*81.,h));
       line*=.66+.43*sin(a*4.+h*2.1)+.16*cos(a*11.+h);
       line-=h*.006;
       float cover=1.-smoothstep(line-.00072,line+.00053,d.y);
       vec2 hill=vec2(a*141.,d.y*124.);
       float detail=fb2(hill+mountain*6.);
       float cut=n2(hill*3.);
       float shade=.16+.433*detail+.286*cut;
       vec3 coast=mix(vec3(.383,.604,.777),vec3(.028,.102,.097),h*.283+.29*mountain);
       coast*=.867+.322*shade;
       coast+=vec3(.071,.094,.083)*smoothstep(.41,.83,shade)*h;
       c=mix(c,coast,cover);
     }
     float block=hash21(floor(d.xz*1981.));
     float town=step(.747,block)*smoothstep(.56,.67,n2(d.xz*27.));
     c=mix(c,vec3(.72,.66,.574),town*(1.-smoothstep(.0014,.002+.004*(block-.71),d.y)));
     c=mix(c,vec3(.427,.659,.726),.48*(1.-smoothstep(.0,.072,d.y)));
    }
   }
   gl_FragColor=vec4(c,1.);
 }`;

const vertex = `
 uniform float t,travel,damp;
 varying vec3 p,n;varying float crest;
 void wave(inout vec3 q,inout vec2 slope,vec2 dir,float h,float k,float waveSpeed){
   float phase=k*dot(dir,position.xz+vec2(travel,0.))-waveSpeed*t;
   float a=h*damp;
   float c=cos(phase),s=sin(phase);
   slope+=k*a*c*dir;
   q.y+=a*s;
   q.xz+=.61*a*c*dir;
 }
 void main(){
   vec3 q=position;
   vec2 g=vec2(0.);
   wave(q,g,vec2(.731,.683),.121,.937,3.03);
   wave(q,g,vec2(.568,-.823),.073,1.827,4.23);
   wave(q,g,vec2(.18,.984),.034,3.41,5.777);
   wave(q,g,vec2(.946,.316),.023,5.076,7.064);
   wave(q,g,vec2(.368,-.929),.012,8.18,8.953);
   q.y*=1.-smoothstep(31.,93.,length(q.xz));
   n=vec3(-g.x,1.,-g.y);p=q;crest=q.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
 }`;

const fragment =
  sky +
  `
 varying vec3 p,n;varying float crest;
 float sq(float x){return x*x;}
 float trail(vec2 loc,float z,float x,float turb){
   float a=x-loc.x;
   float sep=abs(loc.y-z);
   float h=.077+.138*sqrt(max(.0,a))+.082*a;
   float width=max(.126,h);
   float q=sep/width;
   float w=.28*(1.-smoothstep(.07,1.,q));
   float arms=sq((sep-.98*width)/(.056+.38*width));
   w+=.59*exp(-arms)*(.65+.28*sin(a*1.757+2.6*turb));
   w+=.273*exp(-sq((sep-.026)/(.14+.186*width)));
   return w*smoothstep(-.22,.246,a)*(1.-smoothstep(2.,29.,a));
 }
 void main(){
   vec3 v=cameraPosition-p;float d=length(v);v/=d;
   vec2 x=p.xz+vec2(travel,0.);
   mat2 rot=mat2(.88,-.475,.475,.88);
   vec3 r1=texture2D(swell,x*.059+t*vec2(.026,.012)).rgb;
   vec3 r2=texture2D(swell,rot*x*.167+t*vec2(-.047,.012)).rgb;
   vec3 r3=texture2D(swell,x*.542+t*vec2(.157,-.059)).rgb;
   vec3 b=vec3((r1.rg-.5)*.47+(r2.rg-.5)*.315+(r3.rg-.5)*.225,0.).xzy;
   float soften=1.-smoothstep(32.,210.,d);
   vec3 N=normalize(mix(vec3(0.,1.,0.),n,soften)+damp*b*soften);
   float turb=r1.b*.28+r2.b*.39+r3.b*.33;
   vec2 pos=p.xz+vec2(.413*r2.b,(turb-.5)*.589);
   float wash=0.;
   for(int i=0;i<2;i++){
    float s=float(i)*2.-1.;
    float h=2.67*s;
    wash+=trail(pos,h+.25*s+.121,1.,r2.b)*.925+trail(pos,h,-5.63,r1.b)*.74;
    if(ride<.76)wash+=trail(pos,h,4.,turb)*.59;
   }
   float bubbly=wash*foam*clamp(knots*.044,.15,1.)*(.56+.76*r1.b);
   float streak=smoothstep(.561,.926,bubbly+.42*turb+.297*r3.b-.11)*(1.-smoothstep(13.,65.,d));
   float sun=clamp(dot(normalize(sol+v),N),0.,1.);
   float nearShadow=smoothstep(.05,1.,exp(-sq(p.x*.188)-sq((abs(p.z)-2.67)*1.42)));
   vec3 c;
   if(sub>.5){
    float rim=smoothstep(.589,.824,-dot(N,v));
    c=mix(vec3(.001,.079,.127),vec3(.628,1.127,1.331),rim*(.54+.43*r2.b));
    c+=vec3(.06,.64,.71)*r1.b*.145;
    c=mix(c,vec3(.74,.966,1.),streak*.82);
    vec3 depth=mix(vec3(.001,.033,.052),vec3(.016,.368,.434),smoothstep(-.62,.57,-v.y));
    c=mix(c,depth,1.-exp(-.053*d));
   }else{
    float f=clamp(dot(v,N),0.,1.);
    vec3 refl=reflect(-v,N);
    float fres=.022+.978*pow(1.-f,4.62);
    vec3 deep=mix(vec3(.0009,.055,.099),vec3(.004,.292,.317),clamp(.35+crest*1.31+.43*N.z+.36*turb,0.,1.));
    float sail=exp(-sq((p.x-1.67)*.19)-sq((p.z-1.1)*.51));
    float hull=exp(-sq((p.x-.31)*.157)-sq((abs(p.z)-2.73)*1.47));
    deep*=1.-.66*max(sail,hull);
    vec3 reflection=air(refl);
    reflection*=.39+.61*smoothstep(.016,.21,refl.y);
    reflection*=1.-.41*max(sail,hull);
    c=mix(deep,reflection,clamp(.018+fres*.719,0.,1.));
    c+=vec3(.025,.184,.152)*pow(max(0.,dot(v,-sol)),3.)*(1.-f);
    c+=vec3(1.2,1.121,.972)*(pow(sun,990.)*9.0+pow(sun,193.)*.52+pow(sun,48.)*.113);
    c+=vec3(.09,.47,.48)*bubbly*(.33+turb);
    c=mix(c,vec3(.945,1.172,1.268),streak);
    c=mix(c,vec3(.137,.373,.529),smoothstep(30.,389.,d)*.67);
   }
   gl_FragColor=vec4(c,1.);
 }`;

export function ocean(ctx) {
  const u = uniforms({
    swell: ripples(),
    sources: generate(4, () => new T.Vector3()),
    t: 0,
    travel: 0,
    damp: 1,
    sub: 0,
    heel: 0,
    ride: 1,
    knots: 30,
    foam: 1,
  });
  sceneQuad(ctx.scene, horizon, u);
  const stretch = (a) => a * (19.4 + 14.21 * a * a + 534 * a ** 16);
  const n = ctx.cheap ? 132 : 210;
  mesh(
    ctx.scene,
    shape(n, n, (a, b) => [stretch(a * 2 - 1), 0, stretch(b * 2 - 1)]),
    shade(u, vertex, fragment, { side: T.DoubleSide }),
  );
  const rnd = seed(7917),
    count = ctx.cheap ? 1810 : 4400;
  const mist = cloud(
    ctx.scene,
    shade(
      { ...u, pixels: ctx.pixels },
      `
 uniform float t,ride,knots,sub,pixels,travel,heel;uniform vec3 sources[4];
 attribute vec2 info;varying float fade;
 void main(){
  float side=sign(position.y);
  float rudder=step(.688,info.y);
  float hull=step(.833,info.y)*(1.-smoothstep(.39,.57,ride));
  float time=fract(.211*travel+info.x);
  float scale=mix(1.,.636,rudder)+hull*.24;
  float speed=clamp(knots/33.,.17,1.47);
  float h=(.363+.95*abs(position.y))*scale*speed;
  vec3 q=vec3(mix(mix(1.01,-5.56,rudder),4.22,hull),
    .01+4.*time*(1.-time)*h*(.49+.29*scale),
    side*(2.67+.21*(1.-rudder))+.122);
  q.x+=position.x*.209-time*(5.+position.z*1.47)*speed;
  q.z+=position.x*(.06+time*1.699);
  q.y-=.59*time*time*time;
  if(sub>.5){int id=(side>0.?1:0)+(rudder>.5?2:0); q=sources[id]+vec3(-.102-time*6.,.796*time*time+.433*time*position.y,sign(position.x)*(.946-.27*rudder)+.341*position.z*time);
   if(info.x>.946)q=vec3(7.*position.x,-1.3+position.y,3.+position.z*5.); }
  vec4 p=modelViewMatrix*vec4(q,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp((.022+.036*abs(position.y))*pixels/max(1.,-p.z),1.,21.);
  fade=speed*(1.-smoothstep(.24,.99,time))*(.871-.46*abs(position.y));
 }`,
      `varying float fade;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(1.56,1.72,1.79,(1.-smoothstep(.175,1.,r))*fade);
 }`,
      { transparent: true, depthWrite: false },
    ),
    generate(count, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]).flat(),
    { info: [generate(count, () => [rnd(), rnd()]).flat(), 2] },
  );
  return { u, mist };
}

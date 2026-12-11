import * as T from 'three';
import { texture } from './kit.js';
import { towers, random } from './plan.js';

const globals = `
uniform sampler2D city,contact;
uniform float day,time,selected,eco,inside;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float line(float u,float width){
 float edge=abs(fract(u+.5)-.5);
 float px=clamp(fwidth(u)*.68,.001,.42);
 return 1.-smoothstep(max(width-px,0.),width+px,edge);
}
vec3 air(vec3 rgb,vec3 p){
 float r=length(p.xz);
 float fog=smoothstep(98.,297.,r);
 return mix(rgb,mix(vec3(.061,.147,.24),vec3(.627,.762,.86),day),fog*.78);
}
vec3 environment(vec3 d){
 float lon=atan(d.x,-d.z);
 float v=.49+.87*asin(clamp(d.y,-1.,1.));
 vec2 st=vec2(.54+lon*.424,clamp(v,.012,.996));
 vec3 col=texture2D(city,st).rgb;
 float seam=smoothstep(2.67,3.1416,abs(lon));
 col=mix(col,texture2D(city,vec2(.182,st.y)).rgb,seam);
 col*=.65+.35*smoothstep(.22,.5,v);
 col=mix(col,vec3(.06,.151,.295),smoothstep(.87,1.48,v));
 col=mix(col,sqrt(col)*vec3(.84,1.,1.08)+vec3(.15,.19,.2),day);
 return col;
}
`;
const vertex = `
attribute vec4 paint;
varying vec4 ink;
varying vec3 p,norm;
void main(){
  ink=paint;
  vec4 local=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
    local=instanceMatrix*local;
    n=mat3(instanceMatrix)*n;
  #endif
  vec4 world=modelMatrix*local;
  p=world.xyz;norm=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
// Display-referred finishes. The glass reflects the same skyline as the sky dome.
// The contact texture bakes the local occlusion and pools of light into one lookup.
const finishes =
  globals +
  `
uniform sampler2D ambient;
uniform vec4 roomLights;
uniform float division;
varying vec3 p,norm;
varying vec4 ink;
void main(){
  vec3 n=normalize(norm);
  vec3 eye=normalize(cameraPosition-p);
  float f=ink.w;
  float diffuse=max(0.,dot(n,normalize(vec3(.64,.8,.36))));
  float grain=hash(gl_FragCoord.xy)-.5;
  vec3 c=ink.rgb;
  vec3 sun=mix(vec3(.88,.94,1.),vec3(1.,.995,.93),day);
  vec3 light=(.38+.32*diffuse+.16*n.y+day*.26)*sun;
  vec3 col=c*light;
  if(f<.5){
    float fres=pow(max(0.,1.-abs(dot(n,eye))),3.);
    col+=vec3(.09,.15,.21)*fres;
    col+=vec3(.24,.257,.27)*pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.64,.8,.36)))),38.);
    col+=grain*.028;
  }else if(f<1.5){
    col=c*(1.-day*.32);
  }else if(f<2.5){
    float grass=.47*noise(p.xz*1.18)+.35*noise(p.xz*.42)+.18*noise(p.xz*9.);
    col=c*(.4+grass*1.12+day*.27)+grain*.053;
    col+=eco*vec3(.015,.188,.104)*(.57+.43*cos(length(p.xz)*.68-time*2.4));
  }else if(f<3.5){
    vec2 st=p.xz*vec2(.545,.99);
    st.x+=.5*mod(floor(st.y),2.);
    float joint=max(line(st.x,.008),line(st.y,.016));
    col*=.88+hash(floor(st))*.21-joint*.23;
    col+=grain*.039;
  }else if(f<4.5){
    vec3 ref=environment(reflect(-eye,n));
    col=mix(c*.66,ref,.34+.52*pow(1.-abs(dot(eye,n)),2.));
  }else if(f<5.5){
    vec2 st=p.xz*vec2(.76,6.);
    col=c*(.68+.27*noise(st)+day*.17-.21*line(st.y,.025));
  }else if(f<6.5){
    col=c*(.68+day*.48)+grain*.053+noise(.75*p.xz)*.027;
    float wet=noise(.167*p.xz+.17*noise(.54*p.xz));
    col+=vec3(.027,.058,.088)*wet;
  }else if(f<7.5){
    vec2 st=vec2((abs(n.z)>.7?p.x:p.z)*.40,p.y*.295);
    vec2 cell=floor(st);
    float a=hash(cell+floor(p.xz*.012));
    float panes=(1.-line(st.x,.069))*(1.-line(st.y,.14));
    float on=smoothstep(.813,.91,a);
    col=mix(c*light*.7,vec3(.058,.111,.176)+hash(floor(st/vec2(3.,1.)))*.063,panes);
    col+=mix(vec3(.97,.69,.34),vec3(.43,.72,.98),step(.92,a))*panes*on*(.78-.57*day)*hash(floor(st*vec2(.72,1.)));
    col+=day*.17;
  }else if(f<8.5){
    col=c*(.89+.09*diffuse+.07*n.y);
  }else{
    col=c*light+grain*.014;
    float vein=noise(p.xz*vec2(.92,3.7)+sin(p.x*.51));
    col+=.077*vein-.04*line(p.x/2.,.005)-.04*line(p.z/2.,.005);
  }
  if(inside<.5 && p.y<2.25 && f!=1. && max(abs(p.x),abs(p.z))<142.){
    vec4 map=texture2D(contact,p.xz/288.+.5);
    float weight=1.-smoothstep(.24,2.25,p.y);
    col*=(1.-weight*(1.-map.r))*(1.-weight*map.a*(.092+.41*day));
    col+=vec3(.75,.405,.16)*map.g*weight*(1.-day*.9);
    col+=vec3(.093,.466,.84)*map.b*weight*(1.-day*.86);
  }
  if(inside>.5 && f!=1.){
    col*=vec3(1.2,1.15,1.12)*(.91+.09*smoothstep(.0,1.,p.y));
    if(p.y<.12)col*=.45+.55*texture2D(ambient,p.xz/44.+.5).r;
    vec2 side=step(vec2(division,0.),p.xz);
    float enabled=mix(mix(roomLights.x,roomLights.y,side.x),mix(roomLights.z,roomLights.w,side.x),side.y);
    col*=1.-vec3(.53,.46,.35)*(1.-enabled)*smoothstep(.72,1.74,abs(p.x-division))*smoothstep(.99,2.1,abs(p.z));
  }
  col=air(col,p);
  float distance2D=length(p.xz);
  if(distance2D>129.){
    float mask=smoothstep(129.,265.,distance2D);
    float elevation=smoothstep(.13,.39,eye.y);
    vec3 backdrop=environment(-eye);
    float src=mix(.99,.58,elevation);
    col=mix(col,backdrop,src*mask);
  }
  gl_FragColor=vec4(col,1.);
}`;
const glass =
  globals +
  `
varying vec2 st;
varying vec3 p,norm;
varying float tower;
void main(){
 vec3 n=normalize(norm),v=normalize(cameraPosition-p);
 vec3 tangent=vec3(n.z,0.,-n.x);
 float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec2 uv=fract(st);
 vec2 pane=floor(st);
 float cell=hash(pane+17.*tower);
 float floorSeed=hash(vec2(pane.y,tower*92.));
 float seed=hash(vec2(floor((st.x+2.*floorSeed)/3.6),pane.y+tower*40.));
 float lit=smoothstep(.49,.59,.74*seed+.26*floorSeed);
 if(pane.y<1. || tower>3.5)lit=.95;
 if(mod(pane.y,6.)==2.) lit*=.51;
 float light=lit*(1.-.78*day);
 // Recess room details behind the glass using a view-dependent offset.
 vec2 slope=vec2(dot(v,tangent),v.y)/max(.35,dot(n,v));
 vec2 room=st-vec2(1.43,.41)*slope;
 float wall=hash(floor(vec2(room.x*3.7,st.y)));
 vec3 amber=mix(vec3(1.,.63,.31),vec3(1.,.91,.72),step(.749,seed));
 if(seed>.871 && tower<3.5) amber=vec3(.72,.904,1.);
 vec3 office=amber*(.56+.3*wall+.14*cell)*light;
 float desk=smoothstep(.22,.28,uv.y-.072*wall+.15*slope.y);
 float blind=step(.78,cell)*smoothstep(.6-.42*cell,.65-.42*cell,uv.y);
 office*=mix(.26,1.,desk);
 office*=1.-(.41+.32*line(st.y*19.,.046))*blind;
 float rib=line(room.x*2.15,.043)*(1.-smoothstep(.23,.67,uv.y));
 office*=1.-.64*rib;
 float strip=line(st.y-.795+.165*slope.y,.022)*step(.19,fract(room.x*.76));
 office+=amber*strip*(.17+.35*light);
 vec3 reflected=reflect(-v,n);
 reflected.y+=.018*sin(st.x*3.14)+.011*(cell-.5);
 vec3 env=environment(reflected);
 env+=.067*hash(vec2(pane.x,tower));
 float level=smoothstep(.1,5.,st.y);
 vec3 shadow=vec3(.018,.07,.104)+vec3(.01,.085,.14)*level;
 vec3 film=mix(shadow,env,.32+.39*fresnel+.09*day);
 film+=vec3(.02,.042,.065)*sin(st.x*.34+2.4*tower);
 film+=office*(.88-.32*fresnel);
 float mullion=line(st.x,.037);
 float joint=line(st.x/4.,.016);
 float slab=line(st.y,.123);
 float frame=max(mullion*.78,joint);
 vec3 trim=mix(vec3(.103,.18,.236),vec3(.43,.576,.685),.27+.36*n.x+.19*day);
 vec3 col=mix(film,vec3(.052,.12,.196)+env*.20,slab);
 col=mix(col,trim*.74,frame);
 col+=vec3(.33,.45,.55)*line(st.x-.054,.013)*.27;
 col=mix(col,trim*1.11,line(st.y+.025,.026));
 col+=vec3(.31,.67,1.)*line(st.y-.105,.009)*.25;
 float litTower=1.-step(.45,abs(tower-selected));
 if(litTower>.5){
   float wave=exp(-pow(abs(fract(time*.238-st.y*.047)-.5)*24.,2.));
   col+=vec3(.012,.49,.68)*(.19+wave+.35*fresnel);
 }
 col*=.82+.18*smoothstep(0.,5.,p.y);
 gl_FragColor=vec4(air(col,p),1.);
}`;
export function surfaceMaterials(city, uniforms) {
  city.wrapS = T.MirroredRepeatWrapping;
  const shadows = [],
    warm = [],
    cool = [];
  function stamp(x, z, rx, rz, level = 0.73, channel = 0) {
    [shadows, warm, cool][channel].push([x, z, rx, rz, level]);
  }
  for (const b of towers) stamp(b.x, b.z, b.w * 0.9, b.d, 1);
  function bake() {
    const map = texture(1536, 1536, (ctx, w, h) => {
      ctx.fillStyle = '#f00000';
      ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      ctx.scale(w / 288, h / 288);
      for (const [list, ink] of [
        [shadows, '0,0,0'],
        [warm, '0,255,0'],
        [cool, '0,0,255'],
      ]) {
        if (list !== shadows) ctx.globalCompositeOperation = 'lighter';
        for (const [x, z, rx, rz, intensity] of list) {
          ctx.save();
          ctx.translate(x, z);
          ctx.scale(rx, rz);
          const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          gradient.addColorStop(0, 'rgba(' + ink + ',' + intensity + ')');
          gradient.addColorStop(0.44, 'rgba(' + ink + ',' + 0.54 * intensity + ')');
          gradient.addColorStop(1, 'rgba(' + ink + ',0)');
          ctx.fillStyle = gradient;
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
        }
      }
    });
    // The fourth channel stores the directional shadow footprint. Packing it
    // here avoids a shadow pass every frame and keeps day/night continuous.
    const ctx = map.image.getContext('2d'),
      size = map.image.width;
    const target = ctx.getImageData(0, 0, size, size);
    ctx.resetTransform();
    ctx.clearRect(0, 0, size, size);
    ctx.translate(size / 2, size / 2);
    ctx.scale(size / 288, size / 288);
    ctx.fillStyle = 'black';
    ctx.filter = 'blur(7px)';
    for (const { x, z, w, d, n } of towers) {
      const dx = n * 1.34,
        dz = n * 0.85;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, z + d / 2);
      ctx.lineTo(x - w / 2, z + d / 2);
      ctx.lineTo(x - w / 2 - dx, z + d / 2 - dz);
      ctx.lineTo(x - w / 2 - dx, z - d / 2 - dz);
      ctx.lineTo(x + w / 2 - dx, z - d / 2 - dz);
      ctx.lineTo(x + w / 2, z - d / 2);
      ctx.closePath();
      ctx.fill();
    }
    const shadow = ctx.getImageData(0, 0, size, size);
    // Use a separate byte buffer. Canvas premultiplication would discard RGB
    // wherever the projected shadow is fully transparent.
    for (let i = 3; i < target.data.length; i += 4) target.data[i] = shadow.data[i];
    const baked = new T.DataTexture(new Uint8Array(target.data.buffer), size, size);
    baked.magFilter = T.LinearFilter;
    baked.minFilter = T.LinearFilter;
    baked.needsUpdate = true;
    uniforms.contact.value = baked;
    map.dispose();
  }
  const solid = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: vertex,
    fragmentShader: finishes,
  });
  const facade = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
   attribute float building;
   varying vec2 st;varying vec3 p,norm;varying float tower;
   void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;norm=normal;st=uv;tower=building;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: glass,
  });
  return { solid, facade, stamp, bake };
}
export function skybox(scene, uniforms) {
  const mat = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec3 ray;varying vec2 st;
 void main(){st=uv;ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
 gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader:
      globals +
      `
 varying vec3 ray;varying vec2 st;
 void main(){
   vec3 dir=normalize(ray);
   vec3 col=environment(dir);
   col=mix(col,vec3(.067,.154,.253)+day*.35,smoothstep(.27,.7,-dir.y));
   col*=1.-.24*dot(st-.5,st-.5);
   gl_FragColor=vec4(col,1.);
 }`,
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  scene.add(sky);
}
export { globals };

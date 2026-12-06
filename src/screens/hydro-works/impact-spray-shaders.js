import * as T from 'three';
import { waterFieldGLSL } from './water-fields.js';

const turbulence = `
float jHash(vec2 p) {
  vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973));
  h += dot(h, h.yzx + 33.33);
  return fract((h.x + h.y) * h.z);
}
float jNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(jHash(i),jHash(i+vec2(1,0)),f.x),
             mix(jHash(i+vec2(0,1)),jHash(i+1.),f.x),f.y);
}
`;

// Each breaking tongue and its daughter droplets share an impact event, launch plane,
// hydraulic history and clock. Only the fragments diverge after detachment.
const splashPhysics = `
  uniform float time,bay,impactAge,centre,fallSpeed,jetDepth,froude;
  attribute vec4 eventSeed, variation;
  ${waterFieldGLSL}
  float salt(float n){return fract(sin(n*37.719)*2773.143);}
  struct Burst {vec3 start; vec3 velocity;float age;float wet;float work;float width;float key;};
  Burst launch(float crossPos,float lag){
    float period=1.35+1.07*eventSeed.y;
    float clock=time/period+eventSeed.x;
    float key=eventSeed.z*111.+floor(clock)*9.23+bay*120.;
    float age=fract(clock)*period-lag;
    vec3 source=dischargeAt(bay,impactAge+max(0.,age));
    float q=source.x;
    float e=sqrt(clamp(q/510.,0.,1.30));
    float wet=smoothstep(.32,8.5,q)*smoothstep(.12+eventSeed.w*.79-.10,.12+eventSeed.w*.79+.08,e);
    float width=mix(2.4,6.42,smoothstep(.8,36.,q));
    float crossOrigin=mix(-.94,.94,fract(eventSeed.z+salt(key*.19)*.34));
    float side=2.*salt(key)-1.;
    float jet=sqrt(19.62*max(.03,jetDepth));
    float jump=clamp(.43+.1*sqrt(max(0.,froude)),.48,.87);
    float throwSpeed=(.58*fallSpeed+.75*jet+2.6*jump)*(.39+.64*e);
    float ykick=clamp(throwSpeed*(.57+salt(key+12.)*.49),1.,10.2);
    float fan=.48+.60*e;
    Burst s;
    s.start=vec3(centre+crossOrigin*width+crossPos*.24,1.19+e*(.26+.37*salt(key+1.)),
                 48.+(.8+2.6*salt(key+17.))*(.55+.45*e)+crossPos*.23*side);
    s.velocity=vec3((side*.34+crossPos*.19)*ykick*fan,
                 ykick*(1.-.27*crossPos*crossPos), (salt(key+2.)*.47+.21)*ykick-crossPos*.63*side);
    s.age=age;s.wet=wet;s.work=e;s.width=fan;s.key=key;return s;
  }
  void flight(vec3 start,vec3 initial,float drag,float age,out vec3 pos,out vec3 velocity){
    vec3 steady=vec3(1.15,-9.81/drag,.80);
    float decay=exp(-drag*max(0.,age));
    pos=start+steady*max(age,0.)+(initial-steady)*(1.-decay)/drag;
    velocity=steady+(initial-steady)*decay;
  }
`;

const sprayLight = `
  uniform samplerCube environmentMap;
  const vec3 sunDir=vec3(-.578,.760,.310);
  vec3 liquidLight(vec3 n,vec3 pos,float foam,float rough){
    vec3 eye=normalize(cameraPosition-pos);if(dot(eye,n)<0.) n=-n;
    float fres=.021+.979*pow(1.-max(0.,dot(n,eye)),5.);
    vec3 refl=reflect(-eye,n);
    vec3 env=max(textureCube(environmentMap,refl).rgb,
                 mix(vec3(.044,.087,.076),vec3(.39,.54,.60),smoothstep(-.28,.65,refl.y))*.65);
    float nh=max(0.,dot(n,normalize(eye+sunDir)));
    float a2=rough*rough;
    float den=nh*nh*(a2-1.)+1.;
    float flash=min(2.3,a2/(den*den+.00001)*(.006+.023*fres));
    vec3 transmitted=textureCube(environmentMap,refract(-eye,n,.750)).rgb;
    vec3 liquid=mix(vec3(.049,.109,.099)+transmitted*vec3(.38,.45,.43),env,.22+.74*fres);
    float light=.52+.39*max(0.,dot(n,sunDir));
    return mix(liquid,vec3(.72,.80,.75)*light,foam)+vec3(1.,.88,.69)*flash;
  }
`;

function sprayInstances(base, events, countPerEvent, rng) {
  const g = new T.InstancedBufferGeometry();
  g.index = base.index;
  for (const [name, attribute] of Object.entries(base.attributes)) g.setAttribute(name, attribute);
  const count = events.length * countPerEvent;
  const groups = new Float32Array(count * 4),
    jitter = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const event = Math.floor(i / countPerEvent);
    const slot = ((i % countPerEvent) * events.length + event) * 4;
    groups.set(events[event], slot);
    jitter.set([rng(), rng(), rng(), rng()], slot);
  }
  g.setAttribute('eventSeed', new T.InstancedBufferAttribute(groups, 4));
  g.setAttribute('variation', new T.InstancedBufferAttribute(jitter, 4));
  g.instanceCount = count;
  return g;
}

function impactFilms(events, uniforms, rng) {
  const geometry = sprayInstances(new T.PlaneGeometry(1, 1, 9, 8), events, 1, rng);
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      name: 'Breaking tongues of aerated water',
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `
      varying vec3 wp;varying vec2 filmUV;varying vec4 liquid;
      ${splashPhysics}
      void main(){
        float u=uv.x*2.-1., feed=.12+.18*eventSeed.y;
        Burst b=launch(u,feed*uv.y);
        float age=b.age,lip=smoothstep(0.,.11,age);
        vec3 pos,v;flight(b.start,b.velocity,.31,age,pos,v);
        // The fan edges roll laterally; the front row tears first. Successive rows leave the
        // same moving tongue a fraction of a second later, giving it actual curved thickness.
        float fold=sin(u*7.2+b.key+age*6.)+.43*sin(u*15.-age*8.+b.key);
        pos.z+=fold*(.09+.12*b.work)*lip*(.5+uv.y*.5);
        pos.y+=.17*fold*lip*sin(uv.y*3.14);
        wp=(modelMatrix*vec4(pos,1.)).xyz;filmUV=vec2(u,uv.y);
        liquid=vec4(b.wet*smoothstep(-.02,.08,age)*smoothstep(1.06,1.40,pos.y),age,b.key,b.work);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
      fragmentShader: `
      varying vec3 wp;varying vec2 filmUV;varying vec4 liquid;
      ${sprayLight}
      ${turbulence}
      void main(){
        if(liquid.x<.01)discard;
        float age=liquid.y;
        vec2 uv=filmUV;
        vec2 domain=vec2(uv.x*3.4,uv.y*2.6)+vec2(liquid.z*.44,liquid.z*.2);
        float fold=jNoise(domain), filament=jNoise(domain*2.4+vec2(5.,age*.6));
        float skin=jNoise(domain*5.1+vec2(age*1.8,filament));
        float breakage=smoothstep(.065,.60,age)*(.77+.23*uv.y);
        float edge=1.-smoothstep(.66,1.,abs(uv.x)+(.46-skin)*.17);
        float tear=smoothstep(.80*breakage-.115,.80*breakage+.095,.45*fold+.38*filament+.17*skin);
        float alpha=liquid.x*edge*tear*(1.-smoothstep(.52,.99,age))*(.26+.21*filament);
        if(alpha<.018)discard;
        vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
        float lip=smoothstep(.67,1.,uv.y)+.45*smoothstep(.7,.96,abs(uv.x));
        float white=clamp(.20+.32*fold+.13*skin+.19*lip+.16*breakage,0.,.88);
        gl_FragColor=vec4(liquidLight(n,wp,white,.12),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

function shatteredDrops(events, uniforms, rng) {
  const base = new T.IcosahedronGeometry(1, 0);
  const geometry = sprayInstances(base, events, 36, rng);
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      name: 'Refracting ballistic spray',
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 wp;varying vec3 surfNormal;varying vec4 bead;
      uniform float viewport;
      ${splashPhysics}
      void main(){
        float u=(variation.x*2.-1.);
        Burst b=launch(u,(.12+.18*eventSeed.y)*variation.y);
        float split=.055+.36*variation.z;
        if(b.wet<.012 || b.age<split || b.age>2.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 origin,v;
        flight(b.start,b.velocity,.31,split,origin,v);
        vec3 kick=vec3((variation.y-.5)*2.6,(variation.w-.3)*1.85,(variation.z-.5)*2.5)*b.work;
        float since=b.age-split;
        vec3 p,vel;flight(origin,v+kick,.37+1.56*variation.z,since,p,vel);
        vec3 dir=normalize(vel+vec3(0.,.001,0.));
        vec3 across=normalize(cross(dir,vec3(.65,.01,.76)));
        vec3 side=cross(dir,across);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float texel=max(.0001,-mv.z*2./(viewport*projectionMatrix[1][1]));
        // Preserve sub-pixel coverage analytically; distant droplets therefore attenuate.
        float realRadius=.006+.032*pow(variation.w,2.3)+.015*pow(variation.w,10.);
        float radius=max(.58*texel,realRadius);
        float stretch=clamp(1.+length(vel)*.085+.73*(1.-variation.z),1.,3.25);
        vec3 d=vec3(position.x,position.y*stretch,position.z);
        wp=(modelMatrix*vec4(p+(across*d.x+dir*d.y+side*d.z)*radius,1.)).xyz;
        surfNormal=normalize(across*position.x+dir*position.y/stretch+side*position.z);
        float alive=smoothstep(0.,.072,since)*smoothstep(1.035,1.24,p.y)*(1.-smoothstep(1.33,2.0,b.age));
        bead=vec4(b.wet*alive*min(1.,realRadius*realRadius/(radius*radius)),variation.y,variation.z,variation.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
      fragmentShader: `
      varying vec3 wp;varying vec3 surfNormal;varying vec4 bead;
      ${sprayLight}
      void main(){
        if(bead.x<.021)discard;
        vec3 N=normalize(surfNormal),V=normalize(cameraPosition-wp);
        float edge=1.-max(0.,dot(N,V));
        float sunEdge=pow(max(0.,dot(N,normalize(V+sunDir))),18.);
        vec3 c=liquidLight(N,wp,.12+.15*bead.z,.105);
        c+=vec3(.80,.83,.75)*(.20*edge+.29*sunEdge);
        gl_FragColor=vec4(c,bead.x*(.46+.35*edge+.15*sunEdge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  // A distant spray cloud is carried by the extinction volume. Drop subpixel bead
  // samples evenly across bursts, retaining every physical source and its timing.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const eye = camera.matrixWorld.elements;
    const distance = Math.hypot(
      eye[12] - uniforms.centre.value,
      eye[13] - (mesh.parent.position.y + 3),
      eye[14] - (mesh.parent.position.z + 50),
    );
    const pixelsPerMetre =
      (uniforms.viewport.value * camera.projectionMatrix.elements[5]) / (2 * Math.max(1, distance));
    const beads = pixelsPerMetre < 4 ? 6 : pixelsPerMetre < 9 ? 12 : pixelsPerMetre < 15 ? 24 : 36;
    geometry.instanceCount = events.length * beads;
  };
  return mesh;
}

// View-aligned depth slices accumulate extinction through a moving 3D density field.
// Their actual scene depths let piers, baffles and emerging films occlude the mist.
function sprayVolume(uniforms) {
  const slices = 21,
    base = new T.PlaneGeometry(2, 2),
    geometry = new T.InstancedBufferGeometry();
  geometry.index = base.index;
  geometry.setAttribute('position', base.attributes.position);
  geometry.setAttribute(
    'slice',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: slices }, (_, i) => (i + 0.5) / slices),
      1,
    ),
  );
  geometry.instanceCount = slices;
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      name: 'Wind-sheared impact mist',
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
      uniform float centre;attribute float slice;varying vec3 samplePosition,worldSample;varying float stepSize;
      void main(){
        vec3 mid=vec3(centre+.35,3.1,52.7),size=vec3(8.4,2.4,11.7);
        mat3 R=mat3(modelViewMatrix);
        vec3 ax=R[0],ay=R[1],az=R[2];
        vec3 bounds=abs(ax)*size.x+abs(ay)*size.y+abs(az)*size.z;
        // Far-to-near within a single instanced call. Changes continuously when orbiting.
        vec3 offset=vec3(position.xy,(slice*2.-1.))*bounds;
        samplePosition=mid+vec3(dot(offset,ax),dot(offset,ay),dot(offset,az));
        worldSample=(modelMatrix*vec4(samplePosition,1.)).xyz;
        vec4 mv=modelViewMatrix*vec4(mid,1.);mv.xyz+=offset;
        stepSize=2.*bounds.z/${slices.toFixed(1)};
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader: `
      uniform float time,bay,impactAge,centre,jetDepth,fallSpeed;
      varying vec3 samplePosition,worldSample;varying float stepSize;
      ${waterFieldGLSL}
      ${turbulence}
      uniform sampler2D sprayDensity;
      uniform float densityReady;
      uniform vec3 dimension;
      // Each animation frame holds 24 cross sections, six across and four down.
      float layer(float frame,float slice,vec2 uv){
        vec2 f=vec2(mod(frame,8.),floor(frame/8.))*vec2(240.,160.);
        vec2 tile=vec2(mod(slice,6.),floor(slice/6.))*40.;
        float value=texture2D(sprayDensity,(f+tile+clamp(uv*40.,.5,39.5))/vec2(1920.,1280.)).r;
        return value*value;
      }
      float field(float frame,vec3 uv){
        float z=clamp(uv.z*24.-.5,0.,23.);
        return mix(layer(frame,floor(z),uv.xy),layer(frame,min(floor(z)+1.,23.),uv.xy),fract(z));
      }
      float atTime(float k,vec3 uv){
        return mix(field(floor(k),uv),field(min(63.,floor(k)+1.),uv),fract(k));
      }
      void main(){
        vec3 p=samplePosition;
        vec3 offset=vec3(p.x-centre,p.z-48.,p.y-1.);
        if(offset.z<.025) discard;
        float q=dischargeAt(bay,impactAge+max(0.,offset.y)*.075).x;
        if(q<.2)discard;
        float energy=clamp(sqrt(q/450.),0.,1.33);
        vec3 sim=offset/dimension;
        vec3 uv=(sim+vec3(4.95,3.4,1.23))/vec3(9.9,10.7,5.9);
        if(mod(bay,2.)>.5)uv.x=1.-uv.x;
        vec3 boundary=min(uv,1.-uv);
        float density=0.;
        if(densityReady>.5 && min(min(boundary.x,boundary.y),boundary.z)>0.){
          float k=mod(time*18.+bay*19.71,56.);
          density=atTime(k+8.,uv);
          if(k>48.)density=mix(density,atTime(k-48.,uv),smoothstep(48.,56.,k));
          density*=smoothstep(0.,.09,min(boundary.x,boundary.y));
        }
        // Fine downwind spray outlives the heavy droplets close to the toe.
        vec3 wake=(offset-vec3(.50,3.6,1.20)*energy)/vec3(3.3+1.6*energy,4.+2.2*energy,.65+.48*energy);
        float veil=exp(-dot(wake,wake))*smoothstep(0.,.65,offset.z);
        if(density+veil<.006)discard;
        float knots=jNoise(vec2(p.x*.79+offset.z*.64-time*.7,p.z*.63-offset.z*.31-time*1.34)+bay*13.);
        float wisps=jNoise(vec2(p.x*2.4-offset.z*1.7-time*.83,p.z*1.84+offset.z*2.1-time*2.24)+2.7*knots);
        float grain=smoothstep(.17,.81,.62*knots+.38*wisps);
        float extinction=(density*(.095+.59*grain)+veil*knots*mix(.10,.016,densityReady))*energy;
        extinction*=smoothstep(.02,.68,offset.z);
        float alpha=1.-exp(-extinction*stepSize);
        if(alpha<.002)discard;
        vec3 V=normalize(cameraPosition-worldSample),sun=normalize(vec3(-.58,.76,.31));
        float forward=pow(max(dot(-V,sun),0.),4.);
        float exposure=clamp(.53+.17*offset.z-.28*density+.15*forward,0.,1.);
        vec3 color=mix(vec3(.24,.34,.33),vec3(.77,.84,.81),exposure);
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

export function buildImpactSpray(events, uniforms, rng) {
  const mist = sprayVolume(uniforms);
  mist.add(impactFilms(events, uniforms, rng), shatteredDrops(events, uniforms, rng));
  return mist;
}

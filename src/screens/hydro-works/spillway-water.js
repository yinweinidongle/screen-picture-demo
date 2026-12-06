import * as T from 'three';
import { chute, CHUTE_SEGMENTS } from './structures.js';
import { FULL_LIFT, BAY_WIDTH, SILL_Y } from './site.js';
import { basinSurfaceGLSL } from './basin-waves.js';
import { waterFieldGLSL } from './water-fields.js';

const bedHeight = Float32Array.from(
  { length: CHUTE_SEGMENTS + 1 },
  (_, i) => chute(i / CHUTE_SEGMENTS)[0],
);
const bedStart = chute(0)[1],
  bedLength = chute(1)[1] - bedStart;

// Each surface has a top and a pair of tapered side faces. The airborne nappe
// also has an underside, so its thickness remains legible from the basin.
function ribbonGeometry(airborne) {
  const positions = [],
    coords = [],
    underside = [],
    flowParts = [],
    fragmentAxes = [],
    ribbonFaces = [],
    indices = [];
  const rows = airborne ? 47 : CHUTE_SEGMENTS * 4,
    cols = 47;
  const body = [0, 0, 0, 0],
    center = [0, 0, 0];
  function vertex(u, v, depth, part = body, axis = center, broad = 1) {
    const [y, z] = airborne ? [0, 0] : chute(v);
    positions.push((u - 0.5) * (BAY_WIDTH - 0.04), y, z);
    coords.push(u, v);
    underside.push(depth);
    if (airborne) {
      ribbonFaces.push(broad);
      flowParts.push(...part);
      fragmentAxes.push(...axis);
    }
  }
  function grid(columns, makeRow) {
    const base = underside.length;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= columns; c++) makeRow(c / columns, r / rows);
    }
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        const a = base + r * (columns + 1) + c,
          b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
  }
  if (airborne) grid(cols, (u, v) => vertex(u, v, 1));
  for (const side of [0, 1]) grid(1, (depth, v) => vertex(side, v, depth, body, center, 0));
  grid(cols, (u, v) => vertex(u, v, 0));
  if (airborne) {
    // Closed tubes carry sheared edge water out of the continuous body. Give
    // each strand its own ballistic direction and a progressively tearing rim.
    function rings(steps, sectors, write) {
      const base = underside.length;
      for (let j = 0; j <= steps; j++)
        for (let c = 0; c <= sectors; c++) {
          const a = (c * Math.PI * 2) / sectors;
          write(j / steps, Math.cos(a), Math.sin(a));
        }
      for (let j = 0; j < steps; j++)
        for (let c = 0; c < sectors; c++) {
          const a = base + j * (sectors + 1) + c,
            b = a + sectors + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    let seed = 72817;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 16; i++) {
      const sign = i % 2 ? -1 : 1,
        lane = sign * (0.36 + rand() * 0.14);
      const part = [1, rand(), rand(), rand()];
      rings(17, 5, (f, r, h) => vertex(lane + 0.5, f, 0, part, [r, h, 0]));
    }
    // These are small fragments of nappe, ejected at the lip and pulled back
    // into the jet by gravity. Basin spray owns the subsequent impact.
    for (let i = 0; i < 119; i++) {
      const side = i % 2 ? -1 : 1;
      const lane = i % 4 ? side * (0.3 + rand() * 0.2) : rand() - 0.5;
      const part = [2, rand(), rand(), rand()];
      rings(4, 6, (f, r, h) => {
        const span = Math.sin(f * Math.PI);
        vertex(lane + 0.5, f, 0, part, [span * r, span * h, Math.cos(f * Math.PI)]);
      });
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  geometry.setAttribute('rimDepth', new T.Float32BufferAttribute(underside, 1));
  if (airborne) {
    geometry.setAttribute('broadFace', new T.Float32BufferAttribute(ribbonFaces, 1));
    geometry.setAttribute('flowPart', new T.Float32BufferAttribute(flowParts, 4));
    geometry.setAttribute('fragmentAxis', new T.Float32BufferAttribute(fragmentAxes, 3));
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  if (airborne) {
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 65), 25);
  } else {
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += FULL_LIFT + 3;
  }
  return geometry;
}

const noiseGLSL = `
float hashWater(vec2 p) {
  vec3 h=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);return fract((h.x+h.y)*h.z);
}
float grain(vec2 p) {
  vec2 cell=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hashWater(cell),hashWater(cell+vec2(1,0)),f.x),
             mix(hashWater(cell+vec2(0,1)),hashWater(cell+1.),f.x),f.y);
}
float fractal(vec2 q) {
  return .56*grain(q)+.28*grain(q*2.05+12.78)+.16*grain(q*4.21-36.71);
}
`;

const varyings = `
varying vec3 scenePosition;
varying vec2 surfaceUv;
varying float strength, thickness, underside, distanceAlong,airborneAge,arrive;
varying float sprayKind,coverage,filament;
varying vec3 clumpNormal, ribbonNormal;
`;
const vertexShader = `
#include <common>
#include <shadowmap_pars_vertex>
${waterFieldGLSL}
${noiseGLSL}
${varyings}
uniform float time,bay,transit,crest,duration,vertical,reach;
attribute float rimDepth;
#ifdef AIRBORNE
attribute float broadFace;
attribute vec4 flowPart;
attribute vec3 fragmentAxis;
#endif
#ifndef AIRBORNE
uniform float bedHeight[${CHUTE_SEGMENTS + 1}];
float concreteAt(float z){
  // The real mesh joins surveyed stations with straight faces. Constrain
  // the water to those faces, including between samples on a convex bucket.
  float station=clamp((z-(${bedStart.toFixed(1)}))/${bedLength.toFixed(1)},0.,1.)*${CHUTE_SEGMENTS.toFixed(1)};
  int j=min(${CHUTE_SEGMENTS - 1},int(floor(station)));
  return mix(bedHeight[j],bedHeight[j+1],station-float(j));
}
#endif
vec3 sampleRibbon(vec2 coord) {
  surfaceUv=coord; underside=rimDepth;
  float f=coord.y, u=coord.x;
  sprayKind=0.;coverage=1.;clumpNormal=vec3(0.,1.,0.);
#ifdef AIRBORNE
  sprayKind=flowPart.x;
  if(sprayKind>1.5) {
    // The same inlet history is sampled at the birth time of each fragment.
    f=fract(time/max(.21,duration*(.93+.26*flowPart.z))+flowPart.y+bay*.237);
    coverage=smoothstep(.02,.16,f)*(1.-smoothstep(.78,1.,f));
  }
#endif
#ifdef AIRBORNE
  float fall=1.;
  // Carry the continuous surface below the tailwater instead of cropping its
  // crests at the impact plane. Its intersection gives each tongue a new edge.
  float strike=f*(1.+.37*smoothstep(.46,1.,f)*step(sprayKind,1.5));
  float flight=strike*duration;
#else
  float fall=f, flight=0.;
#endif
  // Integrated travel time increases along the bed, but its derivative falls
  // as gravity accelerates a parcel. Both sides of the lip share age=transit.
  float travel=transit*log(1.+4.*fall)/log(5.)+flight;
  vec3 sampleFlow=dischargeAt(bay,travel);
  float lift=clamp(sampleFlow.y,0.,1.);
  float speed=max(.2,sampleFlow.z);
  float q=max(0.,sampleFlow.x);
  float lane=u-.5;
  float age=time-travel,seed=bay*31.71;
  float bulkSpeed=max(.45,length(vec2(reach/max(.10,duration),vertical)));
  float endDepth=max(.035,q/(bulkSpeed*${BAY_WIDTH}));
  float drop=${SILL_Y}-position.y;
#ifdef AIRBORNE
  drop=46.;
#endif
  float waterVelocity=sqrt(speed*speed+19.62*max(0.,drop));
  waterVelocity=mix(waterVelocity,bulkSpeed,smoothstep(.66,1.,fall));
  float flowDepth=max(.025,q/(${BAY_WIDTH}*max(.2,waterVelocity)));
  float fan=grain(vec2(u*3.9+seed,age*.97));
  float plait=fractal(vec2(u*7.3-seed,age*1.16+u*1.27));
  float shoulder=pow(abs(lane)*2.,2.5);
  float wetWidth=mix(.39,.99,smoothstep(.8,36.,q));
  wetWidth-=.085*(1.-fan)*smoothstep(.08,.65,fall)*(1.-.71*smoothstep(30.,250.,q));
  float dx=lane*(${BAY_WIDTH}-.06)*wetWidth;
  float warp=fractal(vec2(lane*5.1+seed,age*.63+fall*1.3));
  float channel=grain(vec2(lane*16.4+seed+1.9*(warp-.5),age*1.21));
  float ridge=pow(smoothstep(.32,.82,channel),1.6);
  float mass=grain(vec2(lane*7.6+seed,age*2.12+2.3*warp));
  float rise=smoothstep(.11,.73,fall),flowPower=smoothstep(7.,315.,q);
  // Gravity stretches waves into ribs. As the boundary layer entrains air,
  // the fast crest thickens into lobes while its trough still wets concrete.
  float turnover=fractal(vec2(lane*11.2+seed+1.10*fan,age*6.4+fall*2.14));
  float boilCrest=smoothstep(.33,.75,turnover);
  float rolling=rise*(.18+.99*flowPower)*(.58*(fan-.5)+.42*(plait-.5)) +
       rise*min(1.55,.10+1.07*endDepth)*ridge*(.38+.64*mass)+
       smoothstep(.40,.93,fall)*min(1.45,.07+.83*endDepth)*(boilCrest-.29);
  rolling=.49*max(-.46*endDepth,rolling);
  filament=mix(ridge,.56*ridge+.44*boilCrest,smoothstep(.46,1.,fall));
  float elevation;
#ifdef AIRBORNE
  float t=flight;
  dx*=1.+f*(.09+.11*lift);
  dx+=f*(.19+.40*lift)*(fan-.5)*2.;
  // The irregular lower edge breaks first while the crest fans out at impact.
  float tongue=rolling*(1.+.16*f) +f*(.12+.26*endDepth)*(mass-.48);
  float forward=reach*strike*(1.+smoothstep(.12,.74,f)*(.10*(fan-.5)+.09*(plait-.5)));
  // Individual packets strike at different stations, even across one gate.
  float yaw=(mass-.50)*(.35+.58*flowPower)*smoothstep(.16,.86,f);
  dx+=yaw;
  // As the jet spreads its thin lateral edges curl into the receiving water.
  // Taper both skins to the same edge instead of exposing a vertical liquid face.
  float edgeTurn=smoothstep(.69,.996,abs(lane)*2.)*smoothstep(0.,.28,f);
  float section=endDepth*(.57+.43*plait+.32*f*ridge);
  float crestFall=edgeTurn*(.80+.24*(1.-fan))*section;
  elevation=crest+vertical*t-4.905*t*t+tongue-crestFall-rimDepth*section*(1.-.95*edgeTurn);
  elevation-=f*f*shoulder*(.19+.47*(1.-fan));
  float speedZ=reach/max(.08,duration),velY=vertical-9.81*t;
  vec3 P=vec3(dx,elevation,48.+forward+(ridge-.35)*f*(.08+.89*endDepth));
  if(sprayKind>.5) {
    float pinch=smoothstep(.20,.68,grain(vec2(time*3.5-f*6.,13.*flowPart.z)));
    float radius=max(.048,endDepth*(.04+.08*flowPart.z))*(1.-.56*f)*
                 mix(1.,pinch,smoothstep(.10,.77,f));
    float side=sign(lane);
    if(sprayKind<1.5) {
      float shear=smoothstep(0.,.89,f);
      float peel=sin(f*3.14159)*(.36+.9*flowPart.w);
      P.x+=side*(shear*(.15+1.22*flowPart.z)+.10*flowPart.w)+fragmentAxis.x*radius;
      P.y+=peel*(.11+.30*flowPower)+fragmentAxis.y*radius;
      P.z+=shear*(.37+.52*flowPart.z);
      coverage=(.48+.43*mass)*(1.-smoothstep(.63,.97,f))*mix(1.,pinch,smoothstep(.25,.74,f));
    } else {
      float volume=mix(.018,.080,pow(flowPart.w,2.1))*(.53+.78*flowPower);
      float vz=speedZ*(.79+.39*flowPart.z);
      float vy=vertical+(.35+2.5*flowPart.w)*(.43+.67*flowPower);
      vec3 along=normalize(vec3(side*(.42+flowPart.z),vy-9.81*t,vz));
      vec3 across=normalize(cross(along,vec3(0.,1.,0.)));
      vec3 radial=normalize(cross(across,along));
      P=vec3(dx+side*f*(.35+1.85*flowPart.w),
             crest+.28*endDepth+vy*t-4.905*t*t,
             48.+vz*t);
      P+=volume*(fragmentAxis.x*across+fragmentAxis.y*radial+
                 fragmentAxis.z*along*(1.35+2.42*flowPart.z));
      clumpNormal=normalize(fragmentAxis.x*across+fragmentAxis.y*radial+
                            fragmentAxis.z*along/(1.35+2.42*flowPart.z));
      coverage*=smoothstep(8.,60.,q)*smoothstep(.13,.36,t);
    }
  }
  // The sidewalls confine the sheet up to the end of the bucket. Water over
  // their tops and droplets in free flight can continue to spread laterally.
  float freeEdge=smoothstep(64.6,67.,P.z);
  if(sprayKind>1.5)freeEdge=max(freeEdge,smoothstep(3.3,4.8,P.y));
  float shoulderX=max(0.,abs(P.x)-5.65);
  float confined=sign(P.x)*(min(abs(P.x),5.65)+.98*(1.-exp(-shoulderX/.98)));
  P.x=mix(P.x,confined,(1.-freeEdge)*smoothstep(0.,.16,f));
#else
  float inletFit=exp(-fall*9.);
  float effectiveDepth=mix(flowDepth,lift*${FULL_LIFT},inletFit);
  // Match the pool-side sill and the airborne lip exactly while retaining the
  // bed's curved cross section and a small wetted edge at either pier.
  float lipBlend=smoothstep(.86,1.,fall);
  float launchSlope=vertical*duration/max(.05,reach);
  float tangent=crest-(1.-fall)*53.*launchSlope;
  float wettedZ=position.z-(2.1+1.25*lift)*inletFit;
  float floorY=concreteAt(wettedZ);
  float top=mix(floorY+.035+effectiveDepth*(1.-.17*shoulder),tangent,lipBlend)+rolling;
  top=max(top,floorY+.035+.48*effectiveDepth);
  elevation=mix(top,max(floorY+.012,top-mix(effectiveDepth,endDepth,lipBlend)*(.74+.32*plait)),rimDepth);
  vec3 P=vec3(dx,elevation,wettedZ);
#endif
  strength=max(0.,q);thickness=flowDepth;arrive=age;
  airborneAge=flight; distanceAlong=fall;
  return P;
}
void main() {
  ribbonNormal=vec3(0.);
  #ifdef AIRBORNE
  if(broadFace>.5 && flowPart.x<.5){
    // Differentiate the displaced, continuous nappe on both parameter axes.
    // Vertex normals interpolate over the triangles, even on the underside.
    vec3 du=sampleRibbon(uv+vec2(.006,0.))-sampleRibbon(uv-vec2(.006,0.));
    vec3 dv=sampleRibbon(uv+vec2(0.,.004))-sampleRibbon(uv-vec2(0.,.004));
    ribbonNormal=normalize(cross(dv,du));
  }
  #endif
  vec3 P=sampleRibbon(uv);
  vec4 worldPosition=modelMatrix*vec4(P,1.);scenePosition=worldPosition.xyz;
  vec4 mvPosition=viewMatrix*worldPosition;
  vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*mvPosition;
}`;

const fragmentShader = `
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
${waterFieldGLSL}
${noiseGLSL}
${varyings}
uniform float bay,opticsReady;
#ifdef AIRBORNE
uniform sampler2D foamTransport;
uniform float tailBase,surveyGhost;
${basinSurfaceGLSL}
#endif
uniform sampler2D opaqueScene,opaqueDepth;
uniform samplerCube environmentMap;
uniform mat4 opaqueMatrix;
uniform vec2 opaqueTexel;
vec3 projectScene(vec3 p){
  vec4 h=opaqueMatrix*vec4(p,1.);
  return .5+.5*h.xyz/max(h.w,.0001);
}
void main(){
  if(strength<.10 || coverage<.025)discard;
  float intersection=1.;
  #ifdef AIRBORNE
    float clearance=scenePosition.y-tailBase-basinHeight(foamTransport,scenePosition.xz);
    intersection=smoothstep(-.045,.20,clearance);
    if(intersection<.015)discard;
  #endif
  float u=surfaceUv.x,f=distanceAlong,edge=abs(2.*u-1.);
  float force=smoothstep(9.,340.,strength),flying=smoothstep(.03,.50,airborneAge);
  float x=(u-.5)*${BAY_WIDTH},seed=17.47*bay;
  // Parcel age gives accelerating flow coordinates. Eddies stretch along the
  // bed, then turn across the flow as the jet lifts off the toe.
  vec2 parcel=vec2(x+seed,-arrive*14.5+seed*.67);
  float toe=smoothstep(.62,1.,f),wall=smoothstep(.66,.98,edge);
  vec2 q=parcel*vec2(.52,.31);
  q.y+=toe*.95*grain(vec2(q.x*.78,arrive*.86+seed));
  float crossing=grain(q*.64+vec2(4.,11.));
  vec2 fold=vec2(grain(q*.83),grain(q*.67+4.8))-.5;
  vec2 spun=q+fold*(1.52+1.1*toe);
  float flutes=fractal(spun+crossing*.65);
  float ribs=fractal(mat2(.86,-.51,.51,.86)*spun*2.8+3.3*fold);
  float chop=grain(spun*1.41+fold*1.7);
  float firstAir=mix(.43,.19,force)-.18*wall+.18*(crossing-.5);
  float develop=smoothstep(firstAir,firstAir+.39,f);
  float strain=.30*filament+.39*flutes+.21*ribs+.10*chop;
  float whiteCrests=smoothstep(.35,.72,strain);
  vec2 micro=spun*9.8+ribs*1.9;
  float antialias=1.-smoothstep(.48,1.7,max(fwidth(micro.x),fwidth(micro.y)));
  float bubbles=mix(.5,fractal(micro),antialias);
  vec2 bubbleScale=spun*25.+3.8*fold;
  float pin=mix(.5,grain(bubbleScale),1.-smoothstep(.5,1.8,length(fwidth(bubbleScale))));
  float air=clamp(.035*wall+(.16*wall+develop*(.34+.48*force)+.13*flying)*
                (.09+.85*whiteCrests+.48*(bubbles-.5)+.20*(pin-.5))+.11*develop*force,0.,.92);
  #ifdef AIRBORNE
    float breaking=smoothstep(.20,.92,surfaceUv.y)*(.38+.58*force);
    air=mix(air,clamp(.52+.46*whiteCrests+.18*(bubbles-.5),0.,1.),breaking);
  #endif
  // Folded foam filaments travel with a parcel along the chute and round the toe.
  vec2 eddy=vec2(scenePosition.x*.72+seed,-arrive*8.1+scenePosition.x*.18);
  eddy+=vec2(fractal(eddy*.48),grain(eddy*.51+31.))*(1.18+1.06*toe);
  float strand=1.-abs(2.*fractal(eddy*1.85)-1.);
  float cells=fractal(eddy*5.2+strand);
  float froth=smoothstep(.54,.91,strand)*(.44+.56*cells);
  float trough=smoothstep(.17,.64,.60*flutes+.40*filament);
  air=clamp(air*(.63+.37*trough)+(froth-.32)*(.22+.31*toe)*develop,0.,.96);
  air=mix(air,max(air,.33+.38*chop),smoothstep(.6,1.9,sprayKind));

  vec3 dPdx=dFdx(scenePosition),dPdy=dFdy(scenePosition);
  vec3 N=normalize(mix(normalize(cross(dPdx,dPdy)),normalize(clumpNormal),step(1.5,sprayKind))), V=normalize(cameraPosition-scenePosition);
  if(length(ribbonNormal)>.6)N=normalize(ribbonNormal);
  if(dot(N,V)<0.)N=-N;
  float polish=smoothstep(.0,.88,distanceAlong);
  float surface=.51*flutes+.23*ribs+.12*chop+.10*froth+.04*cells;
  vec3 tu=cross(dPdy,N),tv=cross(N,dPdx);
  float determinant=dot(dPdx,tu);
  N=normalize(N-sign(determinant)*(tu*dFdx(surface)+tv*dFdy(surface))*
              (.039+.069*polish)*(1.-.72*step(.5,sprayKind))/max(.004,abs(determinant)));
  vec3 reflectRay=reflect(-V,N);
  float cosNV=max(0.,dot(N,V));
  float fres=.021+.979*pow(1.-cosNV,5.);
  vec3 refractRay=refract(-V,N,1./1.333);
  float rayLength=min(8.,max(.055,thickness)/max(.19,-dot(refractRay,N)));
  // Beer-Lambert transmission preserves stamped concrete and the actual
  // shadows under the gate, with stronger warm absorption in a thick jet.
  vec3 sceneLight=vec3(.116,.17,.153);
  vec3 reflected=mix(vec3(.075,.122,.109),vec3(.58,.72,.79),smoothstep(-.12,.55,reflectRay.y));
  if(opticsReady>.5){
    vec3 here=projectScene(scenePosition);
    vec3 hit=projectScene(scenePosition+refractRay*rayLength);
    vec2 guard=opaqueTexel*1.5, coord=clamp(hit.xy,guard,1.-guard);
    float sampledDepth=texture2D(opaqueDepth,coord).r;
    // Refraction cannot pull a nearer pier onto a surface behind it.
    float valid=step(here.z-.00025,sampledDepth);
    vec2 lookup=mix(clamp(here.xy,guard,1.-guard),coord,valid);
    sceneLight=texture2D(opaqueScene,lookup).rgb;
    reflected=textureCube(environmentMap,reflectRay).rgb;
  }
  vec3 extinction=exp(-vec3(.35,.16,.125)*rayLength);
  #ifdef AIRBORNE
    // The background prepass excludes the receiving water. A ray continuing
    // under an aerated arc sees water and entrained air rather than dry rock.
    float submerge=smoothstep(.11,.78,surfaceUv.y)*step(sprayKind,1.5);
    sceneLight=mix(sceneLight,vec3(.073,.159,.145),submerge*(.60+.22*force));
  #endif
  vec3 transmitted=sceneLight*extinction+vec3(.044,.119,.110)*(1.-extinction);
  float shadow=getShadowMask();
  vec3 L=normalize(vec3(-.58,.76,.31));
  float spec=pow(max(0.,dot(reflect(-L,N),V)),38.);
  vec3 optical=mix(transmitted,reflected,clamp(fres+.055*filament,0.,.96));
  optical+=vec3(1.25,1.11,.87)*spec*.075*shadow;
  float voids=clamp((.12+.29*force)*develop*(.4+.6*chop),0.,.49);
  optical=mix(optical,vec3(.135,.255,.23)*mix(.72,1.,shadow),voids);
  float lighting=.48+.39*max(0.,dot(N,L))+.12*max(0.,N.y);
  vec3 entrained=mix(vec3(.235,.39,.375),vec3(.92,.96,.93),
                   .34+.34*whiteCrests+.23*bubbles+.09*filament);
  entrained*=lighting*(.82+.31*cells)*mix(.47,1.,shadow);
  vec3 c=mix(optical,entrained,air);
  c*=1.-.23*underside;
  float alpha=mix(.55+.35*(1.-exp(-rayLength)),.99,max(air,opticsReady));
  alpha*=coverage*intersection*smoothstep(.1,2.1,strength);
  #ifdef AIRBORNE
    alpha*=1.-.85*surveyGhost;
  #endif
  gl_FragColor=vec4(c,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function createRibbon(x, idx, airborne) {
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    opaqueScene: { value: null },
    opaqueDepth: { value: null },
    opaqueMatrix: { value: new T.Matrix4() },
    opaqueTexel: { value: new T.Vector2(1 / 1024, 1 / 576) },
    opticsReady: { value: 0 },
    environmentMap: { value: null },
    ...(airborne && {
      foamTransport: { value: null },
      levelZero: { value: 0 },
      tailBase: { value: 1 },
      surveyGhost: { value: 0 },
    }),
    bedHeight: { value: bedHeight },
    time: { value: 0 },
    opening: { value: 0 },
    inlet: { value: 6 },
    bay: { value: idx },
    crest: { value: chute(1)[0] + 0.45 },
    duration: { value: 0.6 },
    vertical: { value: 2 },
    reach: { value: 8 },
    transit: { value: 3.6 },
    flowHistory: { value: null },
    historyOffset: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    name: airborne ? 'Aerated flip-bucket jet' : 'Accelerating spillway sheet',
    lights: true,
    uniforms,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: airborne,
    defines: airborne ? { AIRBORNE: 1 } : {},
    vertexShader,
    fragmentShader,
  });
  const mesh = new T.Mesh(ribbonGeometry(airborne), material);
  mesh.position.x = x;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

export const createSpillwaySheet = (x, idx) => createRibbon(x, idx, false);
export const createBucketJet = (x, idx) => createRibbon(x, idx, true);

import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { reservoirSurfaceGLSL, buoyMooring } from './reservoir-waves.js';
import { basinSurfaceGLSL } from './basin-waves.js';
import { elevation } from './landscape.js';
import { BAY_WIDTH } from './site.js';
import { crestZ, GATES } from './structures.js';
import { waterFieldGLSL } from './water-fields.js';

// The ground and the reflective surface share metre coordinates. Sample the bed once, so the
// lee of each headland and the shallow shelf stay in place even when the operator moves the camera.
function waterGeometry(upstream) {
  const positions = [],
    shore = [],
    triangles = [],
    columns = upstream ? 144 : 148,
    rows = upstream ? 159 : 157;
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    for (let col = 0; col <= columns; col++) {
      const u = (2 * col) / columns - 1;
      const fraction = col / columns;
      const x = upstream
        ? 600 * u * (0.22 + 0.78 * u * u)
        : fraction < 0.12
          ? -38 - 562 * ((0.12 - fraction) / 0.12) ** 1.8
          : fraction > 0.88
            ? 29 + 571 * ((fraction - 0.88) / 0.12) ** 1.8
            : -38 + (67 * (fraction - 0.12)) / 0.76;
      const atDam = crestZ(T.MathUtils.clamp(x, -150, 150)) - (upstream ? 5.1 : -2.5);
      const z = upstream
        ? T.MathUtils.lerp(atDam, -1195, t * (0.24 + 0.76 * t))
        : t < 0.12
          ? T.MathUtils.lerp(atDam, 44, t / 0.12)
          : t > 0.88
            ? 125 + 395 * ((t - 0.88) / 0.12) ** 1.6
            : 44 + (81 * (t - 0.12)) / 0.76;
      positions.push(x, -z, 0);
      const bed = elevation(x, z);
      const upwindBank = upstream
        ? Math.max(elevation(x - 43, z - 21), elevation(x - 73, z - 34))
        : bed;
      shore.push(bed, upwindBank);
      if (row === rows || col === columns) continue;
      const i = row * (columns + 1) + col;
      triangles.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(triangles);
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('bank', new T.Float32BufferAttribute(shore, 2));
  return geo;
}

const surface = `
  uniform mat4 textureMatrix;
  attribute vec2 bank;
  #ifdef FOREBAY
  uniform float time;
  ${reservoirSurfaceGLSL}
  #else
  uniform sampler2D foamTransport;
  uniform float flatSurvey;
  ${basinSurfaceGLSL}
  #endif
  varying vec4 projected;
  varying vec3 world;
  varying vec2 ground;
  void main(){
    vec3 local=position;
    #ifdef FOREBAY
    float depth=modelMatrix[3].y-bank.x;
    local.z+=longWaves(vec2(local.x,-local.y),time).y*smoothstep(0.,3.,depth);
    #else
    local.z+=(1.-flatSurvey)*basinHeight(foamTransport,vec2(local.x,-local.y));
    #endif
    world=(modelMatrix*vec4(local,1.)).xyz;
    ground=bank;
    projected=textureMatrix*vec4(local,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
  }
`;

const common = `
  uniform sampler2D tDiffuse;
  uniform float time;
  varying vec4 projected;
  varying vec3 world;
  varying vec2 ground;
  float hash21(vec2 p){
    vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
  }
  float noise2(vec2 p){
    vec2 cell=floor(p), f=fract(p);f*=f*(3.-2.*f);
    return mix(mix(hash21(cell),hash21(cell+vec2(1,0)),f.x),
               mix(hash21(cell+vec2(0,1)),hash21(cell+1.),f.x),f.y);
  }
  vec2 wave(vec2 p,vec2 dir,float k,float speed,float slope,float footprint,float bend){
    float aa=1.-smoothstep(.85,3.15,footprint*k);
    return dir*(slope*aa*cos(dot(p,dir)*k-time*speed+bend));
  }
  vec3 reflectWater(vec3 N, vec3 body,float roughness,float scatter, float slopeVariance){
    vec3 V=normalize(cameraPosition-world);
    float ndv=clamp(dot(N,V),0.,1.);
    float fres=.021+.979*pow(1.-ndv,5.);
    vec2 uv=projected.xy/projected.w;
    vec2 border=min(uv,1.-uv);
    float edge=smoothstep(0.,.05,min(border.x,border.y));
    vec2 distort=(viewMatrix*vec4(N-vec3(0,1,0),0.)).xy;
    vec2 reflectedUV=clamp(uv+distort*mix(.050,.128,1.-ndv)*edge,.001,.999);
    vec2 smear=vec2(.28,.96)*mix(.0004,.0033,roughness*5.)*(.65+1.1*slopeVariance)*edge;
    vec3 mirror=texture2D(tDiffuse,reflectedUV).rgb*.56
               +(texture2D(tDiffuse,clamp(reflectedUV+smear,.001,.999)).rgb
                +texture2D(tDiffuse,clamp(reflectedUV-smear,.001,.999)).rgb)*.22;
    vec3 water=mix(body,mirror,clamp(.10+fres*.87+scatter,0.,.96));
    vec3 H=normalize(V+normalize(vec3(-.58,.76,.31)));
    float nh=max(0.,dot(N,H));
    float width=roughness+slopeVariance;
    float a2=width*width;
    float d=1.+nh*nh*(a2-1.);
    float glint=a2/(d*d+.00001)*(.0014+.0016*fres);
    return water+vec3(1.,.86,.65)*min(glint,1.45);
  }
  vec4 aerialPerspective(vec3 water){
    float fog=1.-exp(-pow(length(cameraPosition-world)*.00135,1.42));
    return vec4(mix(water,vec3(.33,.46,.52),fog*.60),1.);
  }
`;

const reservoir = `
  ${reservoirSurfaceGLSL}
  uniform sampler2D opaqueScene,opaqueDepth;
  uniform mat4 opaqueMatrix,opaqueInverse;
  uniform float opticsReady;
  vec3 bedPoint(vec2 uv,float depth){
    vec4 v=opaqueInverse*vec4(uv*2.-1.,depth*2.-1.,1.);
    return v.xyz/v.w;
  }
  void main(){
    vec2 p=world.xz;
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    vec2 windDir=vec2(.85,.527);
    vec2 along=vec2(dot(p,windDir),dot(p,vec2(-windDir.y,windDir.x)));
    float gust=noise2(along*vec2(.013,.038)-vec2(time*.035,.0));
    float fetch=(.28+.72*smoothstep(.18,.83,gust))*(1.-.70*smoothstep(-3.,30.,ground.y-world.y));
    // A spread of directions and wavelengths gives wind waves finite crests.
    // Independently drifting groups break their phase coherence across coves.
    vec2 drift=p-vec2(.72,.41)*time;
    vec2 bend=vec2(noise2(drift*.116),noise2(drift*.087+39.7))-.5;
    vec2 bentSurface=p+bend*2.7;
    vec2 ripple=vec2(0.);
    for(int i=0;i<16;i++){
      float j=float(i),k=.79*exp(j*.195);
      float angle=.46+1.18*sin(j*2.39996+.19);
      vec2 dir=vec2(cos(angle),sin(angle)),across=vec2(-dir.y,dir.x);
      float group=noise2(vec2(dot(across,drift)*(.14+.036*j),dot(dir,drift)*.063)+j*3.21);
      float phase=4.9*group+j*19.173;
      ripple+=wave(bentSurface,dir,k,sqrt(9.81*k),(.040+.043*group)*(.28+.90*group),footprint,phase);
    }
    vec3 swell=longWaves(p,time);
    float depth=max(.0,world.y-ground.x);
    vec2 slope=swell.xz*smoothstep(0.,3.,depth)+ripple*(.46+.84*fetch);
    vec2 offset=p-vec2(${buoyMooring.x.toFixed(1)},${buoyMooring.z.toFixed(1)});
    float radius=length(offset);
    if(radius<6.5){
      float bob=longWaves(p-offset,time-radius*.62).y;
      slope+=offset/max(radius,.2)*bob*.7*cos(radius*8.2-time*3.1)*smoothstep(.8,1.1,radius)*exp(-.55*radius);
    }
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y)),V=normalize(cameraPosition-world);
    float nv=clamp(dot(N,V),.025,1.),fres=.0204+.9796*pow(1.-nv,5.);
    // Real rock colours under the shore transmit through the water column.
    vec3 bed=vec3(.18,.183,.12);
    float path=depth/max(.70,nv);
    if(opticsReady>.5){
      vec4 h=opaqueMatrix*vec4(world,1.);
      vec2 here=h.xy/h.w*.5+.5;
      vec3 rd=refract(-V,N,1./1.333);
      vec4 bent=opaqueMatrix*vec4(world+rd*min(path,6.5),1.);
      vec2 uv=clamp(bent.xy/bent.w*.5+.5,.001,.999);
      vec3 hit=bedPoint(uv,texture2D(opaqueDepth,uv).r);
      if(hit.y>world.y+.10){
        uv=clamp(here,.001,.999);
        hit=bedPoint(uv,texture2D(opaqueDepth,uv).r);
      }
      path=max(.0, world.y-hit.y)/max(.65,-rd.y);
      bed=texture2D(opaqueScene,uv).rgb;
    }
    vec3 absorb=exp(-vec3(.39,.145,.116)*path);
    vec3 inWater=mix(vec3(.010,.055,.065),vec3(.023,.113,.119),gust*.65);
    vec3 body=bed*absorb+inWater*(1.-absorb);
    vec2 uv=projected.xy/projected.w;
    vec2 guard=min(uv,1.-uv);
    float edge=smoothstep(.0,.055,min(guard.x,guard.y));
    vec2 normalScreen=(viewMatrix*vec4(N-vec3(0.,1.,0.),0.)).xy;
    vec2 reflection=clamp(uv+normalScreen*edge*(.058+.085*(1.-nv)),.003,.997);
    vec2 blur=vec2(.32,.95)*(.0006+.0033*fetch)*edge;
    vec3 reflected=.50*texture2D(tDiffuse,reflection).rgb+
                   .25*(texture2D(tDiffuse,reflection+blur).rgb+texture2D(tDiffuse,reflection-blur).rgb);
    float grazing=pow(1.-max(nv,.05),3.);
    reflected=mix(reflected,vec3(.39,.55,.62),.10*fetch+.10*grazing);
    vec3 color=mix(body,reflected,clamp(fres+.036+.032*fetch,0.,.91));
    vec3 H=normalize(V+normalize(vec3(-.58,.76,.31)));
    float a=.035+.060*fetch+.026*smoothstep(.5,2.,footprint);
    float den=1.+pow(max(0.,dot(N,H)),2.)*(a*a-1.);
    color+=vec3(1.,.89,.72)*min(.80,.00085*a*a/(den*den+.000001));
    gl_FragColor=aerialPerspective(color);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const tailwater = `
  ${basinSurfaceGLSL}
  ${waterFieldGLSL}
  uniform vec3 gates, impactZ, impactAge, jetWidth;
  uniform sampler2D basinField, foamTransport;
  // Nearest of the seven sluice blocks. Bend the flow around its shoulder, form a
  // small reversed pocket in its lee, and alternate the shear vortices downstream.
  vec2 baffleCurrent(vec2 p,out float frontFoam,out float swirl){
    float block=clamp(floor((p.x+24.)/7.+.5),0.,6.);
    float x=p.x-(-24.+7.*block), z=p.y-68.3;
    float nose=exp(-abs(z+3.05)*1.35);
    float side=(abs(x)-1.12)*1.45;
    float shoulder=exp(-side*side);
    float behind=smoothstep(-.55,1.6,z)*exp(-max(z,0.)*.072);
    float street=sin(z*.61-time*1.1+block*.87);
    float dx=x-1.15*street;
    float envelope=exp(-dx*dx*.38)*behind;
    swirl=envelope*abs(street);
    frontFoam=nose*exp(-x*x*.57)+shoulder*exp(-abs(z+1.45)*.45)*.7;
    return vec2(sign(x)*nose*shoulder*2.05+street*envelope*1.5,
                -2.60*behind*exp(-x*x*.72)+.72*shoulder*nose);
  }
  // A moving foam raft has a broken rim, denser islands and holes through to the water.
  // Warp both scales in material space so details survive camera movement.
  vec2 bubbleRaft(vec2 uv,float frame,float footprint){
    vec2 q=uv+vec2(noise2(uv*.63+frame),noise2(uv*.69+frame+13.))*1.20;
    float clump=noise2(q*1.33+frame*7.38);
    float folded=1.-abs(2.*noise2(q*2.37+frame*8.28+clump*1.7)-1.);
    float pores=noise2(q*8.3+frame*4.2+folded);
    float fine=mix(.5,pores,1.-smoothstep(.045,.22,footprint));
    return vec2(.52*clump+.27*folded+.21*fine,fine);
  }
  void main(){
    vec2 p=world.xz;
    float foot=max(length(dFdx(p)),length(dFdy(p)));
    float bend=noise2(vec2(p.x*.054,p.y*.062-time*.055))*5.;
    vec2 slope=wave(p,vec2(.91,.41),1.09,3.2,.030,foot,bend);
    slope+=wave(p,vec2(.54,.84),3.63,5.6,.043,foot,bend*1.42);
    slope+=wave(p,vec2(.15,.99),8.1,7.9,.035,foot,bend*1.72);
    float bubbles=0., foam=0., aeration=0., bubbleGrain=.5;
    if(p.y>44. && p.y<275. && abs(p.x+4.5)<107.){
      float nose,recurl;
      vec2 deflection=baffleCurrent(p,nose,recurl);
      if(basinEdge(p)>0.){
        vec2 dx=vec2(.35,0.),dz=dx.yx;
        slope+=vec2(basinHeight(foamTransport,p+dx)-basinHeight(foamTransport,p-dx),
                    basinHeight(foamTransport,p+dz)-basinHeight(foamTransport,p-dz))/.7;
      }
      float plume=0., suspended=0., source=0., ageWeight=0.;
      for(int i=0;i<3;i++){
        float dx=p.x-(${GATES[0].toFixed(1)}+float(i)*${(GATES[1] - GATES[0]).toFixed(1)});
        float distance=p.y-impactZ[i], downstream=max(0.,distance);
        // Integrate dZ / u as the outflow decelerates: 6 to ~2.2 m/s over the first 70 m.
        float age=downstream/(2.2+3.8/(1.+downstream*.028));
        vec3 then=dischargeAt(float(i),impactAge[i]+age);
        float strength=clamp(sqrt(max(0.,then.x)/385.),0.,1.32);
        float historicWidth=${(BAY_WIDTH - 0.06).toFixed(2)}*mix(.39,.99,smoothstep(.8,36.,then.x))*(1.09+.11*then.y);
        float halfJet=.5*mix(jetWidth[i],historicWidth,
                        smoothstep(.015,.28,abs(then.y-gates[i])));
        float spread=max(2.,halfJet)+downstream*.125;
        float bendX=sin(p.y*.073+float(i)*4.+time*.27)*min(2.7,downstream*.048);
        float across=abs((dx-bendX)/spread);
        float jet=exp(-across*across*1.64);
        float start=smoothstep(-2.4,.8,distance);
        float entrain=jet*start*strength;
        float fade=exp(-downstream/(22.+28.*min(strength,1.)));
        plume+=entrain*fade;
        suspended+=entrain*exp(-downstream/(34.+22.*min(strength,1.)));
        source+=entrain*exp(-downstream*.075);
        ageWeight+=entrain*fade*age;
      }
      // The downstream field carries momentum and foam around solid blocks.
      // Blend at its perimeter into the cheaper plume model for the distant river.
      vec2 wetEdge=min(p-vec2(-38.,44.),vec2(29.,125.)-p);
      float resolved=smoothstep(0.,5.,min(wetEdge.x,wetEdge.y));
      vec4 field=texture2D(basinField,clamp((p-vec2(-38.,44.))/vec2(67.,81.),0.,1.));
      vec2 velocity=(field.rg*255.-128.)*(12./127.);
      float meanAge=ageWeight/max(plume,.001);
      float kept=clamp(field.a*1.68+field.b*.44,0.,1.45);
      plume=mix(plume,kept,resolved*.88);
      suspended=mix(suspended,clamp(field.b*1.42+field.a*.39,0.,1.35),resolved*.88);
      if(suspended+plume>.002){
        float age=meanAge;
        vec2 flow=vec2(.34*sin(p.y*.13+bend),2.15+2.6*exp(-age*.11));
        flow+=deflection*min(1.,plume*1.9);
        flow=mix(flow,velocity+deflection*.17,resolved*.93);
        vec2 whirl=vec2(noise2(vec2(p.x*.14,p.y*.083-time*.19)),noise2(p*.10+time*.087));
        vec2 atlas=p+2.8*(whirl-.5)+deflection*.68;
        vec2 grid=(p-vec2(-38.,44.))/vec2(67.,81.);
        vec2 transport=texture2D(foamTransport,clamp(grid,0.,1.)).rg;
        float slice=floor(time*.60), age0=fract(time*.60);
        vec2 uvA=atlas-flow*(age0/.60),uvB=atlas-flow*((age0-1.)/.60);
        float blend=age0*age0*(3.-2.*age0);
        float fine=mix(noise2(uvA*1.4+slice*23.1),noise2(uvB*1.4+(slice+1.)*23.1),blend);
        float small=mix(noise2(uvA*5.72+slice*11.7),noise2(uvB*5.72+(slice+1.)*11.7),blend);
        float foamStructure=clamp(.50+.92*(fine-.5)+.65*(small-.5),0.,1.);
        float distant=.18+.66*noise2(vec2(p.x*.23,p.y*.095-time*.38)+1.7*whirl);
        float floc=mix(distant,clamp(transport.x*1.1+transport.y*.13+(fine-.5)*.115,0.,1.),resolved);
        // Surface current stretches bubble rafts. Their seams expose moving dark water.
        vec2 dir=normalize(flow+vec2(.004,.003)),crossDir=vec2(dir.y,-dir.x);
        // Sample in a fixed chart. Rotating absolute world coordinates by the local
        // flow direction stretches textures into streaks at the edges of eddies.
        vec2 coordA=uvA*vec2(.84,.61),coordB=uvB*vec2(.84,.61);
        float rafts=mix(noise2(coordA+whirl*2.8+slice*8.1),
                        noise2(coordB+whirl*2.8+(slice+1.)*8.1),blend);
        vec2 matA=bubbleRaft(uvA*vec2(1.,.86),slice,foot);
        vec2 matB=bubbleRaft(uvB*vec2(1.,.86),slice+1.,foot);
        vec2 islands=mix(matA,matB,blend);
        bubbleGrain=islands.y;
        float seams=smoothstep(.36,.71,.33*rafts+.55*islands.x+.12*fine);
        floc*=.55+.68*seams;
        aeration=smoothstep(.15,.85,floc);
        float local=clamp(plume*(1.+nose*.81+recurl*.33),0.,1.35);
        float threshold=mix(.72,.38,clamp(local,.0,1.));
        float lace=smoothstep(threshold-.28,threshold+.33,floc)*(.38+.68*foamStructure);
        foam=clamp((.04+lace*(.18+.91*seams))*pow(min(local,1.),.74)
                   +.27*nose*min(plume,1.)+.075*recurl*lace*min(1.,plume*2.),0.,1.);
        bubbles=clamp(suspended*(.71+.22*whirl.y)+source*.10,0.,1.);
        float strain=resolved*min(1.,plume);
        vec2 fast=p-flow*age0/.60;
        float capillary=sin(dot(fast,vec2(1.3,2.8))+6.*fine+slice*7.);
        float nextCapillary=sin(dot(uvB,vec2(1.3,2.8))+6.*fine+(slice+1.)*7.);
        slope+=crossDir*(.055+.14*strain)*mix(capillary,nextCapillary,blend)
              +dir*(.21*strain*(islands.x-.55))
              +vec2(whirl.x-.5,whirl.y-.5)*.19*bubbles;
      }
    }
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    float depth=max(world.y-ground.x,0.);
    vec3 body=mix(vec3(.096,.129,.098),vec3(.012,.060,.057),1.-exp(-depth*.35));
    vec3 water=reflectWater(N,body,.066,.005,.13*bubbles);
    water=mix(water,mix(vec3(.095,.25,.21),vec3(.19,.36,.31),aeration),bubbles*.52);
    vec3 whitewater=mix(vec3(.36,.48,.45),vec3(.89,.925,.87),.38+.62*aeration);
    whitewater*=(.65+.35*max(0.,dot(N,normalize(vec3(-.58,.76,.31)))))*(.74+.49*bubbleGrain);
    water=mix(water,whitewater,1.-exp(-2.45*foam));
    gl_FragColor=aerialPerspective(water);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createPool(upstream) {
  const pool = new Reflector(waterGeometry(upstream), {
    shader: {
      name: upstream ? 'Wind-sheltered reservoir' : 'Aerated tailwater',
      uniforms: {
        ...Reflector.ReflectorShader.uniforms,
        time: { value: 0 },
        gates: { value: new T.Vector3() },
        impactZ: { value: new T.Vector3(55, 55, 55) },
        jetWidth: { value: new T.Vector3(12, 12, 12) },
        impactAge: { value: new T.Vector3() },
        basinField: { value: null },
        foamTransport: { value: null },
        levelZero: { value: 0 },
        flatSurvey: { value: 0 },
        flowHistory: { value: null },
        historyOffset: { value: 0 },
      },
      vertexShader: surface,
      fragmentShader: common + (upstream ? reservoir : tailwater),
    },
    textureWidth: upstream ? 896 : 768,
    textureHeight: upstream ? 504 : 432,
    clipBias: 0.002,
    multisample: 0,
  });
  if (upstream) pool.material.defines = { FOREBAY: 1 };
  pool.material.side = T.DoubleSide;
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = upstream ? 53 : 1;
  pool.userData.select = upstream ? 'reservoir' : 'stilling';
  return pool;
}

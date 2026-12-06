import * as T from 'three';

// Each frame is a signed distance volume of the original FLIP mesh. The three
// hardware-filtered dimensions are cross-stream, downstream and vertical.
const NX = 56,
  NY = 60,
  NZ = 32,
  FRAME_BYTES = NX * NY * NZ,
  COUNT = 64;
export async function loadPlungeVolume(url, signal) {
  if (!url || typeof DecompressionStream === 'undefined') return null;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Fluid volume HTTP ' + response.status);
  const raw = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer();
  if (raw.byteLength !== FRAME_BYTES * COUNT) throw new Error('Invalid FLIP volume dimensions');
  // Crossfade overlapping head and tail frames once. The last frame and first
  // frame are then temporal neighbours, without decoding or allocating per tick.
  const packed = new Uint8Array(raw);
  return Array.from({ length: COUNT - 8 }, (_, i) => {
    const k = i + 8;
    const field = packed.subarray(k * FRAME_BYTES, (k + 1) * FRAME_BYTES);
    if (i > 48) {
      const overlap = packed.subarray((i - 48) * FRAME_BYTES, (i - 47) * FRAME_BYTES);
      const t = (i - 48) / 8,
        fade = t * t * (3 - 2 * t);
      for (let j = 0; j < FRAME_BYTES; j++) field[j] += (overlap[j] - field[j]) * fade;
    }
    const tex = new T.Data3DTexture(field, NX, NY, NZ);
    tex.format = T.RedFormat;
    tex.type = T.UnsignedByteType;
    tex.minFilter = tex.magFilter = T.LinearFilter;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    return tex;
  });
}
export function createPlungeVolume(shared) {
  const uniforms = {
    ...shared,
    lo0: { value: null },
    lo1: { value: null },
    hi0: { value: null },
    hi1: { value: null },
    fraction: { value: 0 },
    blendFlood: { value: 0 },
    tailBase: { value: 1 },
    impactZ: { value: 55 },
  };
  const space = `
    uniform vec3 dimension;uniform float centre,tailBase,impactZ;
    const vec3 range0=vec3(-4.95,-3.4,0.), extent=vec3(9.9,10.7,5.9);
    vec3 worldAt(vec3 s){return vec3(centre+s.x*dimension.x,tailBase+(s.z-1.23)*dimension.z,impactZ+s.y*dimension.y);}
    vec3 simAt(vec3 p){return vec3((p.x-centre)/dimension.x,(p.z-impactZ)/dimension.y,(p.y-tailBase)/dimension.z+1.23);}
  `;
  const mat = new T.ShaderMaterial({
    name: 'FLIP liquid interface',
    uniforms,
    side: T.BackSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: true,
    vertexShader: `
      ${space} varying vec3 boxPoint;
      void main(){
        boxPoint=range0+(position+.5)*extent;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldAt(boxPoint),1.);
      }`,
    fragmentShader: `
      precision highp sampler3D;
      ${space}
      varying vec3 boxPoint;
      uniform mat4 projectionMatrix;uniform sampler3D lo0,lo1,hi0,hi1;
      uniform samplerCube environmentMap;uniform sampler2D opaqueScene,foamTransport;uniform mat4 opaqueMatrix;uniform float opticsReady;
      uniform float fraction,blendFlood,time,bay,power,fallSpeed,levelZero;
      uniform sampler2D plungeNormal,plungeFlood;
      vec4 skin(sampler2D atlas,float frame,vec2 uv){
        vec2 tile=vec2(mod(frame,8.),floor(frame/8.));
        return texture2D(atlas,(tile+(.5+clamp(uv,0.,1.)*95.)/96.)/8.);
      }
      float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float ripple(vec3 p){
        vec3 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),t.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),t.x),t.y),
          mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),t.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),t.x),t.y),t.z);
      }
      vec2 pairAt(vec3 uv){
        if(blendFlood>.998)return vec2(texture(hi0,uv).r,texture(hi1,uv).r);
        vec2 low=vec2(texture(lo0,uv).r,texture(lo1,uv).r);
        if(blendFlood<.002)return low;
        vec2 high=vec2(texture(hi0,uv).r,texture(hi1,uv).r);
        return mix(low,high,blendFlood);
      }
      float envelope(vec2 p) {
        return smoothstep(.0,.88,4.95-abs(p.x))*smoothstep(-3.4,-1.65,p.y)*(1.-smoothstep(4.45,7.3,p.y));
      }
      vec3 localUV(vec3 s){
        float e=max(.035,envelope(s.xy));s.z=1.23+(s.z-1.23)/e;
        vec3 uv=(s-range0)/extent;if(mod(bay,2.)>.5)uv.x=1.-uv.x;
        return clamp(uv,0.,1.);
      }
      float distanceAt(vec3 s){
        float e=max(.035,envelope(s.xy));
        vec2 ab=pairAt(localUV(s));float d=(mix(ab.x,ab.y,fraction)*255.-128.)/127.;
        // The volume is tapered to the receiving water elevation at its four edges.
        return max(d*mix(.61,1.,e),s.z-(1.23+4.65*e));
      }
      void main(){
        vec3 origin=simAt(cameraPosition),dir=normalize(boxPoint-origin),inv=1./(dir+vec3(1.e-8));
        vec3 boundsA=(vec3(-4.94,-3.39,1.247)-origin)*inv,boundsB=(vec3(4.94,7.28,5.88)-origin)*inv;
        vec3 nearB=min(boundsA,boundsB),farB=max(boundsA,boundsB);
        float a=max(0.,max(nearB.x,max(nearB.y,nearB.z))),b=min(farB.x,min(farB.y,farB.z));
        if(a>b)discard;
        vec3 s=origin+dir*a;bool hit=false;float d=1.;
        for(int i=0;i<56;i++){
          d=distanceAt(s);
          if(d<.035){hit=true;break;}
          a+=clamp(d*.77,.037,.79);if(a>b)break;s=origin+dir*a;
        }
        float border=envelope(s.xy);
        vec3 wp=worldAt(s);
        vec4 receiving=texture2D(foamTransport,clamp((wp.xz-vec2(-38.,44.))/vec2(67.,81.),0.,1.));
        float relief=wp.y-tailBase-(receiving.b-levelZero)*4.;
        float coverage=smoothstep(.045,.49,border)*smoothstep(.035,.54,relief);
        if(!hit || coverage<.015)discard;
        // Four tetrahedral taps produce a real 3D normal, including overhangs.
        vec2 e=vec2(.105,-.105);
        vec3 grad=e.xyy*distanceAt(s+e.xyy)+e.yyx*distanceAt(s+e.yyx)+e.yxy*distanceAt(s+e.yxy)+e.xxx*distanceAt(s+e.xxx);
        vec3 N=normalize(vec3(grad.x/dimension.x,grad.z/dimension.z,grad.y/dimension.y)+vec3(0,.00001,0));
        vec3 view=normalize(cameraPosition-wp),sun=normalize(vec3(-.58,.76,.31));
        vec2 uv=localUV(s).xy;
        float clock=mod(time*18.+bay*19.71,56.)+8.;
        vec4 skin0=skin(plungeNormal,floor(clock),uv);
        if(blendFlood>.002)skin0=mix(skin0,skin(plungeFlood,floor(clock),uv),blendFlood);
        vec2 ng=(skin0.gb*2.-1.);
        ng.x*=mod(bay,2.)>.5?-1.:1.;
        vec3 detail=normalize(vec3(ng.x,.38,ng.y));
        N=normalize(N+detail*.30*smoothstep(-.2,.5,N.y));
        vec3 packet=vec3(s.x*1.6,s.y*1.4-time*2.6,s.z*2.3+bay*6.);
        float breakup=ripple(packet+.85*detail),grain=ripple(packet*3.15+detail*1.9);
        vec3 cell=s*vec3(14.,10.,12.)+vec3(0.,-time*6.3,time*2.5)+grain*2.;
        float freckles=mix(.5,ripple(cell),1.-smoothstep(.46,1.9,length(fwidth(cell))));
        float opticalSlope=(breakup*.055+grain*.022);
        vec3 ex=dFdx(wp),ey=dFdy(wp),cu=cross(ey,N),cv=cross(N,ex);
        float det=dot(ex,cu);
        N=normalize(N-sign(det)*(cu*dFdx(opticalSlope)+cv*dFdy(opticalSlope))/max(abs(det),.001));
        vec4 clip=projectionMatrix*viewMatrix*vec4(wp,1.);
        gl_FragDepth=clip.z/clip.w*.5+.5;
        vec3 back=textureCube(environmentMap,reflect(-view,N)).rgb;
        float fres=.0204+.9796*pow(1.-max(.01,dot(N,view)),5.);
        vec3 lit=vec3(.043,.105,.098);
        if(opticsReady>.5){
          vec4 at=opaqueMatrix*vec4(wp+refract(-view,N,.75)*.65,1.);
          vec3 bed=texture2D(opaqueScene,clamp(at.xy/at.w*.5+.5,.001,.999)).rgb;
          lit=mix(lit,bed*vec3(.28,.49,.49),.42);
        }
        vec2 samples=pairAt(localUV(s));
        float motion=smoothstep(.55,4.4,abs(samples.y-samples.x)*255./127.*18.);
        vec2 residue=receiving.rg;
        float broken=clamp(.10+.24*motion+.09*(1.-max(0.,N.y))+.19*residue.x+.14*residue.y+.39*skin0.a+.36*(breakup-.5)+.24*(grain-.5)+.22*(freckles-.5),0.,1.);
        float entrap=smoothstep(.11,.76,broken)*(.79+.20*sqrt(power));
        vec3 ls=normalize(vec3(sun.x/dimension.x,sun.z/dimension.y,sun.y/dimension.z));
        float occ=.53*clamp(distanceAt(s+ls*.42)/.38,0.,1.)+.47*clamp(distanceAt(s+vec3(0,0,.85))/.77,0.,1.);
        float nl=max(0.,dot(N,sun)),sky=.5+.5*N.y;
        vec3 crest=mix(vec3(.14,.245,.23),vec3(.86,.925,.895),.11+.45*sky+.42*nl)*(.66+.34*occ);
        vec3 color=mix(mix(lit,back,.08+fres*.88),crest,entrap);
        color+=vec3(1.,.91,.74)*pow(max(0.,dot(N,normalize(sun+view))),58.)*.16*(1.-entrap);
        gl_FragColor=vec4(color,coverage);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), mat);
  mesh.frustumCulled = false;
  // Render after the opaque basin, writing depth for splash, fog and transparent jets.
  mesh.renderOrder = 0;
  mesh.visible = false;
  return mesh;
}

export function setVolumeFrame(mesh, low, high, time, i, q, tail, z) {
  const u = mesh.material.uniforms;
  const count = low.length,
    frame = (((time * 18 + i * 19.71) % count) + count) % count,
    k = Math.floor(frame),
    next = (k + 1) % count;
  u.lo0.value = low[k];
  u.lo1.value = low[next];
  u.hi0.value = (high || low)[k];
  u.hi1.value = (high || low)[next];
  u.fraction.value = frame - k;
  u.blendFlood.value = high ? T.MathUtils.smoothstep(q, 290, 620) : 0;
  u.tailBase.value = tail;
  u.impactZ.value = z;
}

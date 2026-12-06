import * as T from 'three';
import { basinSurfaceGLSL } from './basin-waves.js';

// High-resolution surface tracer over the resolved 1 m velocity grid. The two
// render targets carry foam, entrained air, free-surface height and vertical speed.
export function createFoamTransport(renderer, velocityField) {
  const floating = renderer.extensions.has('EXT_color_buffer_float');
  const levelZero = floating ? 0 : 128 / 255;
  const targets = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(268, 324, {
        type: floating ? T.HalfFloatType : T.UnsignedByteType,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      }),
  );
  const uniforms = {
    prior: { value: null },
    levelZero: { value: levelZero },
    basin: { value: velocityField },
    clock: { value: 0 },
    seed: { value: 0 },
    sources: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      varying vec2 uv0; uniform sampler2D prior,basin;uniform float clock,seed;uniform vec4 sources[3];
      ${basinSurfaceGLSL}
      // Enforce a reflecting wall by mirroring the adjacent wet cell at each face.
      float solid(vec2 p){
        float pier=abs(p.x-(-27.+15.*clamp(floor((p.x+27.)/15.+.5),0.,3.)));
        float block=abs(p.x-(-24.+7.*clamp(floor((p.x+24.)/7.+.5),0.,6.)));
        return float((pier<.83 && p.y<66.5) || (block<1.1 && p.y>=65.2 && p.y<68.3) ||
                     (abs(p.x-24.)<.85 && p.y<72.));
      }
      float neighbour(vec2 p,vec2 dp,float centre){
        return mix((texture2D(prior,basinUV(p+dp)).b-levelZero)*4.,centre,solid(p+dp));
      }
      float h(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float n(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);return mix(mix(h(i),h(i+vec2(1,0)),a.x),mix(h(i+vec2(0,1)),h(i+1.),a.x),a.y);}
      vec2 velocity(vec2 uv){return (texture2D(basin,uv).rg*255.-128.)*(12./127.);}
      void main(){
        vec2 domain=vec2(67.,81.),p=uv0*domain+vec2(-38.,44.);
        if(solid(p)>.5){gl_FragColor=vec4(0.,0.,levelZero,levelZero);return;}
        vec4 medium=texture2D(basin,uv0);
        vec2 v=(medium.rg*255.-128.)*(12./127.);
        vec2 texel=1./domain;
        vec2 e=velocity(uv0+vec2(texel.x,0.)), w=velocity(uv0-vec2(texel.x,0.));
        vec2 f=velocity(uv0+vec2(0.,texel.y)), b=velocity(uv0-vec2(0.,texel.y));
        float shear=min(3.,.5*abs(e.y-w.y-f.x+b.x));
        vec2 mid=uv0-.5*v/(24.*domain);
        vec2 back=uv0-velocity(mid)/(24.*domain);
        vec2 sampleP=clamp(back,0.,1.)*domain+basinOrigin;
        sampleP=mix(sampleP,p,solid(sampleP));
        vec4 old=texture2D(prior,basinUV(sampleP));
        vec2 fold=vec2(n(p*.28+vec2(.21*clock,-.36*clock)),n(p*.29+8.3-.15*clock))-.5;
        float pattern=n(vec2(p.x*.84,p.y*.51-clock*.93)+fold*2.6);
        float coarse=n(p*.82+fold*3.2);
        float fine=n(vec2(p.x*2.05,p.y*1.53)+fold*3.8+vec2(.12*clock,-1.26*clock));
        float lace=smoothstep(.28,.74,.32*pattern+.36*coarse+.32*fine);
        float injection=0.,forcing=0.,seedHeight=0.,seedSpeed=0.;
        for(int i=0;i<3;i++){
          vec4 src=sources[i];vec2 d=p-src.xy;
          float stripe=exp(-pow(abs(d.x)/(src.z*.48+.3),4.))*exp(-d.y*d.y/14.);
          injection+=stripe*src.w;
          // Short packets of momentum strike different parts of the jet at different times.
          float skew=n(vec2(d.x*.29+float(i)*11.,clock*.82))-.5;
          float down=d.y-1.1-2.8*skew;
          float phase=down*1.43-clock*4.8+d.x*.30+2.*n(p*.23+float(i)*8.);
          float beat=.65+.35*sin(clock*2.09+d.x*.73+float(i)*3.);
          forcing+=stripe*src.w*beat*(11.8*sin(phase)+5.2*sin(phase*1.68-d.x*.42));
          float reach=exp(-max(0.,down)*.059)*smoothstep(-3.,1.,down);
          float lateral=d.x/(src.z*.40+.16*max(0.,down)+.3);
          float spread=exp(-lateral*lateral);
          float group=src.w*reach*spread*(.58+.42*n(p*.35));
          seedHeight+=group*(.32*sin(phase)+.12*sin(phase*1.68-d.x*.42));
          seedSpeed-=group*(1.45*cos(phase)+.75*cos(phase*1.68-d.x*.42));
        }
        float wet=smoothstep(.006,.25,medium.a+medium.b);
        if(seed>.5){
          gl_FragColor=vec4(clamp(medium.a*(.10+.87*lace),0.,1.),medium.b,levelZero+.25*seedHeight,levelZero+seedSpeed/16.);
        } else {
          float height=(old.b-levelZero)*4.,speed=(old.a-levelZero)*16.;
          vec2 dx=vec2(.25,0.),dz=dx.yx;
          float lap=(neighbour(sampleP,dx,height)+neighbour(sampleP,-dx,height)+
                     neighbour(sampleP,dz,height)+neighbour(sampleP,-dz,height)-4.*height)*16.;
          // Fixed-step damped wave equation, c*dt/dx = .5. Edge cells absorb outgoing waves.
          speed=(speed+(9.*lap+forcing-.38*height)/24.)*exp(-(.52+3.*(1.-basinEdge(p)))/24.);
          height=clamp(height+speed/24.,-1.85,1.85);
          float trapped=clamp(injection*(.11+.96*lace)+.13*medium.b*shear*lace,0.,2.);
          float density=old.x*exp(-(.14+.27*(1.-lace))/24.)+(1.-old.x)*(1.-exp(-2.65*trapped/24.));
          float air=mix(old.y,medium.b, .063);
          gl_FragColor=vec4(clamp(density*wet,0.,1.),air*wet,levelZero+.25*height,levelZero+clamp(speed,-7.8,7.8)/16.);
        }
      }`,
  });
  const world = new T.Scene(),
    camera = new T.Camera(),
    mesh = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  world.add(mesh);
  let index = 0,
    last = NaN;
  function update(time, impacts, reset) {
    const step = 1 / 24;
    reset ||= !Number.isFinite(last) || time < last || time - last > 1;
    if (!reset && time - last < step) return;
    for (let i = 0; i < 3; i++) {
      const s = impacts[i];
      uniforms.sources.value[i].set(s.x, s.z, s.width, Math.min(1.4, Math.sqrt(s.flow / 460)));
    }
    const prev = renderer.getRenderTarget();
    let count = reset ? 1 : Math.min(6, Math.floor((time - last) / step + 1e-6));
    try {
      for (let i = 0; i < count; i++) {
        last = reset ? time : last + step;
        uniforms.seed.value = reset ? 1 : 0;
        uniforms.clock.value = last;
        uniforms.prior.value = targets[index].texture;
        index = 1 - index;
        renderer.setRenderTarget(targets[index]);
        renderer.render(world, camera);
      }
      // After a long frame, drop unsimulated display time without accumulating a backlog.
      if (time - last > 6 * step) last = time;
    } finally {
      renderer.setRenderTarget(prev);
    }
  }
  return {
    update,
    levelZero,
    get texture() {
      return targets[index].texture;
    },
    dispose() {
      for (const t of targets) t.dispose();
      mesh.geometry.dispose();
      mat.dispose();
    },
  };
}

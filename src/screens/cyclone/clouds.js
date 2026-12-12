/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh } from '../../shared/voyage/fabric.js';
import { mix, seed } from '../../shared/voyage/math.js';
// Tileable 3D value noise, with smoothed gradients baked at scene creation.
function field() {
  const size = 64,
    rand = seed(9458);
  const points = Float32Array.from({ length: 16 ** 3 }, () => rand());
  const data = new Uint8Array(size ** 3);
  const idx = (x, y, z) => points[(x & 15) + (y & 15) * 16 + (z & 15) * 256];
  const curve = (x) => x * x * (3 - 2 * x);
  let ptr = 0;
  for (let z = 0; z < 64; z++)
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const a = x >> 2,
          b = y >> 2,
          c = z >> 2;
        const u = curve((x % 4) / 4),
          v = curve((y % 4) / 4),
          w = curve((z % 4) / 4);
        const layer = (l) =>
          mix(
            mix(idx(a, b, l), idx(a + 1, b, l), u),
            mix(idx(a, b + 1, l), idx(a + 1, b + 1, l), u),
            v,
          );
        data[ptr++] = Math.round(mix(layer(c), layer(c + 1), w) * 255);
      }
  const map = new T.Data3DTexture(data, size, size, size);
  map.format = T.RedFormat;
  map.type = T.UnsignedByteType;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.wrapR = map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
const source = `
precision highp sampler3D;
uniform sampler3D cells;
uniform float t,storm,eye,night,cut,opacity,steps;
uniform vec3 lamp;
varying vec3 world;
float noise(vec3 p){return texture(cells,p*.0625).r;}
float surface(vec3 p){return p.y+dot(p.xz,p.xz)/254.84;}
float density(vec3 p,float quick){
 float y=surface(p);
 if(y<.04||y>2.48)return 0.;
 float r=length(p.xz);
 float core=eye*(.79+y*.193);
 if(r<core*.76||r>15.7)return 0.;
 float angle=atan(-p.z,p.x);
 float a=angle-t*(.016+.027/(r+.73))-1.66*log(.39+r);
 vec2 ring=r*vec2(cos(a),sin(a));
 vec3 q=vec3(ring*.63,y*.94+t*.024);
 float large=noise(q);
 float med=noise(q*2.82+vec3(.73,8.,.065*t));
 float detail=quick>.5?.52:noise(q*7.4+vec3(.7,3.1,.086*t));
 float wisps=quick>.5?.52:noise(q*21.41+vec3(0.,2.77,.081*t));
 float f=.48*large+.28*med+.158*detail+.082*wisps;
 float band=.55+.27*sin(3.*a+r*.35+f*4.27)+.21*sin(6.*a+3.86*f)+.107*sin(9.*a+5.67*f);
 float wall=exp(-abs(r-eye*1.43)*.66);
 float bulk=1.-smoothstep(2.4,12.7,r);
 float curl=quick>.5?.51:noise(vec3(ring*3.8,y*3.25+t*.037));
 float height=(.81+.28*storm)*(.38+.41*bulk+.49*wall+.64*f+.27*band+.22*detail+.16*(curl-.4)+.11*wisps);
 float base=.15+.12*large+.16*(1.-bulk);
 float lower=smoothstep(base,base+.27,y);
 float upper=1.-smoothstep(height*.58,height,y);
 float profile=lower*upper;
 float inner=smoothstep(core*1.03,core*1.49,r+.21*(med+detail-1.));
 float weight=f*.88+band*.32+.10*bulk+.31*wall+.11*storm-.405;
 float ragged=1.-smoothstep(8.3,15.3,r+3.7*(.5-band)+4.*(.54-f));
 float cloud=smoothstep(.15,.56,weight+.737*(profile-1.)+.063*(curl-.5))*inner*ragged;
 float cirrus=exp(-abs(y-1.82+(.49-f)*.8)*9.)*smoothstep(.14,.49,weight)*.29;
 return clamp(cloud+cirrus*ragged*inner*.52,0.,1.);
}
void main(){
 vec3 dir=normalize(world-cameraPosition);
 vec3 a=vec3(-16.,-1.11,-16.);
 vec3 b=vec3(16.,2.64,mix(16.,.12,cut));
 vec3 inv=1./(dir+vec3(.000001));
 vec3 d0=(a-cameraPosition)*inv,d1=(b-cameraPosition)*inv;
 vec3 nearP=min(d0,d1),farP=max(d0,d1);
 float start=max(0.,max(nearP.x,max(nearP.y,nearP.z)));
 float end=min(farP.x,min(farP.y,farP.z));
 if(end<=start)discard;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float ds=(end-start)/steps;
 float x=start+ds*(.24+jitter*.52);
 float transmission=1.;
 vec3 sum=vec3(0.);
 float flash=pow(max(0.,cos(1.83*t)*sin(t*1.127+.41)),19.);
 for(int i=0;i<STEPS;i++){
   vec3 p=cameraPosition+dir*x;
   if(x>end||transmission<.017)break;
   float d=density(p,0.);
   if(d>.008){
     float h=surface(p);
     float shade=density(p+lamp*.36,1.)*1.94+.48*d;
     float wisps=noise(p*vec3(18.,3.,18.)+vec3(.17*t,.12*t,.28*t));
     float edge=exp(-shade*1.2);
     float ambient=.31+.59*smoothstep(.11,2.4,h);
     vec3 base=vec3(.088,.173,.29)*ambient;
     vec3 scattered=vec3(1.,.97,.91)*(.106*ambient+edge*.515)*(.44+.72*d)*(.69+wisps*.62);
     vec3 c=(base+scattered)*mix(1.,.35,night);
     c+=vec3(.044,.126,.31)*night*(edge+.075);
     c+=vec3(1.36,1.93,2.92)*flash*exp(-length(p.xz-vec2(-4.,3.))*.84);
     float absorb=exp(-d*ds*3.04);
     sum+=transmission*(1.-absorb)*c;
     transmission*=absorb;
   }
   x+=ds;
 }
 float coverage=1.-transmission;
 if(coverage<.006)discard;
 gl_FragColor=vec4(sum,coverage)*opacity;
}`;
export function volume(ctx, light) {
  const uniforms = {
    steps: { value: 30 },
    cells: { value: field() },
    lamp: light,
    t: { value: 0 },
    storm: { value: 0.92 },
    eye: { value: 0.68 },
    night: { value: 0 },
    cut: { value: 0 },
    opacity: { value: 1 },
  };
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms,
    defines: { STEPS: 46 },
    vertexShader: `varying vec3 world;void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: source,
  });
  // March on an independent grid. Composite premultiplied radiance at
  // display resolution so coastlines and wind lines keep their native AA.
  const pass = new T.Scene();
  const clouds = mesh(pass, new T.BoxGeometry(32.2, 4.12, 32.2), material, 0, 0.76, 0, false);
  const target = new T.WebGLRenderTarget(4, 4, {
    depthBuffer: false,
    type: ctx.display.extensions.has('EXT_color_buffer_float')
      ? T.HalfFloatType
      : T.UnsignedByteType,
  });
  const quad = mesh(
    ctx.scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { source: { value: target.texture } },
      depthWrite: false,
      depthTest: false,
      transparent: true,
      premultipliedAlpha: true,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'varying vec2 st;uniform sampler2D source;void main(){gl_FragColor=texture2D(source,st);}',
    }),
    0,
    0,
    0,
    false,
  );
  quad.frustumCulled = false;
  quad.renderOrder = 1;
  const renderer = ctx.display,
    clear = new T.Color();
  let w = 1,
    h = 1;
  return {
    clouds,
    uniforms,
    resize(x, y) {
      w = x;
      h = y;
    },
    draw(paused) {
      uniforms.steps.value = ctx.cheap ? 14 : paused ? 46 : ctx.embedded ? 19 : 25;
      const ratio =
        paused && !ctx.cheap
          ? 1
          : Math.min(
              0.63,
              Math.sqrt((ctx.cheap ? 132000 : ctx.embedded ? 240000 : 412000) / (w * h)),
            );
      target.setSize(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(clear);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(pass, ctx.cam);
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear, alpha);
    },
    dispose() {
      target.dispose();
      clouds.geometry.dispose();
      material.dispose();
      uniforms.cells.value.dispose();
    },
  };
}

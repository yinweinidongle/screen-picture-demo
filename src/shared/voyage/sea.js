/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { clamp, seed, tau } from './math.js';

// A periodic slope tile, synthesized from 48 pairs of integer wave numbers.
// The high frequency layers use different speeds and directions. Mips keep
// the reflected edges from sparkling when the camera pulls back.
function capillaries() {
  const size = 256,
    random = seed(82),
    raw = new Uint8Array(size * size * 4);
  const table = Float32Array.from({ length: size }, (_, i) => Math.cos((i * tau) / size));
  const x = new Float32Array(size * size),
    y = x.slice(),
    h = x.slice();
  for (let wave = 0; wave < 48; wave++) {
    const k = 3 + Math.pow(random(), 1.37) * 26;
    const a = random() * 2.2 - 0.4;
    const kx = Math.round(k * Math.cos(a)),
      ky = Math.round(k * Math.sin(a));
    const phase = Math.floor(random() * size),
      amplitude = 1 / Math.pow(k, 0.31);
    for (let j = 0, i = 0; j < size; j++)
      for (let l = 0; l < size; l++, i++) {
        const m = kx * l + ky * j + phase;
        const c = amplitude * table[m & 255];
        x[i] += (c * kx) / k;
        y[i] += (c * ky) / k;
        h[i] += amplitude * table[(m + 64) & 255];
      }
  }
  for (let i = 0; i < x.length; i++) {
    raw[i * 4] = clamp(128 + x[i] * 27, 0, 255);
    raw[i * 4 + 1] = clamp(128 + y[i] * 29, 0, 255);
    raw[i * 4 + 2] = clamp(128 + h[i] * 22, 0, 255);
    raw[i * 4 + 3] = 255;
  }
  const tex = new T.DataTexture(raw, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const vertex = `
 uniform mat4 textureMatrix;
 uniform float time,seaState;
 varying vec4 proj;
 varying vec3 world,slope;
 void swell(vec2 p,vec2 dir,float wavelength,float amp,float phase,inout vec3 n){
    float k=6.2831853/wavelength;
    float a=k*dot(dir,p)-sqrt(9.81*k)*time+phase;
    n.y+=amp*sin(a);n.xz-=dir*(amp*k*cos(a));
 }
 void main(){
   proj=textureMatrix*vec4(position,1.);
   world=(modelMatrix*vec4(position,1.)).xyz;
   slope=vec3(0.);
   swell(world.xz,vec2(.94,.342),36.,.31,.6,slope);
   swell(world.xz,vec2(-.53,.848),19.,.17,.3,slope);
   swell(world.xz,vec2(.36,.933),14.,.09,1.7,slope);
   swell(world.xz,vec2(.82,.57),9.,.06,3.1,slope);
   swell(world.xz,vec2(-.72,.69),6.,.04,1.3,slope);
   slope*=seaState;
   world.y+=slope.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const fragment = `
 uniform sampler2D tDiffuse,ripples;
 uniform vec3 sunVec;
 uniform vec4 wake;
 uniform float dark,time,seaState,port,wide;
 uniform vec4 reflectParams;
 varying vec4 proj;varying vec3 world,slope;
 void main(){
   vec2 p=world.xz;
   vec3 V=normalize(cameraPosition-world);
   float dist=distance(cameraPosition,world);
   vec3 a=texture2D(ripples,p*.03+time*vec2(-.024,.011)).rgb-.5;
   vec3 b=texture2D(ripples,vec2(-p.y,p.x)*.087+time*vec2(.032,.045)).rgb-.5;
   vec3 c=texture2D(ripples,p*.265+time*vec2(.055,-.06)).rgb-.5;
   float crest=clamp(.5+slope.y*.58+a.z*.54+b.z*.23,0.,1.);
   float noise=a.z+.67*b.z+.46*c.z;
   vec2 wakeD=p-wake.xy;
   vec2 along=vec2(dot(wakeD,wake.zw),dot(wakeD,vec2(-wake.w,wake.z)));
   float tail=max(0.,-along.x);
   float waveLine=abs(abs(along.y)-tail*.246-2.3+noise*1.8);
   float wakeFoam=(exp(-waveLine/(.65+tail*.024))+.65*exp(-abs(along.y)/4.))*(1.-smoothstep(-9.,6.,along.x))*exp(-tail*.024);
   float edge=min(abs(p.y),max(abs(p.y-26.)-18.,abs(p.x)-110.));
   float froth=port*.32*exp(-.35*max(edge,0.))*smoothstep(-.26,.49,noise);
   froth+=smoothstep(.08,.8,wakeFoam)*(.52+noise)+smoothstep(.86,1.3,crest+noise*.4)*max(0.,seaState-.45);
   float wind=.24+.76*sqrt(seaState);
   vec2 grad=slope.xz+(a.xy*.34+b.xy*.18+c.xy*.115)*wind;
   grad+=wakeFoam*b.xy*.19;
   vec3 normal=normalize(vec3(grad.x,1.,grad.y));
   float viewN=clamp(dot(normal,V),0.,1.);
   vec3 ref=reflect(-V,normal);
   float fres=.055+.88*pow(1.-viewN,4.);
   vec2 uv=proj.xy/proj.w;
   vec2 diff=grad*reflectParams.xy*clamp(138./dist,.28,1.4);
   diff.y+=.0032*slope.y;
   vec3 reflection=texture2D(tDiffuse,clamp(uv+diff,.001,.999)).rgb;
   float sun=pow(max(0.,dot(normal,normalize(V+sunVec))),830.);
   float broad=pow(max(0.,dot(ref,sunVec)),84.);
   vec3 water=mix(vec3(.003,.036,.060),vec3(.013,.107,.146),crest);
   water+=vec3(.033,.113,.132)*max(0.,.21+noise)*(.42+crest);
   water*=1.-dark*.79;
   water=mix(water,reflection*(reflectParams.z+reflectParams.w*crest),min(.98,.21+fres*1.44));
   water+=vec3(1.,.59,.27)*(sun*5.+broad*.44)*(1.-dark);
   water=mix(water,vec3(.76,.87,.89)*(1.-.72*dark),clamp(froth,.0,.92));
   float above=wide*smoothstep(75.,396.,cameraPosition.y);
   water=mix(water,vec3(.006,.062,.103)*(1.-dark*.8),above*.57);
   water=mix(water,mix(vec3(.60,.54,.48),vec3(.017,.037,.068),dark),.88*smoothstep(320.+1570.*above,1500.+2600.*above,dist));
   gl_FragColor=vec4(water,1.);
 }`;
export function ocean(
  ctx,
  sky,
  { port = false, roughness = 1, extent = 1, reflection = [0.17, 0.23, 0.81, 0.23] } = {},
) {
  const { scene, cheap, embedded } = ctx;
  const ms = cheap ? 80 : embedded ? 164 : 278;
  const g = new T.PlaneGeometry(2, 2, ms, ms);
  const pos = g.attributes.position;
  const stretch = (x) => 240 * x + 1120 * extent * x ** 9;
  for (let i = 0; i < pos.count; i++) pos.setXY(i, stretch(pos.getX(i)), stretch(pos.getY(i)));
  const shader = {
    uniforms: { textureMatrix: { value: null }, tDiffuse: { value: null }, color: { value: null } },
    vertexShader: vertex,
    fragmentShader: fragment,
  };
  const object = new Reflector(g, {
    shader,
    multisample: 0,
    textureWidth: 640,
    textureHeight: 360,
    clipBias: 0.0002,
  });
  const target = object.getRenderTarget();
  if (!ctx.display.extensions.has('EXT_color_buffer_float'))
    target.texture.type = T.UnsignedByteType;
  const tile = capillaries();
  ctx.assets.push(tile);
  const wake = { value: new T.Vector4(-900, 120, 1, 0) };
  const u = object.material.uniforms;
  Object.assign(u, sky.uniforms, {
    ripples: { value: tile },
    reflectParams: { value: new T.Vector4(...reflection) },
    port: { value: port ? 1 : 0 },
    seaState: { value: roughness },
    wide: { value: extent > 1 ? 1 : 0 },
    wake,
  });
  object.rotation.x = -Math.PI / 2;
  object.renderOrder = 2;
  scene.add(object);
  return {
    object,
    wake: wake.value,
    sea: u.seaState,
    resize(w, h) {
      const scale = Math.min(cheap ? 0.31 : 0.54, 1120 / w);
      target.setSize(Math.round(w * scale), Math.round(h * scale));
    },
    dispose() {
      target.dispose();
    },
  };
}

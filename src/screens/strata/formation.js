/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, tiled, mount } from '../../shared/voyage/fabric.js';
import { ground, points, X, Z } from './geology.js';
const rock = `
varying vec3 p;
uniform sampler2D cliff,soil;
uniform float load,heat;
uniform vec2 hot[3];
uniform float face;
float strata(vec3 v){
 return 4.7*sin(v.x*.047+v.z*.025)+2.6*cos(v.x*.081-.043*v.z);
}
vec3 inferno(float t){
 vec3 a=mix(vec3(.026,.055,.19),vec3(.012,.37,.48),smoothstep(.0,.37,t));
 vec3 b=mix(a,vec3(.97,.77,.12),smoothstep(.37,.69,t));
 return mix(b,vec3(1.48,.056,.01),smoothstep(.69,.98,t));
}
void main(){
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 if(face>.5&&p.y<3.4){
   bool shaft=(abs(p.x+42.)<2.65||abs(p.x-35.)<2.65)&&abs(p.z-8.)<2.49&&p.y>-42.;
   float dz=abs(p.z-8.);
   float d=mod(p.y+42.,16.);
   bool opening=abs(p.x)<50.&&dz<3.2&&p.y<0.&&d<3.4+1.64*sqrt(max(0.,1.-pow(dz/3.2,2.)));
   if(shaft||opening)discard;
 }
 vec3 weight=pow(abs(n),vec3(5.));
 weight/=max(.001,weight.x+weight.y+weight.z);
 vec2 plane=vec2(p.x+.24*p.z,p.y+.19*p.z);
 vec3 grain=texture2D(cliff,p.zy*.061).rgb*weight.x+
            texture2D(cliff,p.xz*.042).rgb*weight.y+
            texture2D(cliff,p.xy*.056).rgb*weight.z;
 vec3 dust=texture2D(soil,plane*vec2(.54,.38)).rgb;
 float h=p.y-strata(p)+grain.r*1.64+dust.g*.33;
 float lamina=.84+.113*sin(h*4.61)+.044*sin(h*9.32)+.028*sin(h*13.1);
 vec3 hue=vec3(1.23,.85,.64);
 if(h<.2)hue=vec3(1.6,1.11,.78);
 if(h< -6.)hue=vec3(.84,.69,.63);
 if(h< -12.)hue=vec3(1.65,1.03,.75);
 if(h< -14.5)hue=vec3(.68,.7,.75);
 if(h< -24.)hue=vec3(1.06,.74,.56);
 if(h< -30.)hue=vec3(.69,.68,.68);
 if(h< -38.)hue=vec3(.56,.6,.66);
 if(h< -45.)hue=vec3(.33,.38,.48);
 vec3 color=(grain*.94+dust*.16+.011)*hue*lamina;
 float seam=1.-smoothstep(1.25,1.77,abs(h+27.+2.4*sin(p.x*.1)));
 color=mix(color,color*vec3(1.1,.74,.35)+vec3(.46,.122,.015)*(.66+grain.r*2.1),seam);
 if(face<.5){
   float slope=abs(n.y);
   color=grain*1.28*vec3(1.09,1.,.96);
   vec3 grass=texture2D(soil,p.xz*.059).rgb*vec3(.59,.92,.45);
   color=mix(color,grass,smoothstep(.55,.88,slope)*.94);
   color=mix(color,grain*vec3(1.64,1.52,1.31),1.-smoothstep(7.,11.,abs(p.z-3.)));
 }
 float lighting=.41+.82*max(0.,dot(n,normalize(vec3(-.4,.78,.61))));
 color*=lighting;
 if(heat>0.){
   float w=clamp(.09-.008*p.y,0.,1.);
   for(int j=0;j<3;j++){
     vec3 d=vec3((p.xy-hot[j])/vec2(12.,6.),(p.z-8.)/10.);
     w+=.68*exp(-dot(d,d));
   }
   float f=clamp(w*load/80.,0.,1.);
   vec3 field=inferno(f)*(.72+grain.r*1.66);
   field+=smoothstep(.93,.98,cos(f*78.54))*.13;
   color=mix(color,field,heat*.87);
 }
 gl_FragColor=vec4(color*.93,1.);
}`;
function geometry(m, n) {
  const g = new T.BufferGeometry();
  const data = new Float32Array((m + 1) * (n + 1) * 3);
  const idx = [];
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      const x = i * (m + 1) + j;
      idx.push(x - m - 2, x - m - 1, x, x, x - 1, x - m - 2);
    }
  g.setAttribute('position', new T.BufferAttribute(data, 3));
  g.setIndex(idx);
  return g;
}
export function formation(ctx) {
  const root = mount(ctx.scene);
  const cliff = tiled(ctx.texture('rock'));
  const soil = tiled(ctx.texture('sand'));
  const u = {
    cliff: { value: cliff },
    soil: { value: soil },
    hot: { value: points.map((p) => new T.Vector2(...p)) },
    heat: { value: 0 },
    load: { value: 72 },
  };
  const parts = [];
  function face(w, h, fn, isCap = true) {
    const mat = new T.ShaderMaterial({
      uniforms: { ...u, face: { value: isCap ? 1 : 0 } },
      side: T.DoubleSide,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: rock,
    });
    const g = geometry(w, h);
    const rockFace = mesh(root, g, mat, 0, 0, 0, false);
    rockFace.frustumCulled = false;
    parts.push((cut) => {
      const attr = g.getAttribute('position');
      let k = 0;
      for (let i = 0; i <= h; i++)
        for (let j = 0; j <= w; j++) {
          const [x, z, percent] = fn(j / w, i / h, cut);
          const y = -52 + (ground(x, z) + 52) * percent;
          attr.setXYZ(k++, x, y, z);
        }
      attr.needsUpdate = true;
      g.boundingSphere = null;
    });
  }
  face(176, 92, (x, z, c) => [(2 * x - 1) * X, z * (c + Z) - Z, 1], false);
  for (const sx of [-X, X]) face(92, 1, (i, h, c) => [sx, i * (c + Z) - Z, h]);
  face(176, 1, (j, h, c) => [(2 * j - 1) * X, c, h]);
  face(176, 1, (j, h) => [(2 * j - 1) * X, -Z, h]);
  face(1, 1, (j, i, c) => [(2 * j - 1) * X, i * (c + Z) - Z, 0]);
  let last = -Infinity;
  return {
    root,
    update(cut, load, heat) {
      if (cut !== last) {
        parts.forEach((fn) => fn(cut));
        last = cut;
      }
      u.load.value = load;
      u.heat.value = heat;
    },
  };
}

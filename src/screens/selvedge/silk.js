/* SPDX-License-Identifier: MIT */
import { T, spine, join, mesh, mount, uniforms } from '../../shared/prism/objects.js';
import { over } from './cloth.js';
export const shader = `uniform vec3 base,sheen;uniform float density,jacquard,heat,thread,macroMode;
 varying vec3 p,n;varying vec2 v;varying float e;
 void main(){
   vec3 V=normalize(cameraPosition-p),N=normalize(n);
   if(dot(N,V)<.0)N=-N;
   vec3 K=normalize(vec3(-.7,.72,.56)),R=reflect(-V,N);
   float fres=pow(max(.0,1.-dot(N,V)),2.);
   vec2 grid=v*vec2(1298.,952.);
   float hair=fract(sin(dot(v,vec2(92.5,1121.)))*761.32);
   float twill=.5+.5*sin(grid.y+grid.x*.62);
   float yarn=sin(grid.x)*cos(grid.y);
   float fiber=mix(yarn,twill,jacquard*.47);
   float rim=min(min(v.x,v.y),min(1.-v.x,1.-v.y));
   float edge=(1.-smoothstep(.0,.002,abs(rim-.019)))+(1.-smoothstep(.0,.0037,abs(rim-.029)))+.46*(1.-smoothstep(.0,.0017,abs(rim-.042)));
   float weave=sin((v.x+v.y)*421.)*sin((v.y-v.x)*421.);
   vec3 C=mix(base,sheen,thread*.53);
   C*=.93+.081*fiber+.029*hair+.064*jacquard*weave;
   C=mix(C,vec3(.888,.493,.217),clamp(edge*(1.-macroMode),0.,1.));
   float diffuse=.26+.43*max(.0,dot(K,N))+.16*dot(N,vec3(.1,.4,.7));
   vec3 color=C*diffuse;
   float light=pow(max(.0,dot(normalize(V+K),N)),24.);
   float glow=smoothstep(.05,.74,R.y)*exp(-pow(abs(R.x+.25)*1.74,2.));
   float strip=exp(-pow(abs(R.x-.65)*6.7,2.))*.64*smoothstep(-.27,.41,R.y);
   float back=pow(1.-abs(dot(normalize(vec3(.63,.27,-.6)),N)),3.);
   color+=sheen*(.22*fres+.5*light+.14*back+.47*glow+.63*strip)*(.86+hair*.24);
   color*=.76+.41*v.y;
   if(macroMode>.5){
      float s=pow(abs(cos(v.x*19.+v.y*251.)),3.);
      color*=.86+.21*s;
   }
   if(heat>.5){
     float t=smoothstep(.0,.115,e);
     vec3 thermal=mix(mix(vec3(.032,.146,.326),vec3(.013,.921,.849),2.*min(.5,t)),mix(vec3(1.18,.642,.014),vec3(.88,.038,.017),smoothstep(.64,.95,t)),smoothstep(.39,.61,t));
     color=thermal*(.48+diffuse);
   }
   gl_FragColor=vec4(max(color,vec3(.002)),1.);
 }`;
export function studioMaterial(U, macro = false, thread = 0) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...U, thread: { value: thread }, macroMode: { value: +macro } },
    vertexShader: `varying vec3 p,n;varying vec2 v;varying float e;attribute float strain;
  void main(){e=strain;
   v=vec2(uv.x,1.-uv.y);n=normalize(mat3(modelMatrix)*normal);p=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: shader,
  });
}
export function threads(scene, U) {
  const loom = mount(scene);
  let active = -1;
  const mats = [studioMaterial(U, true, 0), studioMaterial(U, true, 1)];
  const pieces = mats.map((m) => mesh(loom, new T.BufferGeometry(), m));
  return (s) => {
    loom.visible = s.view === 3;
    if (!loom.visible || s.weave === active) return;
    active = s.weave;
    for (let orient = 0; orient < 2; orient++) {
      const parts = [];
      for (let i = 0; i < 14; i++) {
        const line = Array.from({ length: 14 }, (_, j) => {
          const row = orient ? i : j,
            col = orient ? j : i;
          const z = over(col, row, active) !== !!orient ? 0.115 : -0.115;
          return [0.26 * (col - 6.5), 0.26 * (6.5 - row), z];
        });
        const g = spine(line, 13 * 7, 12, 0.108);
        parts.push(g);
      }
      pieces[orient].geometry.dispose();
      const g = join(parts);
      g.setAttribute(
        'strain',
        new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1),
      );
      pieces[orient].geometry = g;
    }
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  deg,
  mesh,
  shade,
  uniforms,
  pass,
  coords,
  gradient,
} from '../../shared/frontier/world.js';
import { n } from './volume.js';
export function create(ctx, image) {
  const { scene } = ctx;
  gradient(scene, 0x020610, 0x1c3141);
  const tex = new T.Data3DTexture(image, n, n, n);
  tex.format = T.RedFormat;
  tex.type = T.UnsignedByteType;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  const u = uniforms({ scan: tex, normalCut: new T.Vector3(), cut: 0, alpha: 0, mode: 0 });
  const mat = shade(
    u,
    pass,
    coords +
      `precision highp sampler3D;
 uniform sampler3D scan;uniform vec3 normalCut;uniform float cut,alpha,mode;
 float readAt(vec3 p){return texture(scan,p).r;}
 void main(){
 vec3 dir=normalize(worldPoint-cameraPosition);
 vec3 entry=(sign(dir)*-3.-cameraPosition)/(dir+1e-7);
 float t=max(0.,max(entry.x,max(entry.y,entry.z)));
 vec3 p=(cameraPosition+t*dir)/6.+.5;
 vec3 acc=vec3(0.);float opacity=0.;
 for(int i=0;i<204;i++){
 if(any(greaterThan(abs(p-.5),vec3(.502))))break;
 float plane=dot(p-.5,normalCut)-cut;
 if(mode<1.5||plane<=0.){
 float v=readAt(p);
 if(v>.12){
 vec3 clr=vec3(.16,.56,.96);
 float a=alpha*.036*v;
 if(mode>.5){
 vec2 e=vec2(.009,0.);
 vec3 grad=vec3(readAt(p-e.xyy)-readAt(p+e.xyy),readAt(p-e.yxy)-readAt(p+e.yxy),readAt(p-e.yyx)-readAt(p+e.yyx));
 float diff=max(.0,dot(normalize(grad+.0001),normalize(vec3(.2,.93,.64))));
 clr=vec3(.18,.55,.84)*(.19+diff*.67)+.12*diff;
 if(mode>1.5&&plane>-.009)clr=vec3(.55,.79,.92);
 a=smoothstep(.1,.53,v)*(.3+alpha*.68);}
 if(v>.87){clr=vec3(4.,.64,.075);a=.68;}
 acc+=clr*a*(1.-opacity);opacity+=a*(1.-opacity);
 if(opacity>.982)break;
 }}
 p+=dir*.00835;
 }
 if(opacity<.005)discard;gl_FragColor=vec4(acc/max(.01,opacity),opacity);
 }`,
    { side: T.BackSide, transparent: true, depthWrite: false },
  );
  mesh(scene, new T.BoxGeometry(6, 6, 6), mat);
  const cursor = mesh(
    scene,
    new T.SphereGeometry(0.12, 20, 14),
    new T.MeshBasicMaterial({
      color: 0xff8844,
      wireframe: true,
      transparent: true,
      opacity: 0.8,
      depthTest: false,
    }),
  );
  cursor.renderOrder = 3;
  const box = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(6, 6, 6)),
    new T.LineBasicMaterial({ color: 0x72c8ff, transparent: true, opacity: 0.23 }),
  );
  scene.add(box);
  return {
    limits: () => [-1.57, 1.57],
    camera(s) {
      return [
        [0, 0, 0, 0.62, 0.47, 13.7, 38],
        [0, 0, 0, 0, 1.57, 11.7, 39],
        [0, 0, 0, 0, 0, 11.8, 38],
        [0, 0, 0, Math.PI / 2, 0, 12.9, 38],
        [0, 0, 0, 0.43, 0.38, 10, 40],
      ][s.view];
    },
    frame(s) {
      const a = deg(s.az),
        t = deg(s.tilt);
      u.normalCut.value.set(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t));
      u.cut.value = s.depth / 64;
      u.mode.value = s.mode;
      u.alpha.value = s.density / 100;
      cursor.position.set(...s.xyz.map((x) => ((x + 0.5) / n) * 6 - 3));
      cursor.visible = s.mode !== 1;
    },
  };
}

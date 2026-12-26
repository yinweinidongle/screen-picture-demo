/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { seed } from '../../shared/voyage/math.js';

export function atmosphere(ctx, uniforms) {
  const random = seed(917);
  const texture = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 * 4 }, () => Math.floor(random() * 256)),
    128,
    128,
  );
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const sky = new T.Mesh(
    new T.SphereGeometry(89, 40, 28),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, noiseTex: { value: texture } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec3 p;uniform sampler2D noiseTex;uniform float air,clock;
      float shape(vec2 p){
        float n=0.,a=.51;
        for(int i=0;i<5;i++){
          n+=texture2D(noiseTex,p/128.).g*a;
          p=mat2(1.72,1.24,-1.24,1.72)*p+9.413;
          a*=.514;
        }
        return n;
      }
      void main(){
        vec3 d=normalize(p);
        vec3 beam=normalize(vec3(.83,.122,-.565));
        float sun=max(0.,dot(d,beam));
        float y=d.y;
        vec3 tint=mix(vec3(.694,.559,.548),vec3(1.66,.766,.348),pow(sun,3.));
        vec3 color=mix(tint,vec3(.141,.347,.627),smoothstep(-.06,.214,y));
        color=mix(color,vec3(.012,.049,.128),smoothstep(.179,.84,y));
        vec2 sky=d.xz/(.103+max(y,-.045));
        float veil=smoothstep(.414,.771,shape(sky*vec2(1.45,4.1)+clock*.015));
        color=mix(color,vec3(1.43,.89,.631),veil*.43*air);
        color+=vec3(2.1,1.41,.72)*pow(sun,44.)+vec3(6.,4.,1.)*pow(sun,2021.);
        // Atmospheric silhouettes beyond the measured square, with parallax.
        vec2 dir=normalize(d.xz+vec2(.0001));
        for(int i=0;i<3;i++){
          float k=float(i);
          float r=shape(dir*(17.+k*18.)+cameraPosition.xz*.67+23.7*k);
          float level=(r-.46)*.084-.008-.035*k-(cameraPosition.y-4.4)/mix(48.,22.,k*.5);
          vec3 shade=mix(vec3(.43,.436,.525),vec3(.117,.214,.367),k*.42);
          shade+=vec3(.34,.19,.112)*pow(sun,3.);
          color=mix(color,shade,1.-smoothstep(level-.003,level+.002,y));
        }
        color=mix(color,vec3(.393,.51,.703),1.-smoothstep(-.199,-.017,y));
        gl_FragColor=vec4(color,1.);
      }`,
    }),
  );
  ctx.scene.add(sky);
  const mist = new T.Mesh(
    new T.PlaneGeometry(55, 55).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      uniforms: { ...uniforms, noiseTex: { value: texture } },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;uniform sampler2D noiseTex;uniform float clock,air;
     void main(){
       vec2 st=v.xz*vec2(.0071,.0123)+vec2(.0003,-.000091)*clock;
       float n=texture2D(noiseTex,st).r*.52+texture2D(noiseTex,st*2.9+.17).r*.28+texture2D(noiseTex,st*8.13).g*.14+texture2D(noiseTex,st*23.12).b*.06;
       float fog=smoothstep(.309,.81,n)*smoothstep(4.,10.,length(v.xz))*air*(1.-smoothstep(12.,24.,length(v.xz)));
       gl_FragColor=vec4(mix(vec3(.196,.349,.597),vec3(.84,.824,.817),n),fog*.87);
     }`,
    }),
  );
  mist.position.y = 2.45;
  ctx.scene.add(mist);
  return (s) => {
    sky.position.copy(ctx.cam.position);
    mist.visible = s.clouds && ctx.cam.position.y > 2.6;
  };
}

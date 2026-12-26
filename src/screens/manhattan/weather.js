/* SPDX-License-Identifier: MIT */
import * as T from 'three';
export const haze = `
uniform vec3 focus;
uniform float daylight;
vec3 horizon(){
 return mix(vec3(.015,.034,.079),vec3(.287,.398,.52),daylight);
}
vec3 mist(vec3 c,vec3 pos){
 float span=length(pos.xz-focus.xz);
 float depth=length(pos-cameraPosition);
 float f=smoothstep(7.,43.,span)*.75+smoothstep(14.,60.,depth)*.27;
 return mix(c,horizon(),min(.97,f));
}`;
const waves = `
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 u=fract(p);u=u*u*(3.-2.*u);
 vec2 i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
}`;
// A reflected camera sees the skyline, the suspension cables and the tall
// beacons. Never draw the water into its own render target.
export function estuary(ctx, uniforms) {
  const { scene, cam, display, assets } = ctx;
  const mirror = new T.PerspectiveCamera();
  const target = new T.WebGLRenderTarget(512, 320, {
    type: display.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  });
  assets.push(target);
  const vp = new T.Matrix4();
  const water = new T.Mesh(
    new T.PlaneGeometry(280, 280).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, echo: { value: target.texture }, reflected: { value: vp } },
      vertexShader: `varying vec3 p;varying vec4 proj;uniform mat4 reflected;
    void main(){
      p=position-vec3(0.,.065,0.);
      proj=reflected*vec4(p,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    varying vec3 p;varying vec4 proj;uniform sampler2D echo;
    uniform float clock,mirrorOn;
    ${haze}
    ${waves}
    void main(){
     vec3 eye=normalize(cameraPosition-p);

     vec2 st=p.xz*vec2(4.1,9.8)+vec2(.13,-.61)*clock;
     float swell=noise(st*.39)*.66+noise(st+clock*.39)*.34;
     float rough=noise(st*2.74+vec2(swell*2.,-clock*.93));
     float ripple=rough*.56+swell*.44;
     vec2 shift=vec2(.006*(swell-.5),.071*(ripple-.49));
     vec2 rc=clamp(.5+.5*proj.xy/proj.w+shift,vec2(.003),vec2(.997));
     vec3 reflected=texture2D(echo,rc).rgb*mirrorOn*smoothstep(.0,.043,min(min(rc.x,1.-rc.x),min(rc.y,1.-rc.y)));
     float grazing=pow(1.-max(0.,eye.y),2.);
     vec3 sea=mix(vec3(.003,.017,.039),vec3(.029,.126,.212),daylight)*(ripple+.58);
     sea+=vec3(.014,.051,.103)*(grazing*.71+smoothstep(.62,.9,ripple)*.48);
     float sheen=pow(max(0.,dot(eye,normalize(vec3(.57,.38,.816)))),32.);
     sea+=vec3(.47,.66,1.)*sheen*(.027+smoothstep(.55,.9,ripple)*.27)*(.48+daylight);
     sea+=reflected*max(.14,.48+grazing*.31-.23*daylight)*(.51+rough*.63);
     vec2 g=abs(fract(p.xz*.5-.5)-.5)/max(vec2(.001),fwidth(p.xz*.5));
     sea+=vec3(.002,.024,.035)*(1.-smoothstep(0.,.72,min(g.x,g.y)))*(1.-smoothstep(8.,36.,length(p.xz)));
     gl_FragColor=vec4(mix(mist(sea,p),horizon(),smoothstep(38.,80.,length(p.xz))),1.);
    }`,
    }),
  );
  scene.add(water);
  const sky = new T.Mesh(
    new T.SphereGeometry(124, 32, 16),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;${haze}
    ${waves}
    void main(){
      vec3 a=normalize(v);
      vec3 c=mix(horizon(),mix(vec3(.002,.004,.018),vec3(.065,.212,.49),daylight),smoothstep(-.02,.44,a.y));
      c+=vec3(.34,.18,.18)*pow(max(0.,dot(a,normalize(vec3(-.65,.11,-.707)))),12.)*(daylight+.055)*smoothstep(-.06,.1,a.y);
      vec2 q=a.xz/(.065+abs(a.y));float cloud=noise(q*vec2(2.1,.69))*.63+noise(q*vec2(2.3,3.6))*.37;
      c+=vec3(.038,.036,.067)*cloud*smoothstep(-.14,.28,a.y)*.37;
      float star=hash(floor(a.xy*1400.));c+=smoothstep(.9987,1.,star)*smoothstep(.013,.22,a.y)*(.08-daylight*.08);
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  scene.add(sky);
  const look = new T.Vector3();
  let last = new T.Matrix4();
  return function reflect(pose) {
    sky.position.copy(cam.position);
    const active = !ctx.cheap && !ctx.embedded && cam.position.y < 22;
    uniforms.mirrorOn.value = active ? 1 : 0;
    if (!active) return;
    if (
      last.equals(cam.matrixWorld) &&
      uniforms.daylight.value === reflect.prevDay &&
      reflect.load === uniforms.layer.value
    )
      return;
    last.copy(cam.matrixWorld);
    reflect.prevDay = uniforms.daylight.value;
    reflect.load = uniforms.layer.value;
    mirror.position.copy(cam.position);
    mirror.position.y = -cam.position.y - 0.13;
    mirror.up.set(0, -1, 0);
    mirror.lookAt(look.set(pose[0], -pose[1] - 0.13, pose[2]));
    mirror.projectionMatrix.copy(cam.projectionMatrix);
    mirror.updateMatrixWorld();
    mirror.layers.set(1);
    vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const saved = display.getRenderTarget();
    display.setRenderTarget(target);
    display.render(scene, mirror);
    display.setRenderTarget(saved);
  };
}

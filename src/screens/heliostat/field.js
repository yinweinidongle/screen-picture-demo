/* SPDX-License-Identifier: MIT */
import { T, shade, lightBlend, mesh, join } from '../../shared/frontier/world.js';
import { atmosphere } from '../../shared/frontier/horizon.js';
import { field } from './dispatch.js';
const anchor = `attribute vec3 center;uniform float tracking;
mat3 orientation(){
 vec3 reflected=normalize(vec3(0.,18.13,0.)-center);
 vec3 n=normalize(mix(vec3(.01,1.,.001),normalize(sun+reflected),tracking));
 vec3 tangent=normalize(cross(n,vec3(0.,1.,0.)));
 return mat3(tangent,cross(n,tangent),n);
}`;

// Keep a small, reusable set of articulated yokes close to the camera. The
// entire field uses the same normal for the panels, bearings and shadows.
function mechanisms({ scene, cam }, u) {
  const steel = shade(
    u,
    atmosphere +
      anchor +
      `
    varying vec3 face, eye;
    void main(){
     mat3 axis=orientation();
     float detail=1.-smoothstep(13.,16.,distance(center,cameraPosition));
     vec3 p=center+axis*(position*detail);
     face=axis*normal; eye=cameraPosition-p;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    atmosphere +
      `
    varying vec3 face, eye;
    void main(){
     vec3 n=normalize(face),v=normalize(eye);
     float h=clamp(.46+.53*n.y,.02,1.);
     float spec=pow(max(0.,dot(n,normalize(v+sun))),32.);
     vec3 color=mix(vec3(.016,.021,.028),vec3(.23,.25,.27),h)*(.12+.83*day);
     color+=glow*(.31*max(0.,dot(n,sun))+.87*spec);
     gl_FragColor=vec4(color,1.);
    }`,
  );
  const arms = [
    new T.BoxGeometry(1.28, 0.062, 0.068).translate(0, 0, 0.009),
    new T.CylinderGeometry(0.098, 0.098, 0.213, 10).rotateZ(Math.PI / 2).translate(0, 0, -0.019),
  ];
  for (const sign of [-1, 1]) {
    arms.push(new T.BoxGeometry(0.039, 0.89, 0.05).translate(0.435 * sign, 0, 0.053));
    arms.push(new T.BoxGeometry(0.034, 0.93, 0.029).translate(0.112 * sign, 0, 0.05));
  }
  const src = join(arms);
  const g = new T.InstancedBufferGeometry().copy(src);
  src.dispose();
  const offsets = new T.InstancedBufferAttribute(new Float32Array(256 * 3), 3);
  offsets.setUsage(T.DynamicDrawUsage);
  g.setAttribute('center', offsets);
  const rig = mesh(scene, g, steel, 0, 0, 0, false);
  rig.frustumCulled = false;
  const last = new T.Vector3(0, Infinity, 0);
  return () => {
    const p = cam.position;
    // The buffer includes two units of margin outside the visible radius.
    if (last.distanceToSquared(p) < 4) return;
    last.copy(p);
    let count = 0;
    if (p.y < 19) {
      for (const [x, y, z] of field) {
        if ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 > 18 ** 2) continue;
        offsets.setXYZ(count++, x, y, z);
        if (count === offsets.count) break;
      }
    }
    rig.visible = count > 0;
    g.instanceCount = count;
    if (count) offsets.needsUpdate = true;
  };
}
export function mirrors(ctx, u) {
  const { scene, fabric } = ctx;
  const m = shade(
    u,
    atmosphere +
      anchor +
      `
 varying vec3 normalWorld,ws;varying vec2 st;varying float scatter;
 void main(){
  mat3 axis=orientation();
  vec3 p=center+axis*vec3(position.xy,.085);
  normalWorld=axis[2];ws=p;st=uv;
  scatter=fract(sin(dot(center.xz,vec2(31.13,65.59)))*65535.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    atmosphere +
      `
 varying vec3 normalWorld,ws;varying vec2 st;varying float scatter;
 void main(){
  vec3 eye=normalize(ws-cameraPosition),r=reflect(eye,normalWorld);
  float a=dot(-eye,normalWorld);
  vec3 skyColor=mix(horizon*.43,blue*.84,smoothstep(-.14,.62,r.y));
  skyColor=mix(vec3(.105,.069,.041)*day,skyColor,smoothstep(-.14,.16,r.y+scatter*.12));
  float d=clamp(dot(r,sun),0.,1.);
  vec3 rgb=skyColor*(.58+.8*scatter)+glow*(.44*pow(d,18.)+pow(d,108.)+4.2*pow(d,3200.));
  float shine=pow(max(0.,dot(r,normalize(vec3(0.,18.13,0.)-ws))),436.);
  rgb+=glow*(.82+2.*scatter)*shine;
  rgb+=(1.-day)*vec3(.011,.025,.078)*(.35+scatter);
  vec2 q=st*vec2(4.,3.);
  vec2 bars=.5-abs(fract(q)-.5);
  vec2 width=clamp(fwidth(q),.003,.25);
  float near=1.-smoothstep(0.,19.,distance(ws,cameraPosition));
  vec2 line=1.-smoothstep(vec2(.002),.006+width,bars);
  float seam=max(line.x,line.y)*near;
  if(a<0.){
   float rimLight=pow(1.-abs(a),3.);
   rgb=mix(vec3(.024,.034,.062),vec3(.32,.38,.44),day)*(.56+.21*scatter+.52*st.y);
   rgb+=glow*(.14+.22*rimLight)*st.y;
   vec2 d=abs(st-.5);
   float shade=exp(-147.*abs(d.y-.029))+.68*exp(-46.*abs(d.x-.276))+.47*exp(-49.*abs(d.x-.065));
   rgb*=1.-min(.71,shade*.48)*near;
  }
  vec2 edge=min(st,1.-st);
  float rim=1.-smoothstep(.0,.028,min(edge.x,edge.y));
  rgb=mix(rgb,vec3(.032,.041,.048),seam);
  rgb=mix(rgb,vec3(.22,.25,.26)*(.16+day),rim*.86);
  float haze=.49*smoothstep(28.,202.,length(ws-cameraPosition))*(1.-.85*smoothstep(.19,.94,-eye.y));
  gl_FragColor=vec4(mix(rgb,horizon,haze),1.);
 }`,
    { side: T.DoubleSide },
  );
  function batch(mat, source, centers) {
    const g = new T.InstancedBufferGeometry().copy(source);
    g.setAttribute('center', new T.InstancedBufferAttribute(new Float32Array(centers.flat()), 3));
    g.instanceCount = centers.length;
    const o = mesh(scene, g, mat, 0, 0, 0, false);
    o.frustumCulled = false;
    return o;
  }
  batch(m, new T.PlaneGeometry(1.52, 1.05), field);
  const supports = fabric.batch(scene, false);
  for (const [x, y, z] of field) {
    supports.box(x, 0.55, z, 0.086, 1.1, 0.086, 0x514e48);
    if (x * x + z * z < 900) {
      supports.disc(x, 0.08, z, 0.24, 0.16, 0x999285, 8);
      supports.box(x, 1.056, z, 0.111, 0.144, 0.111, 0x42494b);
    }
  }
  supports.flush();
  const mat = shade(
    u,
    atmosphere +
      anchor +
      `
 varying vec2 st;
 void main(){
  vec3 p=center+orientation()*vec3(position.xy,.085);
  p-=sun*(p.y-.022)/max(.16,sun.y);
  p.y=.022;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    `uniform float day;varying vec2 st;
 void main(){
  vec2 d=min(st,1.-st);
  float penumbra=smoothstep(-.013,.052,min(d.x,d.y));
  gl_FragColor=vec4(.019,.014,.021,.64*day*penumbra);
 }`,
    { side: T.DoubleSide, depthWrite: false, transparent: true, forceSinglePass: true },
  );
  batch(mat, new T.PlaneGeometry(1.52, 1.05), field);
  const shafts = shade(
    u,
    atmosphere +
      anchor +
      `varying float strength;varying vec2 st;
 void main(){
  vec3 p=mix(center,vec3(0.,18.13,0.),uv.y);
  float a=fract(center.x*24.97);
  vec3 right=normalize(cross(p-cameraPosition,center-vec3(0.,18.13,0.)));
  p+=right*position.x*(.62-uv.y*.38);
  st=uv;
  strength=(.012+a*.048)*tracking;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    `varying vec2 st;varying float strength;uniform float flux;
 void main(){float w=abs(st.x-.5)*2.;float a=1.-smoothstep(.4,1.,w);
 gl_FragColor=vec4(vec3(1.,.78,.41),strength*(.25+.75*flux)*a*(.21+.8*st.y));}`,
    { ...lightBlend, side: T.DoubleSide, forceSinglePass: true },
  );
  const beam = batch(
    shafts,
    new T.PlaneGeometry(1.4, 1),
    field.filter(([x, y, z], i) => !(i % 11) && x * x + z * z < 3600),
  );
  const update = mechanisms(ctx, u);
  return (lit) => {
    beam.visible = lit;
    update();
  };
}

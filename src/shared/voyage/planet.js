/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh } from './fabric.js';
import { deg } from './math.js';
// Local +X is east, +Y is radial, and -Z points north at the anchor.
export function earthBasis(lat, lon) {
  const a = deg(lon),
    b = deg(lat);
  const s = Math.sin(a),
    c = Math.cos(a),
    h = Math.sin(b),
    k = Math.cos(b);
  return new T.Matrix3().set(c, s * k, s * h, 0, h, -k, -s, c * k, c * h);
}
export function relative(lat, lon, anchor, radius, height = 0) {
  const sub = earthBasis(lat, lon);
  const n = new T.Vector3(0, 1, 0).applyMatrix3(sub).applyMatrix3(anchor.clone().transpose());
  n.multiplyScalar(radius + height);
  n.y -= radius;
  return n;
}
export function planet(ctx, radius = 127.42) {
  const world = mount(ctx.scene, 0, -radius, 0);
  const center = world.position;
  const day = ctx.texture('day'),
    night = ctx.texture('dark'),
    cloud = ctx.texture('clouds', true);
  for (const map of [day, night, cloud]) map.wrapS = T.RepeatWrapping;
  const uniforms = {
    day: { value: day },
    night: { value: night },
    cloud: { value: cloud },
    basis: { value: new T.Matrix3() },
    lamp: { value: new T.Vector3(-0.77, 0.85, -0.52).normalize() },
    clock: { value: 0 },
    grid: { value: 0.12 },
    thickness: { value: 1 },
    scale: { value: radius },
    center: { value: center },
    localMask: { value: 0 },
    wet: { value: 0 },
    nightMix: { value: 0 },
  };
  const vertexShader = `varying vec3 p;
  void main(){
   vec4 world=modelMatrix*vec4(position,1.);
   p=world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
  }`;
  const terra = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: `
  uniform mat3 basis;
  uniform vec3 lamp,center;
  uniform sampler2D day,night,cloud;
  uniform float clock,grid,scale,localMask,wet,nightMix;
  varying vec3 p;
  const float pi=3.14159265359;
  float gridLine(vec2 xy){
   vec2 k=abs(fract(xy-.5)-.5)/max(vec2(.001),fwidth(xy));
   return 1.-smoothstep(.08,.99,min(k.x,k.y));
  }
  void main(){
   vec3 n=normalize(p-center);
   vec3 geo=basis*n;
   vec2 st=vec2(atan(geo.x,geo.z)*.5,asin(clamp(geo.y,-1.,1.)))/pi+.5;
   float local=1.-smoothstep(.045,.16,length(n-vec3(0.,1.,0.)));
   vec3 v=normalize(cameraPosition-p);
   float edge=clamp(dot(n,v),.0,1.);
   float h=dot(lamp,n);
   float sun=smoothstep(-.17,.29,h)*(1.-nightMix*.94);
   float haze=pow(1.-edge,2.22);
   vec3 albedo=texture2D(day,st).rgb;
   float ocean=smoothstep(.0,.02,albedo.b-albedo.r)*step(albedo.g,albedo.b);
   vec3 land=mix(albedo*vec3(1.25,1.16,1.08),vec3(.004,.064,.157)+albedo*.41,ocean*.96);
   vec3 water=vec3(.003,.045,.097)*(.68+.43*local);
   land=mix(land,water,local*localMask);
   vec2 moving=st+vec2(clock*.00036,0.);
   float opacity=texture2D(cloud,moving).r;
   float shade=texture2D(cloud,moving+vec2(.0011,-.0012)).r;
   float mask=1.-local*localMask*.95;
   opacity=smoothstep(.054,.98,opacity)*mask;
   vec3 cities=texture2D(night,st).rgb;
   vec3 col=land*(.065+sun*1.18)*(1.-shade*.67*mask)+cities*vec3(1.56,1.31,.84)*(1.-localMask*local)*(1.-sun);
   float spec=pow(max(dot(reflect(-v,n),lamp),0.),75.)*ocean*sun*(1.-.93*localMask);
   col+=spec*vec3(1.,.81,.54);
   col=mix(col,vec3(.047,.098,.19)+sun*vec3(.86,.91,.97),opacity*.93);
   col+=vec3(.032,.135,.29)*(haze*.95+sun*.122);
   col+=vec3(.23,.56,1.)*(sun+.29)*pow(1.-edge,7.3);
   col+=grid*gridLine(st*vec2(36.,18.))*vec3(.33,.64,.81)*(.4+.6*edge);
   gl_FragColor=vec4(col,1.);
  }`,
  });
  const globe = mesh(world, new T.SphereGeometry(radius, 240, 132), terra, 0, 0, 0, false);
  const air = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    side: T.BackSide,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fragmentShader: `
  uniform vec3 lamp,center;
  uniform float scale,nightMix,thickness;
  varying vec3 p;
  void main(){
   vec3 ray=normalize(p-cameraPosition);
   vec3 q=cameraPosition-center;
   vec3 point=q-ray*dot(ray,q);
   float distanceToGround=max(0.,length(point)/scale-1.)*thickness;
   float slope=dot(normalize(point),lamp);
   float day=smoothstep(-.37,.46,slope);
   float opacity=exp(-distanceToGround*71.)*.93+exp(-distanceToGround*221.)*1.36;
   vec3 color=mix(vec3(.11,.29,.89),vec3(.052,.42,1.),day);
   gl_FragColor=vec4(color*opacity*(.23+day*.77)*(1.-nightMix*.71)*(1.-smoothstep(.043,.087,distanceToGround)),1.);
  }`,
  });
  const halo = mesh(world, new T.SphereGeometry(radius * 1.088, 124, 74), air, 0, 0, 0, false);
  halo.renderOrder = -3;
  return {
    world,
    globe,
    uniforms,
    halo,
    update(t, lat, lon) {
      uniforms.clock.value = t;
      uniforms.basis.value.copy(earthBasis(lat, lon));
    },
  };
}

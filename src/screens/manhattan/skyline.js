/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { freedomTower } from './geography.js';
import { haze } from './weather.js';

// A vertical strip encodes its tangent distance and full width in metres.
// Roof and facade share one program, including an exact per-footprint index.
const vertex = `
attribute vec4 feature;
attribute vec2 wall;
varying vec4 vInfo;
varying vec3 pos;
varying vec2 facade;
void main(){
  vInfo=feature;
  pos=position;
  facade=wall;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const fragment = `
uniform float clock,load,selected,hovered,layer,sun;
varying vec3 pos;
varying vec4 vInfo;
varying vec2 facade;
${haze}
float rand(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
void main(){
  float id=vInfo.y;
  float rnd=fract(id*.61803399);
  float h=vInfo.x;
  float k=clamp(pos.y/h,0.,1.);
  float roof=step(vInfo.z,-1.5);
  float skyline=smoothstep(.27,2.65,h);
  float cool=step(.245,rnd);
  vec3 view=normalize(cameraPosition-pos);
  vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
  float face=mix(.18,.9,vInfo.z*.5+.5);
  float edge=pow(1.-clamp(abs(dot(view,n)),0.,1.),3.);
  vec3 tint=mix(vec3(.048,.085,.18),vec3(.016,.168,.24),rnd);
  vec3 winColor=mix(vec3(1.84,.69,.205),mix(vec3(.03,.65,1.15),vec3(.83,1.46,1.62),rnd),cool);
  float lit=0.,trim=0.;
  vec3 col;
  if(roof>.5){
    vec2 uv=pos.xz*22.;
    float box=rand(floor(uv)+id*.071);
    float unit=step(.78,box)*step(.23,fract(uv.x))*step(.14,fract(uv.y));
    col=mix(vec3(.019,.055,.096),vec3(.063,.131,.181),rnd)*(.29+.64*k+.17*skyline);
    col*=1.-.32*unit;
    col+=skyline*vec3(.03,.067,.095);
    col+=vec3(.31,.23,.147)*sun;
    if(vInfo.w>.5)col+=vec3(.04,.44,.77);
  }else{
    float side=facade.x*100.;
    float height=pos.y*100.;
    vec2 windows=vec2(side/(2.04+rnd*.97)+rnd*43.,height/(3.26+rnd*.90));
    vec2 cells=floor(windows),sub=abs(fract(windows)-.5);
    vec2 stepWidth=max(fwidth(windows),vec2(.0001));
    float detail=1.-smoothstep(.37,1.8,max(stepWidth.x,stepWidth.y));
    float office=rand(vec2(cells.y+id,id));
    float lamp=rand(cells+id);
    float bay=rand(floor(cells*vec2(.22,.55))+id);
    float activeRow=step(.49,office*.45+lamp*.32+bay*.41);
    vec2 cut=1.-smoothstep(vec2(.362,.225)-.47*stepWidth,vec2(.362,.225)+.47*stepWidth,sub);
    float light=cut.x*cut.y*activeRow*(.17+.56*office*office+.69*lamp*lamp);
    float avg=.044+.02*sin(id)+.019*skyline;
    lit=mix(avg,light,detail)*(.52+.65*fract(id*.3371))*(1.-.91*sun);
    float glass=pow(max(0.,dot(reflect(-view,n),normalize(vec3(.28,.26,.9)))),8.);
    float gleam=pow(max(0.,dot(reflect(-view,n),normalize(vec3(-.84,.14,-.43)))),13.);
    float distX=min(side,(facade.y-facade.x)*100.);
    float distY=(h-pos.y)*100.;
    float ridge=1.-smoothstep(0.,max(.38,1.2*fwidth(side)),distX);
    float crown=1.-smoothstep(0.,max(.76,1.5*fwidth(height)),distY);
    trim=(crown*(.125+skyline*.63)+ridge*(.048+skyline*.105))*(.2+.8*k);
    col=tint*(.16+face*.49)*(.24+k*.85);
    col+=vec3(.061,.189,.38)*(glass*.53+edge*.74)*k;
    col+=vec3(.099,.071,.20)*gleam*k;
    col+=vec3(.36,.265,.193)*sun*face*(.45+k*.55);
    if(vInfo.w>.5){
      trim+=ridge*1.6+crown*.92;
      col+=vec3(.016,.14,.256)*(.3+glass+.25*face);
      winColor=vec3(.22,.91,1.66);
    }
    col+=winColor*(lit*(.221+.48*skyline)*(1.-.48*sun)+trim);
    col+=vec3(.24,.057,.011)*exp(-height*.137)*load*(.5+lamp);
  }
  if (layer>.5){
    float risk=smoothstep(.15,1.02,load*(.73+.29*sin(pos.x*.78+pos.z*.44)+.22*cos(pos.z*1.6-pos.x*.2)));
    vec3 palette=layer<1.5?mix(mix(vec3(.017,.35,.51),vec3(1.09,.391,.039),smoothstep(.13,.68,risk)),vec3(1.22,.044,.095),smoothstep(.72,1.,risk)):
    mix(mix(vec3(.014,.16,.37),vec3(.044,.81,.80),smoothstep(.09,1.46,h)),vec3(1.74,.716,.193),smoothstep(1.4,3.5,h));
    col=mix(col,palette*(.12+.43*k+.56*roof+.16*face)+.16*lit,.85);
  }
  float pick=step(abs(selected-id),.1);
  float hover=step(abs(hovered-id),.1);
  col+=mix(vec3(.057,.6,.81),vec3(1.2,.39,.042),pick)*max(pick,hover)*(.18+.48*k+.3*roof+trim);
  gl_FragColor=vec4(mist(col,pos),1.);
}`;

// Bucket buildings spatially for native frustum culling and broad-phase picking.
// Avoid thousands of Object3Ds, materials and individual ray tests.
export function skyline(ctx, city, uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  });
  const tiles = new Map();
  for (const b of city.buildings) {
    const cell = Math.floor(b.x / 8) + Math.floor(b.z / 8) * 100;
    if (!tiles.has(cell)) tiles.set(cell, []);
    tiles.get(cell).push(b);
  }
  const meshes = [];
  for (const list of tiles.values()) {
    const positions = [],
      features = [],
      wall = [],
      indices = [];
    for (const b of list) {
      const h = b.height / 100,
        special = b.id === freedomTower;
      function push(x, y, z, u, width, shade) {
        positions.push(x, y, z);
        wall.push(u, width);
        features.push(h, b.index, shade, special ? 1 : 0);
      }
      const top = [];
      for (const ring of b.rings) {
        const roof = [];
        for (let j = 0; j < ring.length; j++) {
          const [x, z] = ring[j],
            [x2, z2] = ring[(j + 1) % ring.length],
            length = Math.hypot(x2 - x, z2 - z);
          if (length < 0.0001) continue;
          const shade = (0.62 * (z2 - z) + 0.71 * (x2 - x)) / length;
          const k = positions.length / 3;
          if (special) {
            // Triangular glass faces taper to a rotated square.
            const a = b.x * 0.19 + 0.405 * (x + x2),
              c = b.z * 0.19 + 0.405 * (z + z2);
            const [x0, z0] = ring[(j + ring.length - 1) % ring.length];
            const a0 = b.x * 0.19 + 0.405 * (x + x0),
              c0 = b.z * 0.19 + 0.405 * (z + z0);
            push(x, 0, z, 0, length, shade);
            push(x2, 0, z2, length, length, shade);
            push(a, h, c, length * 0.5, length, shade);
            push(x, 0, z, length * 0.5, length, -shade);
            push(a, h, c, length, length, -shade);
            push(a0, h, c0, 0, length, -shade);
            indices.push(k, k + 1, k + 2, k + 3, k + 4, k + 5);
            roof.push(new T.Vector2(a, c));
          } else {
            push(x, 0, z, 0, length, shade);
            push(x2, 0, z2, length, length, shade);
            push(x2, h, z2, length, length, shade);
            push(x, h, z, 0, length, shade);
            indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
            roof.push(new T.Vector2(x, z));
          }
        }
        if (roof.length > 2) top.push(roof);
      }
      if (!top.length) continue;
      const k = positions.length / 3;
      for (const ring of top) for (const p of ring) push(p.x, h, p.y, 0, 0, -2);
      if (
        top.length === 1 &&
        top[0].length === 4 &&
        T.ShapeUtils.isClockWise(top[0]) ===
          T.ShapeUtils.isClockWise([top[0][0], top[0][1], top[0][2]]) &&
        T.ShapeUtils.isClockWise(top[0]) ===
          T.ShapeUtils.isClockWise([top[0][0], top[0][2], top[0][3]])
      ) {
        indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
      } else
        for (const face of T.ShapeUtils.triangulateShape(top[0], top.slice(1)))
          indices.push(k + face[0], k + face[1], k + face[2]);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('feature', new T.Float32BufferAttribute(features, 4));
    geometry.setAttribute('wall', new T.Float32BufferAttribute(wall, 2));
    geometry.setIndex(indices);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    ctx.scene.add(mesh);
    meshes.push(mesh);
    if (list.some((b) => b.height > 95)) mesh.layers.enable(1);
  }
  return (ray) => {
    const hits = [];
    for (const mesh of meshes) {
      if (ray.ray.intersectsBox(mesh.geometry.boundingBox)) mesh.raycast(ray, hits);
    }
    let closest;
    for (const hit of hits) if (!closest || hit.distance < closest.distance) closest = hit;
    if (!closest || closest.point.y < 0) return null;
    return city.buildings[closest.object.geometry.attributes.feature.getY(closest.face.a)];
  };
}

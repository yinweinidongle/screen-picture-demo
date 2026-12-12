/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, V } from '../voyage/fabric.js';
import { tau, seed } from '../voyage/math.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { T };
export * from '../voyage/fabric.js';
export * from '../voyage/math.js';
export { lightField, keyLight, stars } from '../voyage/atmosphere.js';
export const uniforms = (values) =>
  Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { value: v }]));
export function put(unis, obj) {
  for (const k in obj) unis[k].value = obj[k];
}
export function shape(cols, rows, sample, flip = false) {
  const points = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const a = j * (cols + 1) + i,
        b = a + cols + 1;
      points.push(...sample(i / cols, j / rows, i, j));
      uv.push(i / cols, j / rows);
      if (i < cols && j < rows)
        idx.push(...(flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, b, a + 1, b + 1]));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function join(list) {
  if (list.length === 1) return list[0];
  const geom = mergeGeometries(list);
  list.forEach((g) => g.dispose());
  return geom;
}
export function spine(path, steps = 48, sides = 10, radius = 0.04) {
  const curve = path.getPoint ? path : new T.CatmullRomCurve3(path.map(V));
  const { normals, binormals } = curve.computeFrenetFrames(steps, false);
  const pts = curve.getSpacedPoints(steps);
  const g = shape(sides, steps, (u, v, i, j) => {
    const r = typeof radius === 'function' ? radius(v) : radius;
    return pts[j]
      .clone()
      .addScaledVector(normals[j], r * Math.cos(tau * u))
      .addScaledVector(binormals[j], r * Math.sin(tau * u))
      .toArray();
  });
  const n = g.attributes.normal;
  const temp = new T.Vector3();
  for (let j = 0; j <= steps; j++) {
    const a = j * (sides + 1);
    temp
      .fromBufferAttribute(n, a)
      .add(new T.Vector3().fromBufferAttribute(n, a + sides))
      .normalize();
    for (const k of [a, a + sides]) n.setXYZ(k, temp.x, temp.y, temp.z);
  }
  return g;
}
export function sceneQuad(scene, fragmentShader, uni = {}, vertexShader) {
  const mat = new T.ShaderMaterial({
    uniforms: uni,
    vertexShader:
      vertexShader ||
      `varying vec2 st;varying vec3 ray;
  void main(){st=uv;ray=vec3((position.x+projectionMatrix[2].x)/projectionMatrix[0].x,(position.y+projectionMatrix[2].y)/projectionMatrix[1].y,-1.)*mat3(viewMatrix);gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `varying vec2 st;varying vec3 ray;` + fragmentShader,
    depthWrite: false,
    depthTest: false,
  });
  const q = mesh(scene, new T.PlaneGeometry(2, 2), mat, 0, 0, 0, false);
  q.renderOrder = -1000;
  q.frustumCulled = false;
  return q;
}
export const noise = `
float hash31(vec3 p){ p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec2 o=vec2(0.,1.);
 return mix(mix(mix(hash31(i),hash31(i+o.yxx),f.x),mix(hash31(i+o.xyx),hash31(i+o.yyx),f.x),f.y),
 mix(mix(hash31(i+o.xxy),hash31(i+o.yxy),f.x),mix(hash31(i+o.xyy),hash31(i+1.),f.x),f.y),f.z);
}
float fbm(vec3 p){
 float v=0.,a=.52;for(int i=0;i<4;i++){v+=n3(p)*a;p=p.zxy*2.07+vec3(17.6,1.7,8.53);a*=.5;}return v;
}
float hash21(vec2 p){return hash31(vec3(p,3.9));}
float n2(vec2 p){vec2 j=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(j),hash21(j+vec2(1,0)),f.x),mix(hash21(j+vec2(0,1)),hash21(j+1.),f.x),f.y);}
float fb2(vec2 p){float a=.54,v=0.;for(int k=0;k<5;k++){v+=n2(p)*a;p=mat2(1.58,1.26,-1.26,1.58)*p+4.36;a*=.48;}return v;}
`;
export function gradient(scene, edge, hotspot, at = [0.5, 0.5], scale = [1.2, 1]) {
  return sceneQuad(
    scene,
    `uniform vec3 edge,glow;uniform vec2 at,scale;
 void main(){vec2 d=(st-at)*scale;gl_FragColor=vec4(mix(edge,glow,exp(-dot(d,d)*4.)),1.);}`,
    uniforms({
      edge: new T.Color(edge),
      glow: new T.Color(hotspot),
      at: new T.Vector2(...at),
      scale: new T.Vector2(...scale),
    }),
  );
}
export function mistTexture(size = 128, channel = 17) {
  const rand = seed(channel);
  const array = new Uint8Array(size * size);
  for (let i = 0; i < array.length; i++) array[i] = rand() * 256;
  const t = new T.DataTexture(array, size, size, T.RedFormat);
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
export function randomField(layers = 6, channel = 63) {
  const rand = seed(channel),
    data = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
  const at = (x, y) => data[(x & 255) + ((y & 255) << 8)];
  const point = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
  };
  return (x, y, n = layers) => {
    let z = 0,
      m = 1;
    for (let k = 0; k < n; k++) {
      z += point(x, y) * m;
      const t = x * 1.62 - y * 1.28;
      y = x * 1.28 + y * 1.62 + 6.28;
      x = t + 12.17;
      m *= 0.51;
    }
    return z;
  };
}

/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { haze } from './weather.js';
import { crossings } from './traffic.js';

function roadPaint(uniforms) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `attribute vec4 track;varying vec4 v;varying vec3 p;
    void main(){v=track;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec4 v;varying vec3 p;uniform float clock,traffic,sun,layer,load;
    ${haze}
    void main(){
      float kind=v.z, dir=sign(v.y);
      float major=step(1.5,kind);
      float tunnel=step(3.5,kind);
      float moving=step(.5,kind);
      float pace=.125+(.5-load)*.074+kind*.022;
      float t=v.x*1.14+v.w+.02;
      float beam=fract(t-dir*clock*pace);
      float train=exp(-beam*mix(26.,8.,traffic));
      train+=smoothstep(.972,1.,beam);
      float width=max(fwidth(v.y),.01);
      float lane=1.-smoothstep(.04,.17+width*.64,abs(abs(v.y)-.29));
      float core=1.-smoothstep(.0,.47+width*.27,abs(v.y));
      float flow=(train*lane*.97+.124*core)*traffic;
      float choice=step(.46,fract(v.w*1.41)+.17*kind);
      float grade=mix(.104,.407,major);
      vec3 tint=mix(vec3(.027,.54,.92),vec3(1.55,.5,.085),choice);
      if(layer>.5&&layer<1.5){
        float heat=load*(.80+.22*sin(p.x*.78+p.z*.44)+.24*cos(p.z*1.6-p.x*.2));
        tint=mix(vec3(.024,.76,.68),vec3(1.5,.055,.018),smoothstep(.18,.96,heat));
      }
      if(tunnel>.5)tint=vec3(1.31,.456,.136);
      vec3 c=tint*grade*(.42+traffic*1.05)*(.6+core);
      c+=mix(vec3(2.7,.15,.04),vec3(1.5,2.47,3.),step(0.,dir))*flow*mix(.72,2.4,major);
      c=mix(vec3(.012,.094,.096),c,moving);
      c+=daylight*.11;
      float opacity=clamp(.15+exp(-v.y*v.y*3.23)+.7*flow,0.,1.)*(1.-smoothstep(.72,1.,abs(v.y)));
      gl_FragColor=vec4(mist(c,p),opacity);
    }`,
  });
}
// Extrude the footprint of a street into a continuous strip. Coordinates encode
// path length instead of UV per segment, so moving lights cross bends smoothly.
function strip(data, points, width, grade, phase, height) {
  let along = 0;
  const { positions, track, indices } = data;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)];
    if (i) along += Math.hypot(x - a[0], z - a[1]);
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      scale = width / (Math.hypot(dx, dz) || 1);
    const j = positions.length / 3;
    for (const d of [-1, 1]) {
      positions.push(
        x + d * dz * scale,
        typeof height === 'number' ? height : height(i / (points.length - 1)),
        z - d * dx * scale,
      );
      track.push(along, d, grade, phase);
    }
    if (i > 0) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
}

export function streets(ctx, city, uniforms) {
  const positions = [],
    indices = [];
  const data = { positions: [], track: [], indices: [] };
  const coast = { positions: [], track: [], indices: [] };
  for (const land of city.land) {
    const rings = land.map((r) => r.map(([x, z]) => new T.Vector2(x, z)));
    const k = positions.length / 3;
    for (const ring of rings) for (const p of ring) positions.push(p.x, -0.012, p.y);
    for (const f of T.ShapeUtils.triangulateShape(rings[0], rings.slice(1)))
      indices.push(k + f[0], k + f[1], k + f[2]);
    for (const ring of land) strip(coast, [...ring, ring[0]], 0.082, 0, 0, 0.005);
  }
  const base = new T.BufferGeometry();
  base.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  base.setIndex(indices);
  const island = new T.Mesh(
    base,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;${haze}
    void main(){
      vec2 cell=floor(p.xz*2.8);
      float tile=fract(sin(dot(cell,vec2(4.13,9.7)))*356.411);
      gl_FragColor=vec4(mist(mix(vec3(.008,.031,.056),vec3(.114,.185,.224),daylight)*(.9+.27*tile),p),1.);
    }`,
    }),
  );
  ctx.scene.add(island);
  for (const [i, street] of city.streets.entries()) {
    strip(
      data,
      street.points,
      [0.024, 0.066, 0.105, 0.113][street.grade],
      street.grade,
      i * 0.3751,
      0.009 + street.grade * 0.001,
    );
  }
  for (const [i, b] of crossings.entries()) {
    const points = Array.from({ length: 65 }, (_, j) =>
      b.start.map((a, k) => a + (b.end[k] - a) * (j / 64)),
    );
    strip(data, points, 0.153, 4, i, (frac) => deck(frac) + 0.027);
  }
  function make(source, material) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(source.positions, 3));
    geo.setAttribute('track', new T.Float32BufferAttribute(source.track, 4));
    geo.setIndex(source.indices);
    const mesh = new T.Mesh(geo, material);
    ctx.scene.add(mesh);
    return mesh;
  }
  const roads = make(data, roadPaint(uniforms));
  roads.renderOrder = 1;
  const shoreline = make(
    coast,
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 track;varying vec2 st;varying vec3 p;void main(){p=position;st=track.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;varying vec3 p;uniform float clock;
    void main(){
      float x=abs(st.y);
      float core=exp(-x*x*28.)+.18*(1.-x);
      float sweep=.33+.53*exp(-fract(st.x*.034-clock*.07)*6.);
      gl_FragColor=vec4(vec3(.03,1.12,1.91),core*sweep);
    }`,
    }),
  );
  shoreline.renderOrder = 2;
  return roads;
}
export function deck(t) {
  const x = Math.min(1, t * 3.55, (1 - t) * 3.55);
  return 0.042 + 0.39 * (x * (2 - x));
}

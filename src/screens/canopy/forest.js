/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  shape,
  spine,
  seed,
  noise,
  randomField,
  smooth,
  tau,
  join,
} from '../../shared/prism/objects.js';
const f = randomField(6, 21);
export const bed = (z) => 0.89 * Math.sin(z * 0.36) + 0.51 * Math.sin(z * 0.76);
export const width = (z) => 1.38 + 0.29 * Math.cos(z * 0.92);
export function land(x, z) {
  const d = Math.abs(x - bed(z)) - width(z);
  const base = 0.19 + d * 0.069 + f(0.33 * x, 0.27 * z) * 0.57 + 0.071 * f(x * 2.36, z * 2, 4);
  return (
    -0.424 +
    smooth(-0.51, 0.38, d) * (0.49 + Math.max(0.018, base)) +
    smooth(4, 14, d) * Math.abs(f(x * 0.087, z * 0.056)) * 5
  );
}
const worldVertex = `varying vec3 w,n;
void main(){
 vec4 pt=vec4(position,1.);
 vec3 N=normal;
 #ifdef USE_INSTANCING
 pt=instanceMatrix*pt;N=mat3(instanceMatrix)*N;
 #endif
 w=(modelMatrix*pt).xyz;n=normalize(mat3(modelMatrix)*N);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
export const atmosphere =
  noise +
  `
 uniform float t,wet,frost,sun,night,season,breeze,fall;
 uniform vec3 L;
 float opening(vec3 p){
   vec2 q=p.xz-L.xz*p.y*1.74;
   return smoothstep(.41,.69,fb2(.37*q+.017*t)+.14*n2(1.41*q)-.043);
 }
 vec3 aerial(vec3 w,vec3 c){
   vec3 d=w-cameraPosition;
   float a=max(.0,dot(normalize(d),L));
   float haze=1.-exp(-(wet*.019+.028)*length(d));
   vec3 tint=mix(vec3(.267,.423,.357),vec3(.92,.703,.38),pow(a,4.));
   tint=mix(tint,vec3(.49,.68,.71),wet*.71+frost*.22);
   tint=mix(tint,vec3(.012,.045,.102),night);
   return mix(c,tint,haze*haze*.99);
 }
 vec3 change(vec3 c,float f){
   vec3 fallColor=mix(vec3(.385,.055,.009),vec3(.935,.475,.047),f);
   vec3 plant=season<.5?c*vec3(1.28,1.27,1.11):c;
   return mix(plant,fallColor,fall);
 }
 vec3 shade(vec3 w,vec3 N,vec3 c){
   float direct=max(0.,dot(N,L));
   float spill=opening(w);
   vec3 sunColor=mix(vec3(2.78,1.49,.507),vec3(1.67,1.44,1.09),sun);
   vec3 light=vec3(.24,.338,.39)*(.66+.34*abs(N.y))+sunColor*(.14+1.25*direct)*spill*(1.-wet*.81);
   light=mix(light,vec3(.024,.057,.121)*(.36+spill+direct),night);
   return aerial(w,c*light);
 }
`;
function material(u, kind) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: worldVertex,
    fragmentShader:
      atmosphere +
      `
 varying vec3 w,n;
 uniform sampler2D stone;
 void main(){
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 float surface=fbm(w*.83)+.18*n3(w*7.);
 vec3 col;
 ${
   kind === 0
     ? `
 vec2 p=w.xz;
 float grit=texture2D(stone,p*.39).r;
 float fleck=n2(p*37.);
 float moss=surface+.27*grit;
 col=mix(vec3(.143,.062,.023),change(vec3(.085,.158,.027),grit),smoothstep(.31,.56,moss));
 col*=.44+grit+fleck*.31;
 col=mix(col,vec3(.95,1.,1.01),frost*.91);
 col*=.38+.62*smoothstep(-.11,.39,w.y);
 `
     : kind === 1
       ? `
 float grain=fb2(vec2((w.x+w.z*1.26)*10.,w.y*.43));
 float cuts=n2(vec2(w.x*56.+w.z*43.,w.y*2.93+.49*surface));
 float bark=.14+.9*grain+.31*cuts;
 col=mix(vec3(.024,.012,.008),vec3(.31,.198,.126),smoothstep(.23,1.16,bark));
 col*=.46+.86*texture2D(stone,vec2(w.x+w.z,w.y*.127)*1.57).r;
 col=mix(col,vec3(.126,.214,.096),smoothstep(.12,.28,grain)*.38*smoothstep(.61,.89,surface));
 col*=.39+.61*smoothstep(.0,1.44,w.y);
 `
       : `
 vec3 rock=texture2D(stone,(w.xz+w.y*.44)*.59).rgb;
 col=rock*.33;
 col=mix(col,change(vec3(.143,.229,.034),surface)*(.64+surface),smoothstep(.51,.916,surface*N.y+.22)*smoothstep(.11,.58,w.y));
 col=mix(col,vec3(.84,.93,1.04),frost*smoothstep(.11,.82,N.y));
 col*=.44+.56*smoothstep(-.02,.41,w.y);
 `
 }
 gl_FragColor=vec4(shade(w,N,col),1.);
 }`,
  });
}
function trunks(ctx, u) {
  const rand = seed(273),
    parts = [],
    clouds = [],
    low = [];
  const tree = (x, z, h, r) => {
    const y = land(x, z) - 0.34,
      a = (rand() - 0.5) * 2,
      axis = (t) => [
        x + a * t * t + 0.13 * Math.sin(t * 8),
        y + t * h,
        z + 0.94 * Math.sin(t * 2.6) * a,
      ];
    const close = Math.abs(z) < 14 && Math.abs(x) < 10;
    parts.push(
      spine(
        [axis(0), axis(0.071), axis(0.41), axis(0.72), axis(1)],
        close ? 21 : 10,
        close ? 12 : 6,
        (t) => r * (1 - 0.91 * t + 0.86 * Math.exp(-t * 19)),
      ),
    );
    if (close)
      for (let j = 0; j < 5; j++) {
        const k = j * 1.257;
        const tx = x + Math.cos(k) * 1.75,
          tz = z + Math.sin(k) * 1.75;
        parts.push(
          spine(
            [
              axis(0.086),
              [x + Math.cos(k) * 0.49, y + 0.72, z + Math.sin(k) * 0.49],
              [tx, land(tx, tz) - 0.16, tz],
            ],
            6,
            5,
            (t) => r * 0.6 * (1 - 0.9 * t),
          ),
        );
      }
    const total = close ? 9 : 6;
    for (let i = 0; i < total; i++) {
      const a = tau * rand(),
        t = 0.41 + (i * 0.55) / total;
      const start = axis(t),
        k = 1.19 + rand() * 2.86;
      const point = [
        start[0] + k * Math.cos(a),
        start[1] + 0.32 + rand() * 1.45,
        start[2] + k * Math.sin(a),
      ];
      if (i < 5)
        parts.push(
          spine(
            [start, [(point[0] + start[0]) / 2, point[1] - 0.1, (point[2] + start[2]) / 2], point],
            4,
            5,
            (b) => r * 0.337 * (1 - 0.91 * b),
          ),
        );
      clouds.push([...point, 2.4 + 4.6 * rand(), a, rand()]);
    }
    clouds.push([...axis(0.93), 5.83, rand() * tau, 0.84]);
  };
  for (const [x, z, h, r] of [
    [-3.25, 4, 14, 0.478],
    [4.94, 3.52, 12.2, 0.423],
    [3.51, -1.12, 16, 0.5],
    [-3.46, -2.51, 13, 0.36],
    [2.54, -6.1, 14, 0.279],
    [-6.46, 1.82, 13.9, 0.577],
  ])
    tree(x, z, h, r);
  for (let i = 0; i < (ctx.cheap ? 112 : 179); i++) {
    const x = (rand() - 0.5) * 62,
      z = (rand() - 0.75) * 62;
    if (Math.abs(x - bed(z)) < 3.31 || (Math.abs(x) < 6.6 && Math.abs(z) < 7.7)) continue;
    tree(x, z, 9.7 + 9.2 * rand(), 0.122 + 0.334 * rand());
  }
  for (let i = 0; i < (ctx.cheap ? 251 : 388); i++) {
    const x = rand() * 38 - 19,
      z = rand() * 36 - 26;
    if (Math.abs(x - bed(z)) < 2.11) continue;
    low.push([x, land(x, z) - 0.11, z, 0.62 + rand() * 2.87, tau * rand(), rand()]);
  }
  mesh(ctx.scene, join(parts), material(u, 1), 0, 0, 0, false);
  leaves(ctx, u, [...clouds, ...low], rand);
}
function leaves(ctx, u, items, rand) {
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `
  varying vec2 v;varying vec3 w;varying float tilt;
  uniform float breeze,t;
  void main(){
    vec4 loc=instanceMatrix*vec4(position,1.);
    tilt=fract(.62*instanceMatrix[3].x+.321*instanceMatrix[3].z);v=uv;
    loc.xz+=vec2(.73,.47)*uv.y*(.043+breeze*.016)*sin(.68*loc.x+.39*loc.z+t*(1.5+tilt));
    w=loc.xyz;
    gl_Position=projectionMatrix*viewMatrix*loc;
  }`,
    fragmentShader:
      atmosphere +
      `
    uniform sampler2D branch;varying vec3 w;varying vec2 v;varying float tilt;
    void main(){
       vec4 c=texture2D(branch,v);
       if(c.a<.37)discard;
       if(frost>.7&&tilt<.61)discard;
       vec3 albedo=change(c.rgb*vec3(.73,.81,.49),clamp(.82*tilt+.31*c.g,0.,1.));
       albedo=mix(albedo,c.rgb*.64+.16,frost);
       float light=opening(w);vec3 d=normalize(w-cameraPosition);
       float back=smoothstep(.06,.98,dot(L,d));
       vec3 col=albedo*(vec3(.22,.29,.21)+(1.-wet*.73)*(.52+1.87*back)*light*vec3(1.42,1.14,.61))*(.41+.82*smoothstep(.2,1.,v.y));
       col=mix(col,col*vec3(.019,.052,.19),night);
       gl_FragColor=vec4(aerial(w,col),1.);
    }`,
  });
  const g = new T.PlaneGeometry(1, 0.85, 2, 3);
  g.translate(0, 0.394, 0);
  const layer = new T.InstancedMesh(g, mat, items.length);
  const o = new T.Object3D();
  items.forEach(([x, y, z, size, a, r], i) => {
    o.position.set(x, y, z);
    o.rotation.set((rand() - 0.5) * (size > 2 ? 2.1 : 0.96), a, (r - 0.5) * 2.4, 'YXZ');
    o.scale.setScalar(size);
    o.updateMatrix();
    layer.setMatrixAt(i, o.matrix);
  });
  layer.computeBoundingSphere();
  ctx.scene.add(layer);
}
export function terrain(ctx, u) {
  const floor = shape(
    146,
    186,
    (a, b) => {
      const x = (a - 0.5) * 48,
        z = (b - 0.61) * 54;
      return [x, land(x, z), z];
    },
    true,
  );
  mesh(ctx.scene, floor, material(u, 0), 0, 0, 0, false);
  const b = ctx.fabric.batch(ctx.scene, false),
    rand = seed(128);
  const rock = material(u, 2);
  const stone = new T.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 682; i++) {
    const z = (rand() - 0.66) * 41;
    const x = bed(z) + (i % 2 ? -1 : 1) * (0.31 + Math.pow(rand(), 1.11) * 3.74);
    const r = 0.08 + Math.pow(rand(), 3) * 0.6;
    const y = Math.max(-0.3, land(x, z) - 0.091);
    b.custom(stone, x, y, z, r * 1.16, r * 0.74, r * 0.81, rock, rand(), rand() * tau, 0.11);
  }
  b.flush();
  trunks(ctx, u);
}

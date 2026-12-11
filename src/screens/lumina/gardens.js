import * as T from 'three';
import { globals } from './materials.js';
import { random, TAU, gardens } from './plan.js';

function canopy(scene, uniforms, trees) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
  geo.instanceCount = trees.length;
  geo.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(trees.flat()), 4));
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
 attribute vec4 root;
 uniform float time;
 varying vec2 st;
 varying float shade;
 varying vec3 point;
 void main(){
   vec3 fwd=normalize(cameraPosition-root.xyz);
   vec3 right=normalize(cross(vec3(0,1,0),fwd));
   vec3 up=normalize(mix(vec3(0,1,0),cross(fwd,right),clamp(fwd.y*.79,0.,.95)));
   float seed=fract(root.x*234.233+root.z*17.);
   shade=.59+seed*.63;
   float species=seed<.11?0.:seed<.26?1.:2.;
   float width=species<2.?.61:.82;
   float wind=.018*uv.y*uv.y*sin(time*1.32+root.x);
   point=root.xyz+root.w*(right*(width*position.x+wind)+up*uv.y);
   st=vec2((clamp(uv.x,.012,.988)+species)/3.,uv.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`,
    fragmentShader:
      globals +
      `
 uniform sampler2D trees;
 varying vec2 st;varying float shade;
 varying vec3 point;
 void main(){
   vec4 texel=texture2D(trees,st);
   if(texel.a<.36)discard;
   vec3 c=texel.rgb*min(1.,texel.a*1.54);
   vec3 night=c*vec3(.31,.64,.7)+vec3(.006,.038,.062);
   c=mix(night,c*vec3(.86,1.17,.86),day);
   c*=shade*(.48+st.y*.8);
   c+=eco*vec3(.015,.13,.046);
   vec3 bounce=texture2D(contact,point.xz/288.+.5).rgb;
   c+=(1.-day)*(vec3(.71,.54,.142)*bounce.g+vec3(.122,.29,.42)*bounce.b)*(1.02-st.y);
   gl_FragColor=vec4(air(c,point),1.);
 }`,
  });
  const plants = new T.Mesh(geo, material);
  plants.frustumCulled = false;
  scene.add(plants);
}

function water(scene, uniforms) {
  const pool = new T.Mesh(
    new T.CircleGeometry(9.32, 96),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
    varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        globals +
        `
    varying vec3 p;
    void main(){
     vec2 a=p.xz-vec2(2,22);
     float d=length(a);
     float sw=noise(p.xz*3.+vec2(time*.66,0.));
     float r=d+sw*.13;
     float wave=sin(r*12.-time*4.)+cos(r*6.+time*2.);
     vec3 n=normalize(vec3(sw*.13-.062,1.,wave*.054));
     vec3 eye=normalize(cameraPosition-p);
     vec3 ref=environment(reflect(-eye,n));
     vec3 c=mix(vec3(.012,.26,.346),vec3(.014,.77,.87),.29+.069*wave+.21*sw);
     c+=vec3(.09,.41,.52)*exp(-max(9.25-d,0.)*1.18);
     c+=vec3(.39,.6,.65)*exp(-abs(1.6-r)*1.7);
     c+=vec3(.1,.287,.33)*exp(-abs(6.4-r)*1.9);
     c=mix(c,ref,.13+.44*pow(1.-eye.y,3.));
     gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(2, 0.63, 22);
  scene.add(pool);
}
function spray(scene, uniforms, irrigation) {
  const geo = new T.BufferGeometry(),
    rng = random(155);
  const count = irrigation ? 1160 : 1450;
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: count }, (_, i) => [i % (irrigation ? 14 : 25), rng(), rng()]).flat(),
      3,
    ),
  );
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `
    uniform float pixels,time;
    uniform vec3 valve;
    varying float fade;
    void main(){
      float id=position.x;
      float a=id*6.283185/${irrigation ? '14.' : '24.'};
      float t=fract(time*${irrigation ? '.97' : '.56'}+position.y);
      float seed=position.z-.5;
      float h=1.+.16*sin(time*2.+a*3.);
      vec3 center=vec3(2.,.67,22.);
      float radius=mix(6.37,1.54,t)+seed*.38*t;
      if(id==24.){radius=.41*seed;h=1.91;}
      ${irrigation ? 'center=valve;radius=4.4*t; a+=time*.7;h*=.82;' : ''}
      vec3 p=center+vec3(radius*cos(a),12.*h*t*(1.-t)+.5*seed*t,radius*sin(a));
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp((.18+seed*.09)*pixels/(-v.z),1.,6.);
      fade=.42-.19*t;
    }`,
    fragmentShader: `
    varying float fade;
    void main(){gl_FragColor=vec4(.64,.91,1.,fade*(1.-smoothstep(.09,.5,length(gl_PointCoord-.5))));}`,
  });
  const obj = new T.Points(geo, material);
  obj.frustumCulled = false;
  scene.add(obj);
  return obj;
}
export function landscape(scene, k, { stamp }, lights, uniforms) {
  const rng = random(348),
    trees = [];
  function tree(x, z, height) {
    const h = height * (0.82 + 0.51 * rng());
    trees.push([x, 0.29, z, h]);
    stamp(x, z, h * 0.53, h * 0.42, 0.89);
    if (rng() < 0.24) stamp(x - 0.8, z, 3, 3, 0.38, 1);
  }
  function bollard(x, z) {
    k.cylinder(x, 0.66, z, 0.119, 0.92, 0x243447);
    k.cylinder(x, 1.16, z, 0.116, 0.15, 0xffda92, 1);
    lights.push([x, 1.24, z, 4, 0xffb453]);
    stamp(x, z, 3.65, 3.65, 0.64, 1);
  }
  function bed(x, z, w, d, count, ht) {
    const r = Math.min(3.4, w * 0.48, d * 0.48);
    k.round(x, 0.256, z, w, 0.32, d, r, 0x83949f);
    k.round(x, 0.44, z, w - 0.55, 0.17, d - 0.55, r - 0.3, 0x22634e, 2);
    k.ring(x, 0.38, z, w + 0.1, d + 0.1, r + 0.05, 0.095, 0.084, 0xffc070, 1);
    stamp(x, z, w * 0.9, d * 0.9);
    for (let i = 0; i < count; i++) {
      const a = x + (w - 2.18) * (rng() - 0.5),
        b = z + (d - 2.1) * (rng() - 0.5);
      const bySprinkler = gardens.some(({ point: [x, , z] }) => Math.hypot(x - a, z - b) < 4.1);
      tree(a, b, bySprinkler ? 1.18 : i % 4 === 2 ? ht : ht * (0.21 + 0.29 * rng()));
    }
    bollard(x - w / 2 - 0.3, z);
    bollard(x + w / 2 + 0.3, z);
  }
  for (let i = 0; i < 3; i++) {
    k.circle(2, 0.21 + i * 0.119, 22, 12.4 - i * 0.9, 1.21, 0.158, 0xb4ccdb, 3, 22);
  }
  k.cylinder(2, 0.39, 22, 9.74, 0.42, 0x164157, 0, 22);
  k.circle(2, 0.62, 22, 9.87, 0.51, 0.34, 0xcbdde1, 0, 22);
  k.circle(2, 0.734, 22, 9.97, 0.11, 0.074, 0x76e8ff, 1, 22);
  stamp(2, 22, 16, 16, 0.59, 2);
  water(scene, uniforms);
  spray(scene, uniforms, false);
  for (const {
    point: [x, , z],
  } of gardens) {
    k.cylinder(x, 0.76, z, 0.18, 0.56, 0x283746);
    k.cylinder(x, 1.074, z, 0.227, 0.063, 0x37efd4, 1);
  }
  const sprays = gardens.map(({ point }) =>
    spray(scene, { ...uniforms, valve: { value: new T.Vector3(...point) } }, true),
  );
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16,
      c = Math.cos(a),
      s = Math.sin(a);
    if (i % 4 !== 0) {
      k.box(2 + 11.84 * c, 0.69, 22 + 11.84 * s, 0.72, 0.52, 3.78, 0xbc8051, -a, 5);
      lights.push([2 + 10 * c, 1, 22 + 10 * s, 3.6, 0x32dbfa]);
    }
  }
  bed(-17, 24, 9, 26, 21, 6.6);
  bed(-25, 4, 4, 6, 4, 4);
  bed(20, 22, 8.5, 26, 17, 7.3);
  bed(34, 39, 31, 8, 25, 7.4);
  bed(-43, 40, 34, 9, 25, 8);
  bed(-71, 20, 7, 43, 25, 9.4);
  bed(-71, -23, 7, 34, 23, 9.4);
  bed(-51, -20, 21, 31, 29, 9);
  bed(68, -18, 12, 38, 39, 8.6);
  bed(70, 24, 7, 32, 14, 7);
  for (const x of [-44, 0, 44]) bed(x, -40, 36, 10, 21, 8);
  for (const a of [-1, 1]) {
    if (a === 1) bed(2 + a * 14, 0, 6, 9, 7, 4);
    for (let i = 0; i < 5; i++) bollard(2 + a * 5, 35 + i * 2.5);
  }
  for (const x of [-60, -30, 0, 30, 60])
    for (const z of [-65, 65]) {
      for (let i = -2; i <= 2; i++) tree(x + i * 5.9, z + rng() * 1.9, 9.1);
    }
  for (let i = -7; i <= 7; i++) for (const s of [-1, 1]) tree(96 * s + rng(), i * 7, 9);
  canopy(scene, uniforms, trees);
  return sprays;
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  metal,
  lathe,
  mount,
  shape,
  join,
  seed,
  tau,
} from '../../shared/prism/objects.js';
import { land, atmosphere, bed } from './forest.js';
export function plants(ctx, u) {
  const rand = seed(49);
  const blades = [];
  for (let i = 0; i < 11; i++) {
    const a = (tau * i) / 11 + 0.16 * rand();
    const l = 0.339 + 0.447 * rand(),
      k = 0.25 + 0.37 * rand();
    blades.push(
      shape(2, 9, (x, t) => {
        const lean = l * (1 - (1 - t) ** 1.31),
          w = (x - 0.5) * Math.sin(Math.PI * t) * 0.085;
        return [
          lean * Math.cos(a) - w * Math.sin(a),
          k * t * 1.7 - 0.72 * t * t + 0.027 * (1 - Math.abs(2 * x - 1)),
          lean * Math.sin(a) + w * Math.cos(a),
        ];
      }),
    );
  }
  const bush = join(blades);
  const herb = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `
   uniform float t,breeze;varying vec3 w;varying vec2 v;
   void main(){v=uv;
   w=(instanceMatrix*vec4(position,1.)).xyz;
   w.x+=v.y*.047*sin(1.5*t+2.*w.z+.4*w.x)*breeze*.32;
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:
      atmosphere +
      `varying vec3 w;varying vec2 v;
   void main(){
     vec3 N=normalize(cross(dFdx(w),dFdy(w)));
     vec3 leaf=change(mix(vec3(.015,.063,.011),vec3(.31,.54,.052),v.y),v.x*.5+v.y*.47);
     leaf*=1.+.26*cos(v.y*68.+abs(v.x-.5)*7.);
     leaf+=vec3(.196,.25,.053)*exp(-abs(v.x-.5)*31.);
     leaf=mix(leaf,vec3(.54,.69,.71),frost*.84);
     gl_FragColor=vec4(shade(w,N,leaf),1.);
   }`,
  });
  const b = ctx.fabric.batch(ctx.scene, false);
  for (let i = 0; i < (ctx.cheap ? 186 : 399); i++) {
    const z = rand() * 23 - 14,
      x = bed(z) + (1.71 + rand() ** 1.87 * 9) * (i % 2 ? -1 : 1);
    const s = 0.43 + rand() * 0.96;
    b.custom(bush, x, land(x, z) - 0.04, z, s, s, s, herb, 0, rand() * tau, 0);
  }
  const grove = mount(ctx.scene);
  const ivory = metal(0xe6c58c, 0.08, 0.6),
    gold = metal(0xb1430e, 0.07, 0.38);
  const x0 = bed(3.6) - 2.138;
  for (let j = 0; j < 16; j++) {
    const x = x0 + rand() * 0.8 - 0.4,
      z = 3.6 + rand() * 0.69 - 0.345;
    const y = land(x, z) + 0.073,
      r = 0.044 + rand() * 0.093;
    const g = mount(grove, x, y, z);
    g.rotation.z = 0.52 * (rand() - 0.5);
    g.scale.setScalar(r);
    mesh(
      g,
      lathe(
        [
          [0.41, -1.62],
          [0.36, -0.31],
          [0.237, 0.65],
          [0.25, 1],
          [0.17, 1.6],
        ],
        16,
      ),
      ivory,
    );
    mesh(
      g,
      lathe(
        [
          [0.18, 1.12],
          [0.59, 1.23],
          [0.93, 1.17],
          [0.99, 1.21],
          [0.82, 1.56],
          [0.5, 1.77],
          [0.2, 1.84],
          [0.001, 1.82],
        ],
        30,
      ),
      gold,
    );
    for (let k = 0; k < 6; k++) {
      const a = (tau * k) / 6;
      b.ball(
        x + (0.48 * Math.sin(a) - 0.73 * g.rotation.z) * r,
        y + 1.775 * r,
        z + 0.48 * r * Math.cos(a),
        r * 0.065,
        r * 0.048,
        r * 0.063,
        0xffe1a1,
        6,
      );
    }
  }
  b.flush();
  return [x0, land(x0, 3.6) + 0.23, 3.6];
}
export function motes(ctx, u) {
  const r = seed(3);
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(Float32Array.from({ length: 3 * 3140 }, r), 3),
  );
  const p = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { ...u, H: ctx.pixels },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float t,H,breeze,wet,night,frost;varying float a;varying vec3 hue;varying float line;
 void main(){
    vec3 p=position;line=wet*(1.-frost);
    vec3 w=vec3(26.*p.x-13.,fract(p.y-t*mix(.061,.65,line))*16.,p.z*36.-24.);
    if(frost<.4&&wet<.4){
     w.y=sin(t*.81+p.y*17.)*.38+p.y*4.5+.32;
     w.x+=sin(p.y*61.+t*.42)*.83;
     w.z+=sin(t*.64+p.x*65.)*.86;
    }else w.x+=.87*breeze*fract(t*.064+p.y)+sin(w.y*.55+p.x*37.)*.41;
    vec4 v=modelViewMatrix*vec4(w,1.);
    float fly=night*(1.-wet)*(1.-frost);float fade=pow(.5+.5*cos(p.x*71.+t*3.17),3.);
    a=mix(.23,1.27*fade*step(.58,p.x+p.y*.9),fly)*smoothstep(.3,2.8,-v.z);
    hue=mix(vec3(.98,1.,1.18),vec3(.84,1.,.19),fly);
    gl_Position=projectionMatrix*v;gl_PointSize=clamp((.016+.16*fly+.129*line+.033*frost)*H/max(1.,-v.z),1.,62.);
 }`,
      fragmentShader: `varying float a,line;varying vec3 hue;
 void main(){vec2 p=gl_PointCoord-.5;p.x=(p.x-.18*p.y*line)*(1.+16.*line);
   float d=dot(p,p);gl_FragColor=vec4(hue,a*(.28*exp(-19.*d)+2.2*exp(-358.*d)));}`,
    }),
  );
  p.frustumCulled = false;
  ctx.scene.add(p);
}
export function shafts(ctx, u) {
  const r = seed(620);
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;uniform vec3 L;
   void main(){v=uv;vec3 pt=(instanceMatrix*vec4(position,1.)).xyz+L*uv.y*20.;
    gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,
    fragmentShader: `varying vec2 v;uniform float wet,night,sun;
   void main(){float x=2.*abs(v.x-.5),alpha=exp(-x*x*6.1)*sin(v.y*3.14159);
   gl_FragColor=vec4(mix(vec3(1.,.69,.28),vec3(.914,1.,.926),sun),alpha*(1.-night)*(1.-wet)*.144);}`,
  });
  const b = ctx.fabric.batch(ctx.scene, false);
  const g = new T.PlaneGeometry(1, 1);
  g.translate(0, 0.5, 0);
  for (let k = 0; k < 63; k++)
    b.custom(
      g,
      r() * 18 - 12,
      -1,
      r() * 16 - 12,
      0.32 + r() ** 1.71 * 2.62,
      2,
      1,
      mat,
      0,
      r() * 1.61 - 0.76,
      0,
    );
  b.flush().forEach((obj) => (obj.frustumCulled = false));
}

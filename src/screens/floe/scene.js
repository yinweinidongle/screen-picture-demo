/* SPDX-License-Identifier: MIT */
import {
  T,
  sceneQuad,
  mesh,
  noise,
  uniforms,
  put,
  seed,
  lit,
  mount,
  V,
} from '../../shared/prism/objects.js';
import { ocean } from '../../shared/voyage/sea.js';
import { field } from './crystal.js';
import { research } from './vessel.js';

function sky(ctx, u) {
  sceneQuad(
    ctx.scene,
    noise +
      `uniform float time,day,below,aurora;uniform vec3 sunVec;
 void main(){
   vec3 D=normalize(ray);
   float h=max(.001,D.y);
   if(below>.5){
     vec2 sea=D.xz/(.26+h)+cameraPosition.xz*.032;
     float wave=fb2(sea*vec2(11.,19.)+vec2(time*.27,0.));
     float caustic=smoothstep(.34,.93,wave);
     vec3 water=mix(vec3(.001,.006,.019),vec3(.008,.121,.215),sqrt(h));
     water+=h*vec3(.17,.37,.386)*caustic;
     gl_FragColor=vec4(water,1.);return;
   }
   vec3 background=mix(vec3(.003,.01,.032),vec3(.027,.098,.203),exp(-h*6.));
   vec2 pos=normalize(D.xz);
   vec3 c=D*588.;float star=hash31(floor(c));
   background+=max(.0,star- .9983)*474.*(1.-smoothstep(.05,.52,length(fract(c)-.5)))*(1.-day);
   float elev=asin(h);
   vec3 color=vec3(0.);
   for(int i=0;i<9;i++){
      float j=float(i)*.125;
      vec2 az=pos+vec2(.32,-.14)*j;
      float arc=sin(az.x*5.22+az.y*3.+.24*sin(.14*time)+.56*j);
      float bend=.128*arc+.031*sin(az.x*12.+az.y*2.-j+arc+.12*time);
      float diff=elev-(.139+.076*j+bend);
      float k=exp(-abs(diff)*mix(8.,88.,step(diff,.0)));
      float detail=fb2(az*vec2(74.,14.)+vec2(.38*time,arc*4.9));
      float glow=.66+.34*sin(az.x*176.+detail*8.);
      color+=k*pow(detail,1.66)*glow*(.73+.3*sin(13.*az.y-j));
   }
   color*=mix(vec3(.005,.497,.28),vec3(.168,.051,.425),smoothstep(.213,.389,elev+pos.x*.08));
   background+=aurora*color;
   float d=max(.0,dot(D,sunVec));
   vec3 bright=mix(vec3(.076,.235,.435),vec3(1.,.57,.39),exp(-h*6.53));
   bright+=vec3(1.,.55,.26)*(1.2*pow(d,17.)+9.*pow(d,1800.));
   vec3 C=mix(background,bright,day);
   gl_FragColor=vec4(C,1.);
 }`,
    u,
  );
}
function spray(ctx, u) {
  const rnd = seed(58),
    n = 1536,
    g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, rnd), 3),
  );
  const p = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { ...u, H: ctx.pixels },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float elapsed,H,below,time;varying float a;
 void main(){
   vec3 p=position;
   if(below>.5){
     p=(p-.5)*vec3(82.,56.,58.)+vec3(.0,-11.,23.);
     p.y+=sin(time*.44+p.x);a=.58*smoothstep(1.,8.,distance(cameraPosition,p));
   }else{
     float k=clamp((elapsed-11.91-.8*p.z)*.43,.0,1.);
     a=1.1*smoothstep(.0,.07,k)*(1.-smoothstep(.46,1.,k));
     p=vec3(1.+(p.x-.5)*(12.+16.*k),k*(1.-k)*(2.+24.*p.y),11.+k*(p.z*16.-1.));
   }
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(H*projectionMatrix[1][1]*(.015+.039*position.z)/max(1.,-mv.z),1.,18.);
 }`,
      fragmentShader: `varying float a;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(.54,.86,1.,a*exp(-14.*dot(d,d)));}`,
    }),
  );
  p.frustumCulled = false;
  ctx.scene.add(p);
}
export function create(ctx) {
  const { scene } = ctx;
  const u = uniforms({
    day: 0,
    dark: 0.94,
    aurora: 1,
    time: 0,
    elapsed: 0,
    sunVec: V([-0.04, 0.177, -0.998]).normalize(),
    below: 0,
  });
  sky(ctx, u);
  const ice = field(ctx, u);
  const ship = research(ctx);
  const sea = ocean(
    ctx,
    { uniforms: u },
    { roughness: 0.214, reflection: [0.074, 0.152, 0.51, 0.21] },
  );
  const ceiling = mesh(
    scene,
    new T.PlaneGeometry(380, 380),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `varying vec2 q;uniform float time;
    void main(){
     float v=fb2(q*vec2(.66,.25)+vec2(.19*time,.3));
     float caustic=smoothstep(.5,.65,1.-abs(v-.56)*4.);
     float a=smoothstep(.1,.4,v);
     gl_FragColor=vec4(vec3(.005,.112,.161)+vec3(.1,.34,.39)*(caustic*.28+v),.68+.29*a);
    }`,
    }),
    0,
    0,
    0,
    false,
  );
  ceiling.rotation.x = -Math.PI / 2;
  const hemi = new T.HemisphereLight(0xc3f4ff, 0x4a7185, 2.07);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffdbaf, 2.27);
  sun.position.set(-12, 21, 16);
  scene.add(sun);
  const probe = mount(scene);
  const b = ctx.fabric.batch(probe, false);
  b.disc(0, 0, 0, 0.056, 1, lit(0xffcd6c, 2));
  b.flush();
  spray(ctx, u);
  let spot = V([-10, 0, 16.7]);
  Object.assign(ctx.settings, {
    bloom: 0.24,
    exposure: 1.03,
    threshold: 0.93,
    ao: 1,
    vignette: 0.79,
  });
  return {
    camera(s, m, aspect) {
      const a = 0.052 * Math.sin(s.t * 0.1);
      const at = ship(s.t);
      // Leave space for the ship and its wake on a narrow phone screen.
      const target = aspect < 0.91 ? at.x * 0.69 : -1.7;
      return [
        [target, 3.97, 0, 0.14 + a, 0.073, 48.6, 40],
        [m.x * 0.66, -11, 0, 0.14 + a, -0.063, 58, 51],
        [1, 2.4, 10, 0.29 + a, 0.13, 23.6, 48],
        [at.x, 1.32, at.z, -0.57 + a, 0.168, 11.2, 36],
        [0, 0, 0, 0.06 + a, 1.31, 54, 47],
      ][s.view];
    },
    dissolve: (a, b) => a === 1 || b === 1,
    limits: (s) => (s.view === 1 ? [-0.88, 0.1] : [0.012, 1.49]),
    clip: () => [0.08, 744],
    fit: (s, m, a) => (s.compact ? Math.max(0.97, Math.min(1.7, 0.73 / a)) : 1),
    resize: sea.resize,
    dispose: sea.dispose,
    frame(s, m) {
      const below = s.view === 1;
      spot = ship(s.t);
      ice(m, s.t);
      sea.object.visible = !below;
      ceiling.visible = below;
      sea.sea.value = 0.046 + (0.28 * s.swell) / 100;
      sea.wake.set(spot.x - 2.76, spot.z + 1.16, 0.912, -0.413);
      put(u, {
        day: s.day,
        dark: 0.94 - 0.91 * s.day,
        aurora: s.aurora / 100,
        time: s.t,
        below: +below,
        elapsed: m.t,
      });
      probe.visible = below || s.view === 4;
      probe.position.set(m.x, -m.total * 0.34, 10.14);
      probe.scale.y = m.total;
    },
    labels(s, m) {
      if (s.view === 1 || s.view === 4)
        return [
          {
            id: 'core',
            name: 'P' + String(s.probe + 1).padStart(2, '0') + ' · ' + m.total.toFixed(1) + ' m',
            sub: '冰芯测点',
            at: [m.x, -m.depth * 0.34, 10.28],
            cmd: 'next',
          },
        ];
      if (s.view === 2)
        return [
          {
            id: 'first',
            at: [1, 1.6, 10 + m.wave.away],
            name: m.status,
            sub: '重新回放',
            cmd: 'calve',
          },
        ];
      return [];
    },
  };
}

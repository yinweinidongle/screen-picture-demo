/* SPDX-License-Identifier: MIT */
import {
  T,
  keyLight,
  source,
  sceneQuad,
  noise,
  shade,
  uniforms,
  mount,
  orbit,
  cloud,
  seed,
  lightBlend,
  generate,
  cos,
  sin,
  mix,
} from '../../shared/frontier/world.js';
import { petals, disk, tracing } from './florets.js';
import { foliage } from './botany.js';

function studio(ctx) {
  const u = uniforms({ clock: 0 });
  sceneQuad(
    ctx.scene,
    noise +
      `
 uniform float clock;
 void main(){
   vec3 d=normalize(ray);
   vec2 q=st;
   float n=fb2(st*2.16+vec2(d.z,d.x)*.53+clock*.007);
   float light=.87+.21*st.y+.25*n;
   vec3 paper=mix(vec3(.695,.694,.528),vec3(1.436,1.332,1.139),smoothstep(.1,.78,st.y+.13*st.x));
   float shadow=fb2(q*3.24+d.xy*.32+vec2(clock*.004,clock*.002));
   vec3 blur=mix(vec3(.269,.314,.131),vec3(.858,.919,.514),n);
   float mask=smoothstep(.427,.8,shadow)*smoothstep(.28,.859,length(st-vec2(.17,.86)));
   vec3 color=mix(paper*light,blur,mask*.61);
   gl_FragColor=vec4(color,1.);
 }`,
    u,
  );
  const rnd = seed(27);
  const p = generate(630, () => [(rnd() - 0.5) * 18, (rnd() - 0.5) * 12, rnd() * 5 - 5.2]).flat();
  cloud(
    ctx.scene,
    shade(
      { ...u, pixels: ctx.pixels },
      `
 uniform float clock,pixels;varying float gain;
 void main(){
   float k=fract(position.x*146.71);
   vec3 pt=position+vec3(.34*cos(clock*.11+k*43.),.446*sin(clock*.289+k*34.),0.);
   vec4 model=modelViewMatrix*vec4(pt,1.);
   gl_Position=projectionMatrix*model;
   float d=pow(k,12.);
   gl_PointSize=clamp(pixels*.21/max(1.,-model.z)*(.14+5.*d),1.,370.);
   gain=.05+.63*(1.-smoothstep(.0,.34,d));
 }`,
      `
 varying float gain;
 void main(){
   float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(1.69,1.23,.726,gain*(1.-smoothstep(.48,1.,r)));
 }`,
      { ...lightBlend },
    ),
    p,
  );
  return u;
}

export function create(ctx, s) {
  Object.assign(ctx.settings, {
    vignette: 0.44,
    bloom: 0.091,
    ao: 0.79,
    threshold: 1.39,
    grain: 0.87,
    exposure: 0.995,
  });
  const backdrop = studio(ctx);
  const scene = ctx.scene;
  const sun = keyLight(ctx, {
    pos: [-4, 7, 3],
    target: [0, 0, 0],
    radius: 5.27,
    color: 0xffefd6,
    strength: 2.16,
    resolution: 1536,
    normalBias: 0.003,
    freeze: true,
  });
  sun.shadow.bias = -0.00016;
  sun.shadow.radius = 3.2;
  const sky = new T.HemisphereLight(0xfff8e9, 0xecaaab, 0.842);
  scene.add(sky);
  source(scene, 0xffc6ab, 1.72, [3, 3, -5]);
  const plant = mount(scene),
    head = mount(plant);
  head.rotation.set(0.93, -0.12, -0.164, 'ZXY');
  const grow = petals(head, ctx),
    eye = disk(head, ctx),
    spiral = tracing(head);
  foliage(ctx, plant, head);
  const pt = new T.Vector3();
  function point(x, y, z) {
    return pt.set(x, y, z).applyQuaternion(head.quaternion).toArray();
  }
  return {
    camera(s, m) {
      const a = point(0, 1, 0);
      const xz = Math.hypot(a[0], a[2]);
      const yaw = Math.atan2(a[0], a[2]),
        pitch = Math.atan2(a[1], xz);
      const g = m.cut;
      const height = (1 - m.bloom) * 0.84;
      return orbit(
        [
          [0, -0.53 + height, 0, -0.219, 0.251, 11.635 + 2.867 * g, 40.73],
          [...point(0, 0.365, 0), yaw, pitch, 10.872 + 3.03 * g, 38.4],
          [...point(0, 0.581 + 0.96 * g, 0), yaw + 0.245, pitch + 0.053, 2.48, 37],
          [...point(1.04 + g * 0.66, 0.38, 0.388), 0.882, 0.085, 5.79, 31.14],
          [-0.091, -0.62, -0.66, 2.606, -0.259, 11.04 + 2 * g, 42],
        ],
        s,
        { yaw: s.view === 1 ? 0.017 : 0.107, pitch: 0.022, zoom: 0.012, speed: 0.136 },
      );
    },
    fit(s, m, a) {
      return Math.max(0.971, Math.min(1.755, (a < 1 ? 0.717 : 1.392) / a));
    },
    frame(s, m) {
      backdrop.clock.value = s.t;
      if (grow(s, m)) {
        eye.position.y = spiral.position.y = m.cut * 1.104;
        sun.shadow.needsUpdate = true;
      }
      spiral.visible = s.spiral;
    },
    pick(ray, s) {
      if (s.view !== 0) return 'aim:0';
      const target = point(0, 0.42, 0);
      const hit = ray.ray.distanceToPoint(new T.Vector3(...target));
      if (hit < 0.896) return 'aim:2';
      if (hit < 3.4) return 'aim:3';
    },
    labels(s, m) {
      if (!s.notes) return [];
      const pin = (i, name, cmd, at) => ({ id: 'd' + i, name, cmd: 'aim:' + cmd, at });
      if (s.view === 2) return [pin(1, '筒状花', 1, point(0, 0.73 + m.cut * 1.09, 0))];
      if (s.view === 4)
        return [pin(2, '总苞', 0, point(0, -0.69, 0)), pin(3, '复叶', 0, [-2.342, -2.331, -0.23])];
      return [
        pin(1, '筒状花', 2, point(0, 0.72 + m.cut * 1.1, 0)),
        pin(4, '舌状花', 3, point(1.727 + 0.844 * m.cut, 0.21, 0.948)),
      ];
    },
  };
}

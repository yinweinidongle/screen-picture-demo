/* SPDX-License-Identifier: MIT */
import {
  join,
  T,
  tau,
  cos,
  sin,
  seed,
  shape,
  mesh,
  shade,
  pass,
  coords,
  noise,
  uniforms,
  put,
  moteField,
  pose,
  samples,
  trace,
  lit,
  spine,
  mount,
  lightBlend,
} from '../../shared/frontier/world.js';
export const axis = (t) => [3 * sin(10 * t), 2.4 * cos(8 * t) - t, 24 - 48 * t];
function wall(t, a) {
  const p = axis(t),
    r =
      5.9 +
      1.32 * sin(24 * t) +
      0.5 * sin(9 * a + 55 * t) +
      0.39 * cos(21 * a - 36 * t) +
      0.19 * sin(37 * a + 234 * t);
  return [p[0] + r * cos(a), p[1] + r * 0.91 * sin(a), p[2]];
}
export function create(ctx) {
  const { scene } = ctx,
    rng = seed(302),
    cave = mount(scene),
    map = mount(scene),
    route = samples(94, axis);
  Object.assign(ctx.settings, { bloom: 0.4, threshold: 0.38, ao: 0.52, vignette: 1.2 });
  scene.background = new T.Color(0x041623);
  const u = uniforms({ moment: 0, lamp: 1, eye: new T.Vector3(), forward: new T.Vector3() });
  const rock = shade(
    u,
    pass,
    coords +
      noise +
      `uniform float moment,lamp;uniform vec3 eye,forward;
 void main(){vec3 p=worldPoint;
 vec3 v=p-eye;float z=length(v);float l=smoothstep(.74,.99,dot(normalize(v),forward))*lamp;
 float stripe=fbm(p*1.37+vec3(0.,sin(p.x*2.)+.1*p.z,0.));
 float f=pow(abs(sin(7.*stripe+3.*p.y)),.4);
 float c=pow(1.-abs(2.*n3(vec3(p.xz*2.+stripe,p.y*.35+moment*.43))-1.),9.);
 float a=.18+.88*abs(dot(normalEye,normalize(vec3(.32,1.,.22))));
 float shaft=pow(max(0.,cos(.34*p.z-.2*p.x)),7.);
 vec3 mineral=mix(vec3(.027,.037,.045),vec3(.35,.46,.39),stripe*f);
 vec3 col=mineral*(vec3(.17,.84,.88)*(.1+shaft*2.8+c*1.55)+l*1.8)*a;
 col+=vec3(.02,.84,1.)*shaft*pow(smoothstep(.0,7.,p.y),5.);
 float fog=1.-exp(-z*.095);
 gl_FragColor=vec4(mix(col,vec3(.004,.098,.16)*(.39+shaft*.68+l*.34),fog),1.);}`,
    { side: T.DoubleSide },
  );
  mesh(
    cave,
    shape(128, 380, (a, t) => wall(t * 1.44 - 0.22, a * tau)),
    rock,
  );
  const spikes = [];
  for (let j = 0; j < 480; j++) {
    const t = rng() * 1.25 - 0.12,
      a = (j % 2 ? 1 : -1) * 1.57 + (rng() - 0.5) * 2.16,
      p = wall(t, a),
      r = 0.14 + rng() ** 2 * 0.61,
      h = 0.21 + r * 4.42;
    spikes.push(
      shape(8, 6, (s, q) => [
        p[0] + r * cos(tau * s) * (1.04 - q) * (0.67 + rng()),
        p[1] - Math.sign(a) * (h * q - 0.35),
        p[2] + r * sin(tau * s) * (1.04 - q) * (0.67 + rng()),
      ]),
    );
  }
  mesh(cave, join(spikes), rock);
  const rays = shade(
    u,
    pass,
    coords +
      `uniform float moment;void main(){float x=st.x+.035*st.y+.005*sin(moment);
 float a=sin(st.x*3.14159)*sin(st.y*3.14159);
 gl_FragColor=vec4(vec3(.027,.52,.64)*a*pow(st.y,1.2)*(.33+.32*pow(abs(sin(72.*x+sin(x*13.))),8.)),1.);}`,
    { ...lightBlend, side: T.DoubleSide },
  );
  for (let i = -1; i <= 1; i++) {
    let q = mesh(
      cave,
      new T.PlaneGeometry(6, 12),
      rays,
      axis((24 - i * 14 - 4) / 48)[0],
      0.3,
      i * 14 + 4,
    );
    q.rotation.z = 0.41;
  }
  const dust = moteField(ctx, 3100, [7, 6, 32], 0xafffff, 0.058, 1.1, cave);
  const tube = mesh(
    map,
    spine(route, 138, 18, (t) => 3.8 + 1.2 * sin(24 * t)),
    new T.MeshBasicMaterial({ color: 0x55dacd, transparent: true, opacity: 0.22, wireframe: true }),
  );
  trace(map, route, 0x91fffe);
  const pin = mesh(map, new T.SphereGeometry(0.86), lit(0xff8b25, 3));
  return {
    fit: () => 1,
    limits: (s) => (s.view === 4 ? [-1.4, 1.55] : [-0.8, 0.8]),
    dissolve: () => true,
    camera(s, m, aspect) {
      if (s.view === 4) return [0, 0, 0, 1.03, 0.64, aspect < 1 ? 96 : 58, 55];
      const t = s.chain / 100,
        eye = axis(t),
        look = axis(t + (s.view === 3 ? -0.096 : 0.09));
      eye[0] += 0.22 * sin(s.t * 0.42);
      eye[1] += 0.13 * cos(s.t * 0.58);
      if (s.view === 0) look[1] += 1.2;
      if (s.view === 2) look[0] += 2.7;
      return pose(eye, look, 74);
    },
    frame(s) {
      map.visible = s.view === 4;
      cave.visible = !map.visible;
      pin.position.set(...axis(s.chain / 100));
      dust(s.t);
      u.eye.value.copy(ctx.cam.position);
      ctx.cam.getWorldDirection(u.forward.value);
      put(u, { lamp: s.lamp / 67, moment: s.t });
    },
  };
}

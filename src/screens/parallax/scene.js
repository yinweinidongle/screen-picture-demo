/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  cos,
  sin,
  seed,
  sceneQuad,
  noise,
  generate,
  shade,
  lightBlend,
  cloud,
  uniforms,
  segments3,
  orbit,
  mesh,
  lit,
} from '../../shared/frontier/world.js';
import { catalog, position, links } from './stars.js';
export function create(ctx) {
  const { scene } = ctx,
    rng = seed(8902),
    u = uniforms({ moment: 0 });
  u.pixels = ctx.pixels;
  Object.assign(ctx.settings, { bloom: 0.51, threshold: 0.35, vignette: 1.26, ao: 0 });
  sceneQuad(
    scene,
    noise +
      `
 void main(){
 vec3 v=normalize(ray);vec2 p=vec2(atan(v.x,-v.z),asin(v.y));
 p*=mat2(.89,-.45,.45,.89);
 float f=fb2(3.*p+vec2(0.,9.));
 float g=fb2(7.*p+f*2.);
 float h=fb2(19.*p+.7*g);
 float band=exp(-abs(p.y+f*.27-.16)*7.);
 float veil=pow(max(.0,g*.75+h*.55-.28),2.);
 vec3 gas=mix(vec3(.065,.28,.62),vec3(.62,.094,.27),smoothstep(-.34,.17,p.x+g*.35-.2));
 vec3 col=vec3(.0012,.0021,.009)+gas*veil*band*1.03+vec3(.12,.14,.21)*pow(f,4.)*band;
 gl_FragColor=vec4(col,1.);
 }`,
  );
  const sky = generate(34000, () => {
    const a = tau * rng(),
      y = (rng() - 0.5) * (rng() < 0.72 ? 0.32 : 1.91),
      r = 45 + rng() * 68;
    return [sin(a) * r, y * r - sin(a) * r * 0.48, cos(a) * r];
  }).flat();
  const dust = shade(
    u,
    `uniform float pixels,moment;varying float a;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
 float k=fract(float(gl_VertexID)*.7861);a=.32+.35*sin(moment*1.4+float(gl_VertexID))+.64*k;
 gl_PointSize=clamp(pixels*(.0018+.004*pow(k,19.)),1.,8.);
 }`,
    `varying float a;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(vec3(.59,.76,1.)*a*exp(-24.*dot(d,d)),1.);}`,
    lightBlend,
  );
  cloud(scene, dust, sky);
  const mat = shade(
    u,
    `uniform float pixels,moment;varying float gold;
 void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(pixels*1.44/gl_Position.w,32.,215.);gold=float(gl_VertexID==0);}`,
    `varying float gold;void main(){vec2 d=abs(gl_PointCoord-.5)*2.;float r=length(d);
 float s=9.*exp(-170.*r*r)+.69*exp(-6.*r)+1.4*exp(-55.*min(d.x,d.y)-5.*r);
 gl_FragColor=vec4(mix(vec3(.38,.69,1.),vec3(1.,.58,.19),gold)*s,1.);
 }`,
    lightBlend,
  );
  const stars = cloud(scene, mat, new Float32Array(21)),
    segments = links.map((seg) =>
      segments3(
        scene,
        seg.map(() => [
          [0, 0, 0],
          [0, 0, 0],
        ]),
        0x75cbff,
        0.74,
      ),
    );
  segments.forEach((x) => (x.frustumCulled = false));
  const ring = mesh(scene, new T.RingGeometry(1, 1.035, 64), lit(0xffde90, 1.47));
  const point = (s, i) => position(s.sky, i, s.epoch);
  return {
    camera(s) {
      return orbit(
        [
          [0, 0, 0, 0, 0, 12, 40],
          [0, 0, 0, 1.45, 0.21, s.sky ? 19 : 13, 43],
          [...point(s, s.star), 0.58, 0.31, 3.4, 42],
          [0, 0, 0, -0.83, 0.49, 24, 41],
          [0, 0, 0, 0.18, 1.5, s.sky ? 22 : 14, 42],
        ],
        s,
        { yaw: s.view ? 0.15 : 0, pitch: 0, zoom: 0 },
      );
    },
    frame(s) {
      u.moment.value = s.t;
      const attr = stars.geometry.attributes.position;
      for (let i = 0; i < 7; i++) attr.setXYZ(i, ...point(s, i));
      attr.needsUpdate = true;
      segments.forEach((g, k) => {
        g.visible = s.sky === k;
        if (!g.visible) return;
        g.visible = s.lines;
        const a = g.geometry.attributes.position;
        links[k].flat().forEach((i, j) => a.setXYZ(j, ...point(s, i)));
        a.needsUpdate = true;
      });
      ring.position.set(...point(s, s.star));
      ring.quaternion.copy(ctx.cam.quaternion);
      ring.scale.setScalar(
        0.017 * ring.position.distanceTo(ctx.cam.position) * (1 + 0.09 * sin(s.t * 2)),
      );
    },
    labels(s) {
      return catalog[s.sky].map(([name, en, d], i) => ({
        id: 'star' + i,
        name,
        at: point(s, i),
        sub: d + ' ly',
        cmd: 'star:' + i,
        offset: -11,
      }));
    },
  };
}

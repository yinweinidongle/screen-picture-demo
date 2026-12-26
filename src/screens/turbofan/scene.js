/* SPDX-License-Identifier: MIT */
import {
  T,
  sceneQuad,
  orbit,
  sin,
  cos,
  lightBlend,
  shade,
  uniforms,
  mesh,
  shape,
  mix,
} from '../../shared/frontier/world.js';
import { assemble, offsets } from './engine.js';

function airflow(ctx) {
  const u = uniforms({ clock: 0, strength: 1, gap: 0 });
  const g = shape(104, ctx.cheap ? 88 : 151, (u, v, i, j) => {
    const n = Math.floor(j / 3);
    const side = [-1, 1, 1][j % 3];

    return [u, n, side * (j % 3 === 2 ? 2 : 1)];
  });
  // Independent strips with degenerate spacer rows (discarded at the fragment).
  const idx = [];
  for (let j = 0; j < g.attributes.position.count / 105 - 1; j += 3)
    for (let i = 0; i < 104; i++) {
      const a = j * 105 + i;
      idx.push(a, a + 1, a + 105, a + 1, a + 106, a + 105);
    }
  g.setIndex(idx);
  const mat = shade(
    u,
    `
 uniform float clock,strength,gap;
 varying float edge,alpha,heat,head;
 void main(){
   float u=position.x,n=position.y;
   edge=position.z;
   float core=1.-step(.5,mod(n,3.));
   float z=mix(5.5,-7.,u);
   float r=mix(1.34+.479*(.5+.5*cos(n*140.3)),.735+.106*sin(n*61.),core);
   r+=.156*smoothstep(2.11,4.,z);
   r+=.431*(1.-smoothstep(-3.,1.04,z))*(1.-core);
   r-=(1.-smoothstep(-5.7,-3.31,z))*.33*core;
   float a=fract(n*.618034)*2.29-.76+.143*sin(3.7*u+n)+.138*(1.-smoothstep(1.9,2.64,z));
   heat=core*(1.-smoothstep(-1.1,-.49,z));
   vec3 p=vec3(r*cos(a),r*sin(a),z+gap*mix(2.55,-2.32,smoothstep(.19,.75,u)));
   vec4 pt=modelViewMatrix*vec4(p,1.);
   pt.y+=edge*.015;
   gl_Position=projectionMatrix*pt;
   float t=fract(u*2.54-clock*(.53+.29*core)+n*.3985);
   head=pow(t,7.);
   alpha=(.54+.46*strength)*smoothstep(0.,.095,u)*(1.-smoothstep(.82,1.,u));
   alpha*=.36+.64*core+.19*cos(n);
 }`,
    `
 varying float edge,alpha,heat,head;
 void main(){
  vec3 col=mix(vec3(.035,.666,1.15),vec3(2.7,.49,.049),heat);
  gl_FragColor=vec4(col,(.085+head*.78)*alpha*(1.-edge*edge));
 }`,
    { ...lightBlend, side: T.DoubleSide },
  );
  const jet = mesh(ctx.scene, g, mat);
  jet.frustumCulled = false;
  return { jet, u };
}
export function create(ctx, s) {
  Object.assign(ctx.settings, {
    bloom: 0.185,
    threshold: 0.97,
    ao: 1.15,
    exposure: 0.89,
    grain: 0.62,
    vignette: 0.85,
  });
  sceneQuad(
    ctx.scene,
    `
 void main(){
   vec2 a=st-vec2(.5,.593);
   float k=exp(-dot(a*a,vec2(6.1,7.99)));
   vec3 c=mix(vec3(.005,.012,.022),vec3(.078,.124,.161),k);
   float shadow=exp(-dot((a+vec2(.045,.271))*(a+vec2(.045,.271)),vec2(16.,216.)));
   c*=1.-shadow*.83;
   c+=vec3(.023,.021,.016)*max(0.,1.-2.*length(st-vec2(.25,.75)));
   vec2 u=gl_FragCoord.xy/57.;
   vec2 d=abs(fract(u-.5)-.5)/fwidth(u);
   c+=vec3(.004,.007,.009)*(1.-smoothstep(.22,1.,min(d.x,d.y)));
   c+=vec3(.019)*step(max(d.x,d.y),2.)*step(min(d.x,d.y),.62);
   gl_FragColor=vec4(c,1.);
 }`,
  );
  const heat = uniforms({ power: 0.7, z: -1.13, clock: 0 }),
    engine = assemble(ctx, heat),
    wind = airflow(ctx);
  const part = (i, z, g) => z + offsets[i] * g;
  const { groups, low, high, close, rims } = engine;
  let gap = 0;
  return {
    camera(s, m, a) {
      const g = m.gap;
      return orbit(
        [
          [
            0,
            -0.38,
            0.31,
            a < 0.84 ? 0.685 : 0.874,
            a < 0.84 ? 0.517 : 0.211,
            15.87 + 3.69 * g,
            31.5,
          ],
          [0, 0, part(0, 2.81, g), 0.213, 0.056, 8.93, 41],
          [0, 0.19, part(2, 0.37, g), 1.807, 0.27, 6.41 + 1.1 * g, 32],
          [0.01, 0.018, part(3, -1.12, g), 1.33, 0.294, 5.68 + g, 32],
          [0.015, 0, part(5, -3.362, g), 2.591, 0.168, 7.78, 35],
        ],
        s,
        { yaw: 0.053, pitch: 0.027, zoom: 0.012 },
      );
    },
    fit(s, m, a) {
      return s.view === 0
        ? Math.max(0.96, Math.min(2.91, (a < 1 ? 0.926 : 1.532) / a))
        : Math.max(0.98, Math.min(1.85, (a < 1 ? 0.8 : 1.18) / a));
    },
    frame(s, m, dt) {
      gap = m.gap;
      groups.forEach((p, i) => (p.position.z = gap * offsets[i]));
      for (const r of low) r.rotation.z = s.lowAngle;
      for (const r of high) r.rotation.z = s.highAngle;
      for (const r of close) r.visible = s.layout === 0;
      for (const r of rims) r.visible = s.layout !== 0;
      wind.jet.visible = s.air;
      wind.u.clock.value = s.flow;
      wind.u.strength.value = heat.power.value = m.k;
      wind.u.gap.value = gap;
      heat.clock.value = s.flow;
      heat.z.value = part(3, -1.13, gap);
    },
    labels(s, m) {
      if (s.view !== 0 || !s.notes || s.layout === 0) return [];
      const pin = (i, n, name, at, sub) => ({
        id: 'pin' + i,
        name,
        cmd: 'aim:' + n,
        at: [at[0], at[1], part(i, at[2], gap)],
        sub,
      });
      return [
        pin(0, 1, '风扇', [1.29, 1.49, 2.92], 'FAN'),
        pin(2, 2, '高压压气机', [0.59, 0.86, 0.39], 'HPC'),
        pin(3, 3, '燃烧室', [0.96, -0.61, -1.15], 'BURNER'),
        pin(5, 4, '尾喷管', [0.69, 0.64, -3.93], 'NOZZLE'),
      ];
    },
    pick(ray, s) {
      if (s.view !== 0) return 'aim:0';
      const hits = ray.intersectObjects(groups, true);
      if (!hits.length) return;
      let o = hits[0].object;
      while (o.parent !== ctx.scene && o.parent) o = o.parent;
      const i = groups.indexOf(o);
      if (i >= 0) return 'aim:' + [1, 2, 2, 3, 3, 4][i];
    },
  };
}

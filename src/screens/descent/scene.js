/* SPDX-License-Identifier: MIT */
import { T, uniforms, V, pose, seed, lightField, keyLight } from '../../shared/prism/objects.js';
import { course, snow, pitch } from './race.js';
import { landscape } from './slope.js';
import { skier } from './athlete.js';
function powder(ctx) {
  const count = ctx.cheap ? 680 : 1820,
    r = seed(477);
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(Float32Array.from({ length: count * 3 }, r), 3),
  );
  const u = uniforms({ clock: 0, bank: 0, speed: 0 });
  const spray = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { ...u, H: ctx.pixels },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float clock,bank,speed,H;varying float a;
 void main(){
   float t=fract(position.x+clock*(.88+position.z*1.56));
   float d=speed*t*.49,lean=abs(bank);
   float phi=(position.y-.5)*6.283;
   float offset=.26+d*(.066+position.z*.3);
   vec3 p=vec3(offset*(cos(phi)*.69-bank*.83),.04+t*(1.-t)*(1.+4.16*position.z)*(.22+lean),d+.37);
   vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
   a=(1.-t)*(.12+.94*lean)*(.74+.27*position.z)*smoothstep(.72,1.88,-mv.z);
   gl_PointSize=clamp((.007+position.z*position.z*.06+t*.053)*H*projectionMatrix[1][1]/max(1.,-mv.z),1.,82.);
 }`,
      fragmentShader: `varying float a;void main(){
   vec2 d=gl_PointCoord-.5;float r=dot(d,d);
   gl_FragColor=vec4(.86,.96,1.34,a*(.34*exp(-17.*r)+.42*exp(-72.*r)));
 }`,
    }),
  );
  spray.frustumCulled = false;
  ctx.scene.add(spray);
  return (p, t) => {
    u.clock.value = t;
    u.bank.value = p.lean;
    u.speed.value = p.v;
    spray.position.set(p.x, p.y + 0.02, p.z);
    const n = V([0, 1, pitch(p.d)]).normalize(),
      d = V([-p.dx, -pitch(p.d), 1]).normalize();
    spray.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(n.clone().cross(d).normalize(), n, d),
    );
  };
}
export function create(ctx) {
  const { scene } = ctx;
  lightField(scene);
  scene.environmentIntensity = 0.56;
  const hill = landscape(ctx),
    main = skier(ctx),
    second = skier(ctx, true),
    snowFX = powder(ctx);
  const sun = keyLight(ctx, {
    pos: [16, 28, -9],
    strength: 2.21,
    color: 0xfff7e6,
    radius: 14,
    normalBias: 0.008,
    resolution: 1536,
  });
  scene.add(new T.HemisphereLight(0xb0d2ff, 0x8eafec, 1.33));
  scene.fog = new T.FogExp2(0xc4d8ec, 0.0066);
  Object.assign(ctx.settings, {
    ao: 1.09,
    bloom: 0.096,
    threshold: 1.18,
    exposure: 0.899,
    grain: 0.53,
    vignette: 0.62,
  });
  let head = [];
  return {
    camera(s, m) {
      const p = m.lead,
        { x, y, z, d, dx } = p;
      head = main(p, m.t);
      const ahead = (h) => [course(d + h), snow(d + h) + 1.1, -d - h];
      const front = [x + 0.79 * dx, y + 0.71, z - 0.41];
      return [
        pose([x - 3.3 * dx + 0.433, y + 2.21, z + 4.43], front, 41),
        pose([x + 3.47 * dx - 0.39, y + 0.98, z - 4.54], [x, y + 0.684, z], 41),
        pose(head, ahead(16), 75),
        pose([x + 6.35, y + 2.13, z + 1.47], [x + 0.5, y + 0.87, z - 1.55], 54),
        pose([1.3, y + 21.72, z + 5.56], [x * 0.41, y, z - 0.28], 59),
      ][s.view];
    },
    fit: (s, m, a) => (s.compact && a < 1 && s.view !== 2 ? 1.38 : 1),
    limits: (s) => (s.view === 2 ? [0.044, 0.775] : [-0.23, 1.49]),
    dissolve: () => true,
    clip: () => [0.035, 940],
    frame(s, m) {
      const { lead: p, other: q } = m;
      main(p, m.t, s.view !== 2);
      second(q, m.t, s.ghost);
      hill(s, m);
      snowFX(p, m.t);
      sun.position.set(p.x + 16, p.y + 28, p.z - 9);
      sun.target.position.set(p.x, p.y, p.z);
      sun.target.updateMatrixWorld();
    },
  };
}

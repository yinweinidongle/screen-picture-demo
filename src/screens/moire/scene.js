/* SPDX-License-Identifier: MIT */
import {
  T,
  tau,
  cos,
  sin,
  mesh,
  uniforms,
  shade,
  sceneQuad,
  studio,
  shadowBlob,
  samples,
  trace,
  mount,
  segments3,
  generate,
  orbit,
  color,
  metal,
  veil,
} from '../../shared/frontier/world.js';
const unit = 0.099,
  root = Math.sqrt(3),
  lattice = unit * root;
// Hexagon centres form a triangular lattice. The signed distance to the
// Voronoi boundary gives the C-C bond. Its vertices are the two sublattices.
const pattern = `
uniform float layer,twist,showFields,detail,crystal,wide;
uniform vec3 tone,opp;
varying vec3 localPoint;
varying vec3 wp;
const float bond=.099;
const float axis=1.73205081;
vec2 cell(vec2 p){
 const vec2 rc=vec2(1.73205081,3.);
 vec2 a=mod(p+rc*.5,rc)-rc*.5,b=mod(p,rc)-rc*.5;
 return dot(a,a)<dot(b,b)?a:b;
}
vec2 registry(vec2 q,float t){
 float a=sin(t),c=cos(t);
 return mat2(c,a,-a,c)*q;
}
void main(){
 vec2 p=localPoint.xz;
 vec2 z=p/bond;
 vec2 d=cell(z),u=abs(d);
 float aa=min(.65,max(.005,fwidth(z.x)*.54+fwidth(z.y)*.54));
 float edge=.8660254-max(u.x,dot(u,vec2(.5,.8660254)));
 float corner=min(distance(u,vec2(0.,1.)),distance(u,vec2(.8660254,.5)));
 float atom=1.-smoothstep(.19-aa,.205+aa,corner);
 float line=1.-smoothstep(.042-aa,.081+aa,edge);
 vec2 diff=(registry(p,twist)-p)/bond;
 vec2 rel=cell(diff);
 float shade=dot(rel,rel);
 float flow=exp(-2.98*shade);
 float heat=.25+.48*cos(4.18879*rel.y)+.61*cos(3.62759*rel.x)*cos(2.09439*rel.y);
 float hull=5.45-max(abs(p.y),dot(abs(p),vec2(.8660254,.5)));
 if(hull<0.)discard;
 float outline=1.-smoothstep(.011,.03+fwidth(hull),hull);
 float spec=pow(max(0.,dot(normalize(cameraPosition-wp),normalize(vec3(-.6,.8,-.2)))),12.);
 vec3 base=mix(tone,opp,.24*flow*showFields);
 vec3 col=base*(.45+.55*atom)+.04*atom;
 col+=vec3(.37,.44,.48)*(spec*.39+.22*atom*max(0.,1.-corner*5.));
 float ink=clamp(line*.71+atom*.64,0.,1.);
 float sat=showFields*(.55+.3*heat);
 col=mix(col,base*.62+vec3(.008,.02,.034),sat*(1.-ink));
 float alpha=.18+ink*.81+sat*.45;
 if(layer>.5 && showFields>.5 && crystal<.5){
   vec3 registryTint=mix(vec3(.004,.135,.192),vec3(.018,.496,.432),.22+flow*.77);
   registryTint=mix(registryTint,vec3(.92,.284,.03),smoothstep(.57,1.,flow));
   col=mix(col,registryTint*(.24+ink*.83),.83-.23*atom);
   alpha=min(1.,alpha+.17+.32*flow);
 }
 if(crystal>.5){
   vec3 a=vec3(.007,.044,.09),b=vec3(.015,.45,.45),c=vec3(.96,.33,.087);
   col=mix(mix(a,b,smoothstep(.01,.66,flow)),c,smoothstep(.38,.99,flow))*(.78+ink*.66);
   alpha=.98;
 }
 alpha*=mix(1.,smoothstep(1.84,2.45,length(p)),detail);
 gl_FragColor=vec4(mix(col,base*.55,outline),max(outline,alpha)*wide);
}`;
function atomicGroup(ctx, root, tone) {
  const b = ctx.fabric.batch(root, false),
    r = 0.099,
    dy = 1.5 * r,
    dx = r * Math.sqrt(3);
  const coat = metal(tone, 0.36, 0.26),
    edge = metal(tone, 0.24, 0.46);
  for (let j = -17; j <= 17; j++)
    for (let i = -15; i <= 15; i++) {
      const x = i * dx + ((j % 2) * dx) / 2,
        z = j * dy;
      for (const k of [-1, 1]) {
        const y = z + k * r;
        if (x * x + y * y > 5.47) continue;
        b.ball(x, 0, y, 0.023, 0.023, 0.023, coat, 8);
        if (k === 1)
          for (const [u, v] of [
            [0, r],
            [dx / 2, -r / 2],
            [-dx / 2, -r / 2],
          ])
            b.pipe([x, 0, y], [x + u, 0, y + v], 0.007, edge, 5);
      }
    }
  b.flush();
}
export function create(ctx) {
  const { scene } = ctx;
  studio(ctx, { power: 0.92, intensity: 2.5, edge: 1.86, env: 0.54 });
  Object.assign(ctx.settings, {
    exposure: 1.01,
    grain: 0.72,
    bloom: 0.084,
    ao: 0.63,
    vignette: 0.23,
  });
  sceneQuad(
    scene,
    `void main(){
 vec2 p=(st-.5)*vec2(1.4,1.);
 vec3 bg=mix(vec3(.67,.76,.76),vec3(1.37,1.57,1.51),exp(-3.*dot(p,p)));
 bg+=vec3(.25,.14,.04)*st.y;
 vec2 q=abs(fract(st*vec2(92.,52.))-.5);
 float points=1.-smoothstep(.006,.081,length(q));
 gl_FragColor=vec4(bg-.128*points,1.);
 }`,
  );
  const shadow = shadowBlob(scene, 0, -1.65, 0, 10.5, 10.2, 0.67, 0x173e53);
  const group = mount(scene),
    tones = [0xc34b1e, 0x00787d];
  const sheets = generate(2, (i) => {
    const g = mount(group),
      atoms = mount(g);
    atomicGroup(ctx, atoms, tones[i]);
    const un = uniforms({
      layer: i,
      twist: 0,
      detail: 0,
      showFields: 1,
      crystal: 0,
      wide: 1,
      tone: color(tones[i]),
      opp: color(tones[1 - i]),
    });
    const m = shade(
      un,
      `varying vec3 localPoint,wp;
 void main(){localPoint=position;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      pattern,
      { ...veil, forceSinglePass: true },
    );
    const geo = new T.PlaneGeometry(13, 13);
    geo.rotateX(-Math.PI / 2);
    const plane = mesh(g, geo, m, 0, 0, 0, false);
    plane.renderOrder = i + 3;
    const hull = samples(6, (t) => [6.29 * cos(t * tau), 0.003, 6.29 * sin(t * tau)]);
    const line = trace(g, hull, tones[i], 0.92);
    const b = ctx.fabric.batch(g, false);
    hull.slice(0, -1).forEach(([x, , z]) => {
      b.ball(x, 0, z, 0.075, 0.075, 0.075, tones[i], 10);
    });
    b.flush();
    return { g, atoms, plane, line, u: un };
  });
  const brace = segments3(
    scene,
    generate(6, (i) => [
      [6.29 * cos((i * tau) / 6), -1, 6.29 * sin((i * tau) / 6)],
      [6.29 * cos((i * tau) / 6), 1, 6.29 * sin((i * tau) / 6)],
    ]),
    0x224850,
    0.37,
  );
  const cell = mount(scene);
  const border = trace(
    cell,
    samples(6, (t) => [cos(t * tau), 0, sin(t * tau)]),
    0xffffff,
    1,
  );
  border.material.depthTest = false;
  border.renderOrder = 8;
  const stepper = generate(4, (i) =>
    trace(
      scene,
      [
        [0, 0, 0],
        [0.37, 0, 0],
        [0.37, 0.16, 0],
      ],
      0x193a45,
      0.58,
    ),
  );
  const poses = [
    [0, 0, 0, 0.26, 0.487, 22.1, 38],
    [0, 0, 0, 0.015, 1.56, 25.7, 38],
    [0, 0, 0, 0.36, 0.26, 1.65, 39],
    [0, 0, 0, -0.24, 1.39, 11.93, 36],
    [0, 0, 0, -0.69, 0.13, 17.7, 40],
  ];
  return {
    limits: () => [-1.52, 1.567],
    camera(s, m) {
      const p = orbit(poses, s, { yaw: 0.07, pitch: 0.016, zoom: 0.033 });
      if (s.view === 3) p[5] = Math.min(19.3, Math.max(5, m.cycle * 2.4));
      return p;
    },
    dissolve(a, b) {
      return (a === 2 || b === 2) && Math.abs(a - b) > 0;
    },
    frame(s, m, dt, p) {
      const close = p[5] < 5.8 || s.view === 2;
      const gap = s.view === 2 ? 0.13 : Math.min(2.55, m.spread);
      const map = s.view === 3;
      sheets.forEach(({ g, atoms, u, plane }, i) => {
        g.rotation.y = (i ? 1 : -1) * m.rotation * 0.5;
        g.position.y = (i ? 1 : -1) * gap * 0.5;
        g.visible = map ? i === 1 : i ? s.top : s.bottom;
        atoms.visible = close;
        u.twist.value = m.rotation;
        u.showFields.value = s.modulate && s.top && s.bottom && !close ? 1 : 0;
        u.detail.value = close ? 1 : 0;
        u.crystal.value = +map;
        plane.renderOrder = (p[4] < 0 ? 1 - i : i) + 3;
      });
      brace.visible = s.view === 0 || s.view === 4;
      brace.scale.y = gap * 0.5;
      const cycle = lattice / (2 * sin(m.rotation * 0.5));
      cell.scale.setScalar(cycle / Math.sqrt(3));
      cell.position.y = gap * 0.5 + 0.007;
      cell.rotation.y = Math.PI / 6 - m.rotation * 0.5;
      cell.visible = map && cycle < 9.9;
      shadow.visible = !close && p[4] > 0.06;
      stepper.forEach((q, i) => {
        q.visible = s.view === 4;
        q.position.set(i % 2 ? 5.7 : -6.1, (i > 1 ? 1 : -1) * gap * 0.5, 2);
      });
    },
  };
}

/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  mount,
  gradient,
  noise,
  shape,
  spine,
  glints,
  uniforms,
  seed,
  mod,
  tau,
  clamp,
  smooth,
} from '../../shared/prism/objects.js';
import { walls, coronary, greatVessels } from './anatomy.js';
const motion = `
 uniform float beat,atrium;
 vec3 systole(vec3 p){
   float vent=1.-smoothstep(-.68,.68,p.y);
   float squeeze=beat*vent;
   float twist=.105*squeeze;
   vec2 center=vec2(.12-.375*p.y,.02);
   vec2 d=(p.xz-center)*(1.-.107*squeeze-.09*atrium*smoothstep(-.1,.48,p.y)*(1.-smoothstep(.76,1.42,p.y)));
   p.xz=center+mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*d;
   p.y+=squeeze*(.055-.063*p.y)-.05*beat*exp(-pow(abs(p.y-.35),2.));
   return p;
 }
`;
function tissue(unis, paint, type, reflection = 1) {
  const glass = type === 5,
    skin = type === 0 || type === 4;
  return new T.ShaderMaterial({
    uniforms: { ...unis, tint: { value: new T.Color(paint) }, reflection: { value: reflection } },
    side: T.DoubleSide,
    transparent: glass,
    depthWrite: !glass,
    vertexShader:
      motion +
      `varying vec3 p,n,v;varying vec2 st;
    void main(){
      p=position;vec4 pt=modelViewMatrix*vec4(systole(position),1.);
      st=uv;v=-pt.xyz;n=normalize(normalMatrix*normal);
      gl_Position=projectionMatrix*pt;
    }`,
    fragmentShader:
      noise +
      `
   uniform vec3 tint;uniform float reflection,sweep;
   varying vec3 p,n,v;varying vec2 st;
   void main(){
     vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
     vec3 V=normalize(v);
     vec3 L=normalize(vec3(-.64,.84,.61)),H=normalize(L+V);
     float rim=pow(1.-clamp(dot(N,V),0.,1.),2.35);
     vec3 P=p;
     P.x+=.34*p.y-.085*sin(p.y*3.+p.x*1.4);
     float grain=n3(P*112.);
     float mottling=fbm(P*6.1);
     float strand=n3(P*vec3(48,5,43)+mottling*1.7);
     float gloss=mix(.21,.85,mottling)*reflection;
     N=normalize(N+vec3(strand-.5,grain-.5,mottling-.5)*.096);
     float a=clamp(dot(N,L)*.75+.38,0.,1.);
     vec3 base=tint*(.46+.74*mottling+.283*strand+.10*grain);
     ${
       skin
         ? `
       float fy=p.y+p.x*.14-.24;
       float fx=p.x+p.y*.4-.19;
       float g=exp(-10.5*abs(fy))+.88*exp(-12.*abs(fx));
       float edge=smoothstep(.64,.76,mottling*.74+grain*.18+g*.26);
       base=mix(base,vec3(.66,.248,.121),edge*.48);
       base*=1.-min(.55,g*.31);
       base*=.82+.28*smoothstep(-.88,.25,p.z);
     `
         : ''
     }
     ${type === 4 ? `if(p.z>.053&&abs(N.z)>.12){base=mix(base,vec3(.64,.14,.104),.65)*(.64+.67*strand);gloss*=.32;}` : ''}
     ${type === 1 ? `float lines=sin(st.y*175.+strand*1.2)*.016; base+=tint*lines;` : ''}
     float facing=max(0.,dot(N,H));
     vec3 col=base*(vec3(.17,.158,.24)+a*vec3(.97,1.07,1.2));
     col+=vec3(1.,.13,.07)*base.r*.56*clamp(1.-abs(dot(N,L))/.65,0.,1.);
     float bounce=clamp(dot(N,normalize(vec3(1.,-.5,.25))),0.,1.);
     col+=base*bounce*vec3(.45,.18,.14);
     col+=vec3(.95,.86,.73)*gloss*(.19*pow(facing,14.)+.86*pow(facing,112.));
     col+=vec3(.8,.88,1.)*.53*gloss*pow(max(0.,dot(N,normalize(vec3(.89,.61,.44)))),46.);
     col+=rim*(mix(vec3(1.,.158,.094),vec3(.51,.67,1.),smoothstep(.15,1.,N.x))*.26+base*.98)*(.15+gloss);
     col+=max(0.,dot(N,vec3(.84,.45,-.27)))*vec3(.025,.035,.098);
     float ao=1.-.36*exp(-abs(p.y-.24+.13*p.x)*10.)*smoothstep(.1,.51,p.z);
   ao*=1.-.43*exp(-max(0.,length(p.xy-vec2(-.14,.62))-.31)*5.)*(1.-smoothstep(.34,.72,p.z));
   col*=ao*(.76+.104*(grain+mottling-1.))*(.47+.68*clamp(a,0.,1.));
   col+=vec3(.034,.003,.007)*max(.0,-N.x);
   col+=rim*vec3(.055,.009,.009);
     ${type === 3 ? 'col*=.21;' : ''}
     ${
       glass
         ? `float ring=exp(-38.*abs(p.y-sweep));col=vec3(.045,.145,.23)*(.36+rim*2.)+vec3(.2,.9,1.)*ring;
      gl_FragColor=vec4(col,.07+.55*rim+ring*.35);`
         : 'gl_FragColor=vec4(col,1.);'
     }
   }`,
  });
}
function circuit(parent, unis, pts, color, dots = false) {
  const curve = new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)));
  return mesh(
    parent,
    spine(curve, 88, dots ? 8 : 14, dots ? 0.027 : 0.078),
    new T.ShaderMaterial({
      uniforms: { ...unis, c: { value: new T.Color(color) } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        motion +
        `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(systole(position),1.);}`,
      fragmentShader: `uniform float phase;uniform vec3 c;varying vec2 st;
     void main(){float t=fract(phase*.5-st.y*5.);float pulse=exp(-t*11.);
        gl_FragColor=vec4(c*(.8+pulse*2.5),(.19+pulse)*${dots ? '1.0' : '.4'});}`,
    }),
  );
}
function micro(ctx) {
  const parent = mount(ctx.scene),
    r = seed(719);
  const cell = shape(
    36,
    18,
    (u, v) => {
      const a = u * tau,
        b = v * Math.PI - Math.PI / 2,
        d = Math.cos(b);
      return [Math.cos(a) * d, Math.sin(b) * (0.155 + 0.59 * d * d), Math.sin(a) * d];
    },
    true,
  );
  const blood = new T.InstancedMesh(
    cell,
    new T.MeshPhysicalMaterial({
      color: 0xc72531,
      roughness: 0.34,
      clearcoat: 0.24,
      side: T.DoubleSide,
    }),
    ctx.cheap ? 90 : 176,
  );
  blood.frustumCulled = false;
  parent.add(blood);
  const o = new T.Object3D();
  const particles = Array.from({ length: blood.count }, () => [
    r(),
    r() * tau,
    r(),
    r(),
    r() * tau,
  ]);
  const curve = new T.CatmullRomCurve3(
    [
      [-3, 1, -33],
      [-2, -1, -20],
      [0.5, 0.3, -8],
      [0, 0, 0],
      [0, 0, 7],
      [6, 2, 16],
    ].map((p) => new T.Vector3(...p)),
  );
  const shell = mesh(
    parent,
    new T.TubeGeometry(curve, 120, 3.27, 72),
    new T.MeshStandardMaterial({ color: 0x81132c, side: T.BackSide }),
  );
  const P = shell.geometry.attributes.position;
  for (let j = 0; j < P.count; j++)
    P.setY(
      j,
      P.getY(j) +
        0.08 * Math.cos(3 * P.getZ(j) + P.getX(j)) +
        0.15 * Math.sin(1.51 * P.getX(j) + P.getY(j)),
    );
  shell.geometry.computeVertexNormals();
  for (const [clr, pow, x, y, z] of [
    [0xffdad2, 24, 1, 1, 3],
    [0xff3744, 83, -1, -2, -3],
    [0xff9c53, 115, 0.1, 1, -9],
    [0x9c274b, 70, -2, 0, -17],
  ]) {
    const l = new T.PointLight(clr, pow, 18, 2);
    l.position.set(x, y, z);
    parent.add(l);
  }
  return (s, m) => {
    parent.visible = s.view === 4;
    if (!parent.visible) return;
    particles.forEach(([v, theta, dist, k, rad], i) => {
      const d = dist ** 0.5 * 2.73,
        a = theta + m.elapsed * (0.14 + k * 0.09),
        z = mod(v + m.elapsed * (0.071 - 0.04 * dist) + 0.008 * m.beat) * 29 - 24;
      const u = clamp((z + 33) / 40);
      o.position.set(
        Math.cos(a) * d + 0.074 * Math.min(0, z + 5),
        Math.sin(a) * d + 0.2 * Math.sin(z * 0.78),
        z,
      );
      o.rotation.set(a + Math.cos(rad), rad + u, theta + 2 * m.elapsed * (k - 0.5));
      // Ease past the near plane instead of letting a cell fill the entire view.
      const clearance = o.position.distanceTo(ctx.cam.position);
      o.scale.setScalar((0.246 + k * 0.158) * smooth(0.49, 1.81, clearance));
      o.updateMatrix();
      blood.setMatrixAt(i, o.matrix);
    });
    blood.instanceMatrix.needsUpdate = true;
  };
}
export function create(ctx) {
  const { scene, settings, cheap } = ctx;
  Object.assign(settings, {
    bloom: 0.235,
    ao: 1.21,
    exposure: 1.02,
    threshold: 0.55,
    vignette: 1.05,
  });
  gradient(scene, 0x10101f, 0x4e1729, [0.53, 0.53], [1.59, 1.2]);
  const u = uniforms({ beat: 0, atrium: 0, phase: 0, sweep: 0 });
  const root = mount(scene),
    anatomy = mount(root),
    pathways = mount(root),
    section = mount(root),
    xray = mount(root);
  const [body, half] = walls(cheap ? 62 : 86);
  mesh(anatomy, body, tissue(u, 0x921826, 0, 1.12));
  mesh(section, half, tissue(u, 0x9c1e2b, 4, 0.85));
  mesh(xray, body, tissue(u, 0x87c8ff, 5));
  greatVessels(root, [tissue(u, 0xb32638, 1), tissue(u, 0x2e5496, 1), tissue(u, 0x28070f, 3)]);
  coronary(
    anatomy,
    [tissue(u, 0xf5443c, 2, 1.15), tissue(u, 0x253873, 2), tissue(u, 0x9d4b35, 2, 0.32)],
    !cheap,
  );
  const smalls = new T.Group();
  section.add(smalls);
  const set = ctx.fabric.batch(smalls, false);
  for (const [x, y, z, a, b, h] of [
    [-0.68, 0.18, -0.12, 0.54, 0.024, 0.32],
    [0.39, 0.27, -0.12, 0.53, 0.026, 0.37],
  ]) {
    set.hoop(x, y, z, a * 0.5, b, 0xffc5a4, Math.PI / 2, 0, 0.12);
    for (const sign of [-1, 1]) {
      set.ball(
        x + 0.119 * sign,
        y - 0.09,
        z,
        0.055,
        0.165,
        0.185,
        0xe2987e,
        20,
        0.045,
        0,
        0.39 * sign,
      );
      for (let j = -2; j <= 2; j++)
        set.pipe(
          [x + 0.14 * sign, y - 0.16, z + j * 0.035],
          [x + 0.22 * sign + 0.07, y - 0.54, z - 0.123 + j * 0.038],
          0.007,
          0xffdfae,
        );
    }
  }
  set.flush();
  const fill = new T.HemisphereLight(0xe4e4ff, 0x623242, 0.88);
  scene.add(fill);
  const pump = [
    [
      [
        [-1, 1.9, 0.17],
        [-0.91, 0.591, 0.13],
        [-0.63, 0.15, 0.15],
        [-0.42, -0.69, 0.3],
        [-0.19, 0.118, 0.53],
        [0.036, 0.595, 0.63],
        [0.45, 1.196, 0.219],
        [1.4, 1.32, 0.07],
      ],
      0x44bfff,
    ],
    [
      [
        [1.51, 1.02, -0.15],
        [0.65, 0.88, -0.16],
        [0.354, 0.26, 0.03],
        [0.641, -0.97, 0.15],
        [0.253, -0.261, 0.08],
        [-0.28, 0.608, 0.27],
        [-0.27, 1.55, 0.34],
        [0.293, 1.74, -0.11],
        [0.62, 1.12, -0.289],
        [0.647, -0.727, -0.62],
      ],
      0xff3828,
    ],
  ];
  for (const [pts, color] of pump)
    for (const detail of [true, false]) circuit(pathways, u, pts, color, detail);
  const dust = seed(914);
  const field = glints(
    scene,
    Array.from({ length: 430 }, () => [
      (dust() - 0.5) * 18,
      (dust() - 0.5) * 12,
      -4 - dust() * 3,
      0.028 + dust() * 0.11,
      dust() > 0.62 ? 0xffadad : 0xeba8ae,
    ]),
    ctx.pixels,
    0.29,
  );
  const flow = micro(ctx);
  return {
    camera(s) {
      const t = Math.sin(s.t * 0.21);
      return [
        [0, 0.216, 0, -0.165 + t * 0.054, 0.109, 8.61, 36],
        [-0.01, 0.162, 0, 0.035, 0.001, 7.38, 38],
        [0.056, 0.16, 0.021, 0.28 + t * 0.119, 0.04, 8.49, 37],
        [0.14, -0.06, 0.52, -0.211 + t * 0.24, -0.073, 3.64, 35],
        [0, 0.0, 0, 0.0, 0.006, 4.12, 61],
      ][s.view];
    },
    labels(s) {
      if (s.compact) return [];
      if (s.view === 1)
        return [
          ['右心房', [-0.9, 0.61, 0.08], 0],
          ['左心房', [0.628, 0.624, -0.11], 0],
          ['右心室', [-0.37, -0.48, 0.14], 2],
          ['左心室', [0.66, -0.76, 0.03], 2],
        ].map(([name, at, i], j) => ({
          id: 'cavity' + j,
          at,
          name,
          cmd: 'phase:' + i,
          tone: j % 2 ? '' : 'gold',
        }));
      if (s.view === 2)
        return [
          { id: 'vein', name: '上腔静脉', at: [-0.99, 1.3, 0.128], cmd: 'phase:4', tone: 'gold' },
          { id: 'aorta', name: '主动脉弓', at: [0.19, 1.6, -0.07], cmd: 'phase:2' },
          { id: 'capillary', name: '血细胞', at: [0.675, -0.702, 0.11], cmd: 'view:4' },
        ];
      return [];
    },
    constrain(p, s) {
      if (s.view !== 4) return;
      // In the lumen, turn on the spot and dolly along the vessel axis.
      const z = clamp(p[5], 1.4, 8.6);
      p[0] = -Math.sin(p[3]) * Math.cos(p[4]) * p[5];
      p[1] = -Math.sin(p[4]) * p[5];
      p[2] = z - Math.cos(p[3]) * Math.cos(p[4]) * p[5];
    },
    limits: (s) => (s.view === 4 ? [-0.35, 0.35] : [-1.17, 1.17]),
    dissolve: () => true,
    frame(s, m) {
      const inside = s.view === 4;
      root.visible = !inside;
      field.visible = !inside;
      anatomy.visible = s.view === 0 || s.view === 3;
      section.visible = s.view === 1;
      xray.visible = s.view === 2;
      pathways.visible = s.view === 2;
      u.beat.value = m.beat * (0.5 + s.stroke / 140);
      u.atrium.value = m.atrium;
      u.phase.value = m.elapsed;
      u.sweep.value = 2 - 4 * mod(m.elapsed * 0.24);
      smalls.scale.y = 1 - 0.07 * m.beat;
      field.rotation.z = 0.019 * s.t;
      flow(s, m);
    },
  };
}

/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { metal, mesh, lit, contour, mount, sign } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
import { oval, bands, zones, tiers, capacity } from './attendance.js';
export function band(parent, rings, material, n = 128) {
  const rows = rings.map(([r, h]) =>
    Array.from({ length: n + 1 }, (_, i) => oval((tau * i) / n, r, h)),
  );
  material.side = T.DoubleSide;
  return mesh(parent, contour(rows, false), material, 0, 0, 0, false);
}
function crowdMesh(ctx, group) {
  const positions = [],
    data = [],
    rng = seed(101);
  const ids = zones.map(({ seats }) => {
    const a = Array.from({ length: seats }, (_, i) => i);
    for (let k = seats - 1; k > 0; k--) {
      const i = Math.floor(rng() * (k + 1));
      [a[k], a[i]] = [a[i], a[k]];
    }
    return a;
  });
  for (const b of bands) {
    for (let i = 0; i < b.n; i++) {
      const a = b.start + ((i + 0.5) * (b.end - b.start)) / b.n;
      const [x, y, z] = oval(a, b.d, b.h);
      const p = oval(a + 0.0001, b.d, b.h);
      positions.push(x, y, z, Math.atan2(z - p[2], p[0] - x));
      data.push(b.zone, ids[b.zone].pop(), rng(), rng());
    }
  }
  const g = new T.InstancedBufferGeometry();
  // Folded seat surface, torso and head share the same transform and one draw call.
  const v = [],
    indices = [],
    face = [];
  function quad(a, b, c, d, type) {
    const k = v.length / 3;
    v.push(...a, ...b, ...c, ...d);
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    face.push(type, type, type, type);
  }
  quad([-0.224, 0.36, -0.21], [0.224, 0.36, -0.21], [0.224, 0.38, 0.18], [-0.224, 0.38, 0.18], 0);
  quad([-0.224, 0.38, 0.18], [0.224, 0.38, 0.18], [0.22, 0.81, 0.235], [-0.22, 0.81, 0.235], 0);
  quad([-0.17, 0.415, -0.12], [0.17, 0.415, -0.12], [0.217, 1.03, 0.04], [-0.217, 1.03, 0.04], 1);
  quad([-0.214, 1.03, 0.04], [0.214, 1.03, 0.04], [0.177, 0.827, -0.21], [-0.177, 0.827, -0.21], 1);
  quad([-0.105, 1.03, 0], [0.105, 1.03, 0], [0.083, 1.27, 0.006], [-0.083, 1.27, 0.006], 2);
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('piece', new T.Float32BufferAttribute(face, 1));
  g.setAttribute('spot', new T.InstancedBufferAttribute(new Float32Array(positions), 4));
  g.setAttribute('visitor', new T.InstancedBufferAttribute(new Float32Array(data), 4));
  g.setIndex(indices);
  g.instanceCount = capacity;
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 10, 0), 134);
  const u = {
    count: { value: new Float32Array(8) },
    fill: { value: new Float32Array(8) },
    focus: { value: 0 },
    heat: { value: 0 },
    time: { value: 0 },
    light: { value: 1 },
  };
  const seats = mesh(
    group,
    g,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `attribute vec4 spot,visitor;
    attribute float piece;
    uniform float fill[8],count[8],focus,heat,time,light;
    varying vec3 tone;
    void main(){
      float a=spot.w;int i=int(visitor.x);
      float k=visitor.z;
      vec3 p=position;
      if(piece>.1){
        if(visitor.y>=count[i])p=vec3(0.);
        else{
           p.y=.41+(p.y-.41)*(.89+.21*visitor.w+.042*sin(3.7*time+k*62.));
           p.x+=.043*sin(2.1*time+27.*visitor.w);
        }
      }
      vec3 world=spot.xyz+vec3(cos(a)*p.x+sin(a)*p.z,p.y,-sin(a)*p.x+cos(a)*p.z);
      vec3 color=mix(vec3(.088,.14,.28),vec3(.235,.19,.58),step(12.,world.y));
      if(piece>.1){
         vec3 shirt=k<.27?vec3(.85,.75,.76):k<.51?vec3(.045,.23,.48):k<.68?vec3(.75,.09,.134):k<.79?vec3(.06,.68,.7):vec3(.085,.075,.126);
         color=piece>1.5?vec3(.32,.195,.132)*visitor.w:shirt*(.36+.73*visitor.w);
      }
      float hot=smoothstep(.6,.98,fill[i]);
      vec3 pseudo=mix(vec3(.056,.83,1.),vec3(1.,.46,.093),hot);
      pseudo=mix(pseudo,vec3(1.,.086,.248),smoothstep(.88,1.,fill[i]));
      pseudo*=.23+.88*fill[i];
      tone=mix(color*(.085+.92*light),pseudo*(.6+.46*k)*(abs(visitor.x-focus)<.1?1.65:.74),heat);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
      fragmentShader: 'varying vec3 tone; void main(){gl_FragColor=vec4(tone,1.);}',
    }),
    0,
    0,
    0,
    false,
  );
  seats.raycast = () => {};
  return (s, m) => {
    m.districts.forEach((item, i) => {
      u.count.value[i] = item.inside;
      u.fill.value[i] = item.ratio;
    });
    u.time.value = s.t;
    u.light.value = m.brightness;
    u.focus.value = s.zone;
    u.heat.value = +s.heat;
  };
}
export function stands(ctx) {
  const { scene, fabric } = ctx;
  const root = mount(scene),
    b = fabric.batch(root, false);
  const steps = metal(0x596075, 0.31, 0.66);
  const spill = lit(0xcbdfff, 1.52),
    lights = lit(0x8f78ff, 1.23);
  const hit = [];
  for (const { depth, y, rows, step } of tiers) {
    const profile = [[depth - 0.5, y - 1.39]];
    for (let i = 0; i < rows; i++) {
      profile.push(
        [depth + i * 0.824 - 0.41, y + i * step],
        [depth + i * 0.824 + 0.41, y + i * step],
      );
    }
    hit.push(band(root, profile, steps));
    const rim = depth + rows * 0.824;
    const h = y + (rows - 1) * step;
    band(
      root,
      [
        [rim - 0.4, h],
        [rim + 1.32, h],
        [rim + 1.34, h + 2.63],
      ],
      metal(0x343956),
    );
    band(
      root,
      [
        [depth - 0.56, y - 0.77],
        [depth - 0.56, y - 0.51],
      ],
      spill,
    );
    for (let k = 0; k < 32; k++) {
      const a = (k * tau) / 32;
      const start = oval(a, depth - 0.312, y + 0.58),
        end = oval(a, rim - 0.3, h + 1.02);
      b.pipe(start, end, 0.065, 0xcecbd5, 6);
      const gate = oval(a, rim, h + 1.27);
      b.box(...gate, 2.37, 2.52, 0.58, 0x101532, 0, a);
      b.box(...oval(a, rim, h + 2.44), 2.51, 0.13, 0.61, spill, 0, a);
    }
  }
  band(
    root,
    [
      [15.87, 9.41],
      [15.87, 12.68],
      [17.42, 12.68],
    ],
    metal(0x36486b, 0.71, 0.14),
  );
  band(
    root,
    [
      [15.74, 10.81],
      [15.74, 11.55],
    ],
    lights,
  );
  band(
    root,
    [
      [35.72, 25.19],
      [35.72, 35.62],
    ],
    metal(0x22273b),
  );
  band(
    root,
    [
      [35.58, 30.45],
      [35.58, 31.01],
    ],
    lights,
  );
  for (let i = 0; i < 96; i++) {
    const a = (i * tau) / 96;
    b.box(...oval(a, 15.65, 10.96), 0.23, 2.69, 0.36, 0xd9ddec, 0, a);
    b.box(...oval(a, 35.47, 29.32), 0.49, 8.28, 0.76, 0x657791, 0, a);
  }
  for (const d of [-1, 1]) {
    const x = d * 101.8;
    b.box(x, 29.26, 0, 1.53, 7.15, 21.6, 0x11172e);
    b.box(x - d * 0.88, 29.26, 0, 0.27, 6.78, 21.02, lit(0x153586, 0.91));
    sign(
      root,
      'RING      2   :   1      CITY',
      18.57,
      3.74,
      [x - d * 1.03, 29.3, 0],
      (-Math.PI / 2) * d,
      '#fff',
      0,
      true,
    );
  }
  b.flush();
  const animate = crowdMesh(ctx, root);
  return {
    hit,
    update(s, m) {
      animate(s, m);
      lights.color
        .set(s.light === 1 ? 0xff47b1 : 0x9276ff)
        .multiplyScalar(0.86 + m.brightness * 0.58);
    },
  };
}

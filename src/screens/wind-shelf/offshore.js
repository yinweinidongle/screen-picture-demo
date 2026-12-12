/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, metal, lit, mesh, glints, sign, tiled } from '../../shared/voyage/fabric.js';
import { stream } from '../../shared/voyage/current.js';
import { seed } from '../../shared/voyage/math.js';
import { units, hub } from './forecast.js';
const lemon = 0xf8af21,
  white = 0xdde4e3,
  iron = 0x455563;
export function platform(ctx) {
  const { scene, fabric } = ctx;
  const rig = mount(scene, hub[0], 0, hub[1]),
    b = fabric.batch(rig);
  for (const x of [-12.7, 12.7])
    for (const z of [-9, 9]) {
      b.disc(x, 0, z, 1.36, 65, lemon, 18);
      b.disc(x, 9.18, z, 1.48, 1.91, iron, 18);
      for (let y = -30; y < 13; y += 13) {
        b.pipe([x, y, z], [-x, y + 13, z], 0.53, lemon);
        b.pipe([x, y, z], [x, y + 13, -z], 0.53, lemon);
        b.pipe([x, y, z], [x, y, -z], 0.41, lemon);
      }
    }
  const leds = lit(0xffc876, 2.74),
    blue = lit(0x83dfff, 2.3);
  for (const y of [14, 21, 29]) {
    b.box(0, y, 0, 32, 1.38, 24, iron);
    b.box(0, y + 0.42, 0, 32.6, 0.24, 24.7, lemon);
    for (const d of [-1, 1]) {
      for (let i = 0; i < 18; i++)
        b.disc(-15 + i * 1.79, y + 1.42, d * 11.83, 0.073, 1.76, lemon, 6);
      b.box(0, y + 2.12, 11.83 * d, 32.03, 0.111, 0.103, lemon);
      b.box(d * 15.92, y + 2.12, 0, 0.11, 0.11, 23.66, lemon);
    }
  }
  b.box(-1.26, 25.2, 0.88, 24.59, 7.3, 18.14, white);
  b.box(-1.26, 26.07, 0.88, 24.7, 2.41, 18.24, 0x223647);
  b.box(-1.26, 27.23, 0.88, 24.89, 0.19, 18.34, blue);
  for (let i = 0; i < 15; i++) b.box(-12.27 + i * 1.58, 26.07, 0.88, 0.17, 2.57, 18.56, white);
  for (let i = 0; i < 5; i++) {
    const x = -10 + 4.64 * i;
    b.box(x, 17.6, -0.65, 3.54, 5.18, 14, 0x7f97a4);
    for (let j = 0; j < 8; j++) b.box(x, 16.91 + j * 0.366, 6.62, 3.36, 0.18, 0.28, iron);
    b.box(x, 20.21, 6.64, 3.26, 0.29, 0.34, leds);
    b.disc(x, 17.67, 9, 0.51, 5.82, 0xb3b6b7, 12);
    b.box(x, 31.48, 1.83, 4.07, 3.49, 9.35, white);
    for (let k = 0; k < 2; k++) {
      const z = 0.22 + k * 3.68;
      b.disc(x, 33.31, z, 1.54, 0.23, 0x162533, 24);
      b.disc(x, 33.49, z, 0.64, 0.14, 0x6c7e8d, 12);
      for (let a = 0; a < 4; a++) b.box(x, 33.45, z, 2.98, 0.122, 0.104, 0x8a9aa8, 0, a * 0.785);
    }
  }

  b.disc(-13, 38, -9, 0.34, 16.65, white);
  b.disc(-13, 45, -9, 0.385, 2.62, 0xdf3933);
  b.box(-13, 42, -9, 4.03, 0.34, 0.33, white);
  b.ball(12, 35.6, -7.5, 2.03, 2.03, 2.03, white, 20);
  b.disc(12, 32.07, -7.5, 1.4, 3.75, iron, 19);
  b.pipe([13, 30, 8], [13, 41, 8], 0.73, lemon);
  b.beam([13, 40.7, 8], [22, 45, 16], 0.73, lemon);
  b.pipe([13, 38, 8], [21, 44, 15], 0.29, lemon);
  b.pipe([22, 45, 16], [22, 34.6, 16], 0.099, iron);
  b.box(22, 34.48, 16, 0.79, 0.94, 0.81, lemon);
  b.flush();
  sign(rig, 'SHELF    •    01', 9.93, 1.82, [-1.3, 23.48, 10.06], 0, '#123d65');
  glints(
    rig,
    [
      [-13, 46.61, -9, 7.8, 0xff2611],
      [13, 41, 8, 6.01, 0xff3b23],
      [15, 22, 10, 6, 0xffeada],
    ],
    ctx.pixels,
    0.96,
  );
  return rig;
}
export function subsea(ctx) {
  const root = mount(ctx.scene);
  const path = [];
  const b = ctx.fabric.batch(root, false);
  for (const p of units) {
    const x = p.x,
      z = p.z;
    b.disc(x, -29, z, 5.36, 2.31, 0x305267, 18);
    b.disc(x, -27.5, z, 3.72, 1.27, 0xe99629, 18);
    b.hoop(x, -26.8, z, 3.46, 0.21, 0xffdb70, Math.PI / 2);
    const from = [x, -28.44, z];
    if (p.row > 0) {
      const to = units[(p.row - 1) * 5 + p.col];
      path.push([from, [x, -28.49, z + 66], [to.x, -28.31, to.z - 66], [to.x, -28.11, to.z]]);
    } else {
      const extra = p.col * 13;
      path.push([
        from,
        [x, -28, 46 + extra],
        [hub[0] + (p.col - 2) * 9, -28, 91 + extra * 0.69],
        [hub[0] + (p.col - 2) * 4, -27, hub[1]],
        [hub[0] + (p.col - 2) * 4, 13, hub[1]],
      ]);
    }
  }
  b.flush();
  const links = stream(root, path, {
    color: 0x2ff9d4,
    r: 1.69,
    sides: 9,
    loops: 6,
    soft: true,
    steps: 55,
    gain: 1.81,
  });
  const cable = stream(
    root,
    [
      [
        [hub[0], 12, hub[1]],
        [hub[0], -27, hub[1]],
        [hub[0] + 110, -28, 326],
        [515, -29, 492],
      ],
    ],
    { color: 0xffbf54, r: 2.49, loops: 22, gain: 1.63, soft: true, steps: 66 },
  );
  const sand = tiled(ctx.texture('sand'), 28, 29);
  const geo = new T.PlaneGeometry(2833, 2193, 166, 148).rotateX(-Math.PI * 0.5);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(
      i,
      1.04 * Math.sin(x * 0.03 + z * 0.063) +
        1.61 * Math.cos(x * 0.037 - z * 0.008) +
        4.7 * Math.sin(x * 0.004) * Math.cos(z * 0.0044),
    );
  }
  geo.computeVertexNormals();
  mesh(root, geo, metal(0x256785, 0.02, 0.98, { map: sand }), 0, -36.61, -146, false);
  return {
    root,
    update(t, m) {
      links.seek(t * 0.035, 0.83 + 0.76 * m.factor);
      cable.seek(t * 0.011, 0.8 + 1.16 * m.factor);
    },
  };
}
export function flow(ctx) {
  const root = mount(ctx.scene);
  const multi = [];
  for (let i = 0; i < 20; i++) {
    const { x, z } = units[i];
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: { value: 0 }, intensity: { value: 1 } },
      vertexShader: `varying vec2 st;varying vec3 n,v;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);st=uv;n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 st;varying vec3 n,v;uniform float time,intensity;
      void main(){
       float edge=pow(1.-abs(dot(normalize(v),normalize(n))),2.);
       float pulse=pow(fract(st.y*4.-time+st.x*3.),5.);
       vec3 col=mix(vec3(.96,.42,.081),vec3(.01,.57,.87),smoothstep(.03,.69,st.y));
       gl_FragColor=vec4(col,(1.-st.y)*(.046+.29*edge+.31*pulse)*intensity);
      }`,
    });
    const pivot = mount(root, x, 55, z);
    const body = mesh(
      pivot,
      new T.CylinderGeometry(62, 36, 208, 32, 5, true),
      material,
      0,
      0,
      -104,
      false,
    );
    body.rotation.x = -Math.PI / 2;
    multi.push({ pivot, material });
  }
  const random = seed(425),
    points = [];
  for (let i = 0; i < 1454; i++) {
    const x = random() * 1285,
      y = random() * 95 + 4,
      z = random() * 1190;
    points.push(x, y, z, x, y, z);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const lines = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { travel: { value: 0 } },
      vertexShader: `uniform float travel;varying float pulse;
    void main(){vec3 p=position;
      float head=gl_VertexID%2==1?1.:0.;
      p.z=mod(p.z-travel,1190.)-595.-head*(5.+fract(position.x)*23.);p.x-=642.5;
      pulse=(1.-smoothstep(540.,575.,abs(p.z)))*(.28+head*.38);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: 'varying float pulse;void main(){gl_FragColor=vec4(.66,.92,1.,pulse);}',
    }),
  );
  lines.frustumCulled = false;
  lines.position.z = -188;
  root.add(lines);
  let distance = 0,
    last = 0;
  return {
    root,
    update(s, m) {
      distance += (s.t - last) * m.gust;
      last = s.t;
      lines.rotation.y = m.angle;
      lines.material.uniforms.travel.value = distance * 2.02;
      for (const [i, g] of multi.entries()) {
        g.pivot.rotation.y = m.angle;
        g.material.uniforms.time.value = distance * 0.061;
        g.material.uniforms.intensity.value = m.machines[i].rpm > 0 ? 1 : 0;
      }
    },
  };
}

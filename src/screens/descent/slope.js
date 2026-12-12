/* SPDX-License-Identifier: MIT */
import {
  T,
  noise,
  metal,
  mesh,
  sceneQuad,
  uniforms,
  seed,
  canvasMap,
  tiled,
  randomField,
  shape,
  join,
  tau,
  smooth,
} from '../../shared/prism/objects.js';
import { run, course, gates, snow } from './race.js';
const f = randomField(7, 198);
const ground = (x, d) =>
  snow(d) + smooth(9, 34, Math.abs(x)) * (1.4 + 7.2 * f(x * 0.044, d * 0.06, 5));
function mountRange(ctx) {
  const { scene } = ctx;
  const g = shape(
    ctx.cheap ? 288 : 512,
    ctx.cheap ? 45 : 86,
    (u, v) => {
      const a = u * tau,
        x = Math.sin(a),
        z = Math.cos(a);
      const r = 163 + 346 * v;
      const y =
        (0.022 +
          0.201 * f(x * 2 + v, z * 1.8 + v * 0.62, 6) +
          0.176 * Math.abs(f(x * 8 + v * 1.216, z * 8, 6)) +
          0.059 * f(x * 34.7 + v * 29, z * 33.22)) *
        r *
        (0.2 + 0.8 * Math.sin(v * Math.PI));
      return [x * r, y - 103 * (1 - v) - 101, z * r];
    },
    true,
  );
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      noise +
      `varying vec3 p,n;
 void main(){
   vec3 N=normalize(n);if(N.y<0.)N=-N;
   float x=fbm(.12*p)+.3*n3(.64*p);
   float snow=smoothstep(.28,.78,N.y+.73*x-.29);
   float lit=.34+.93*max(0.,dot(N,normalize(vec3(.7,.63,-.48))));
   vec3 rock=vec3(.063,.097,.171)*(.12+x);
   vec3 C=mix(rock,vec3(.93,1.,1.13),snow*.97)*vec3(lit*.9,lit,lit*1.14);
   gl_FragColor=vec4(mix(C,vec3(.51,.75,1.04),.26+.31*smoothstep(200.,510.,length(p))),1.);
 }`,
  });
  const ridge = mesh(scene, g, m, 0, 0, 0, false);
  sceneQuad(
    scene,
    noise +
      `void main(){
   vec3 D=normalize(ray);
   float h=max(.0,D.y);
   float sun=max(.0,dot(D,normalize(vec3(.47,.42,-.64))));
   vec3 sky=mix(vec3(.032,.142,.42),vec3(.242,.543,.91),exp(-h*5.3));
   float c=fb2(D.xz/(h+.06)*1.34);
   sky=mix(sky,vec3(1.28),.54*smoothstep(.56,.79,c)*smoothstep(.0,.24,h));
   sky+=vec3(1.21,.9,.71)*(.48*pow(sun,18.)+7.*pow(sun,720.));
   gl_FragColor=vec4(sky,1.);
 }`,
  );
  return ridge;
}
function fir(width, height, variant) {
  const g = [];
  for (let k = 0; k < 9; k++) {
    const base = 0.11 + k * 0.087,
      top = 0.284 - 0.014 * k,
      size = 1 - 0.09 * k;
    g.push(
      shape(
        14,
        2,
        (a, b, i, j) => {
          const phi = a * tau + k * 2.49,
            needle = i % 2 ? 1.15 : 0.69;
          const r =
            (1 - b) *
            width *
            size *
            (needle +
              0.25 * Math.cos(phi * 3 + variant * 1.37 + k * 2) +
              0.11 * Math.cos(phi * 6 + k));
          return [
            Math.cos(phi) * r,
            height *
              (base +
                top * b +
                (0.024 + 0.031 * (i % 2)) * (1 - b) * Math.cos(4 * phi + k * 1.37 + variant) -
                0.041 * (1 - b) * (i % 2)),
            Math.sin(phi) * r,
          ];
        },
        true,
      ),
    );
  }
  const geometry = join(g);
  geometry.computeVertexNormals();
  return geometry;
}
function decor(ctx) {
  const rand = seed(63),
    trees = Array.from({ length: 3 }, (_, i) => fir(0.98 + 0.094 * i, 5.92 - i * 0.51, i));
  const white = metal(0xdcf2ff, 0.021, 0.89, { side: T.DoubleSide }),
    green = metal(0x062c31, 0.021, 0.88, { side: T.DoubleSide });
  for (let part = 0; part < 8; part++) {
    const b = ctx.fabric.batch(ctx.scene, false);
    for (let j = 0; j < 65; j++) {
      const d = part * 90 - 55 + rand() * 91;
      const x = (j % 2 ? -1 : 1) * (15 + 54 * rand() ** 1.28);
      const k = 0.57 + rand() * 1.66,
        y = ground(x, d) - 0.3;
      const angle = tau * rand(),
        tree = trees[j % 3];
      b.custom(tree, x, y, -d, k, k, k, green, 0, angle, 0);
      b.custom(tree, x, y + 0.217 * k, -d, k * 0.846, k * 0.969, k * 0.827, white, 0, angle, 0);
      b.box(x, y + 0.42 * k, -d, 0.26 * k, 1.2 * k, 0.26 * k, 0x503933);
    }
    b.flush();
  }
}
function textile(word, color, ink) {
  return canvasMap(512, 192, (g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.font = 'italic 900 89px Arial';
    g.textAlign = 'center';
    g.fillText(word, 256, 128);
    g.fillRect(5, 10, w - 10, 7);
    g.fillRect(5, h - 17, w - 10, 7);
  });
}
function piste(ctx, u) {
  const { scene } = ctx;
  const mat = metal(0xe7f4ff, 0.03, 0.86, { side: T.DoubleSide });
  mat.onBeforeCompile = (sql) => {
    Object.assign(sql.uniforms, u);
    sql.vertexShader =
      'varying vec3 trail;\n' +
      sql.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntrail=position;',
      );
    sql.fragmentShader =
      `varying vec3 trail;uniform float reach,compare,paceD;
    float line(float x){return 1.-smoothstep(.017,.071+fwidth(x),abs(abs(x)-.209));}
   ` +
      sql.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
     float d=-trail.z;
     float path=sin(d*.09817477);
     float tx=trail.x-.9*sin(d*.05);
     float other=tx-4.95*path-.35*cos(d*.053);
     float trace=line(tx-4.12*path)*step(d,reach);
     float aux=line(other)*step(d,paceD);
     float band=exp(-pow((abs(abs(trail.x)-9.15))*6.6,2.));
     float cord=cos(trail.x*82.)*cos(d*2.12)*exp(-fwidth(trail.x)*38.);
     float salt=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     diffuseColor.rgb*=.942+cord*.076+salt*.079-.089*abs(sin(trail.x*1.88+cos(d*.166)))*smoothstep(4.,10.,abs(trail.x));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.033,.272,.68),band*.87);
     diffuseColor.rgb*=1.-.39*trace;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0,.446,.676),compare*(.79*aux+.3*exp(-abs(other)*6.)));
   `,
      );
  };
  const floor = shape(62, 540, (u, v) => {
    const x = (u - 0.5) * 147,
      d = -48 + v * (run + 178);
    return [x, ground(x, d), -d];
  });
  mesh(scene, floor, mat, 0, 0, 0, false);
  const b = ctx.fabric.batch(scene, true);
  const file = [
    metal(0xffffff, 0.03, 0.74, {
      side: T.DoubleSide,
      map: textile('ALPINE', '#e72b29', '#ffffff'),
    }),
    metal(0xffffff, 0.03, 0.74, {
      side: T.DoubleSide,
      map: textile('ALPINE', '#004dcc', '#ffffff'),
    }),
  ];
  gates.forEach((d, i) => {
    const side = i % 2 ? -1 : 1;
    for (const offset of [1.19, -9.41]) {
      const x = course(d) + side * offset;
      const col = i % 2 ? 0x0043ec : 0xf31928;
      for (const k of [0, side * 1.21]) b.disc(x + k, snow(d) + 1.031, -d, 0.027, 2.13, col, 8);
      mesh(
        scene,
        shape(14, 2, (u, v) => [
          u * 1.21,
          0.91 + v * 0.65 - 0.069 * Math.sin(u * Math.PI),
          0.093 * Math.sin(u * tau * 1.13) * Math.sin(u * Math.PI),
        ]),
        file[i % 2],
        Math.min(x, x + side * 1.21),
        snow(d),
        -d,
      );
    }
  });
  const netTex = tiled(
    canvasMap(64, 64, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#fc3a22';
      g.fillRect(0, 0, 10, h);
      g.fillRect(0, 0, w, 9);
    }),
    350,
    11,
  );
  const fence = metal(0xffffff, 0.08, 0.94, {
    map: netTex,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    mesh(
      scene,
      shape(248, 1, (u, v) => {
        const d = u * (run + 63) - 14;
        return [side * 11.36, snow(d) + v * 1.28, -d];
      }),
      fence,
    );
    for (let d = 0; d < run + 49; d += 4.96) {
      b.disc(side * 11.39, snow(d) + 0.69, -d, 0.043, 1.54, 0xfa4417, 6);
      if (d % 26 < 5) b.box(side * 11.27, snow(d) + 0.69, -d, 0.13, 1.2, 3.6, 0x1051a4, -0.31);
    }
  }
  const label = metal(0xffffff, 0.0, 0.72, { map: textile('FINISH', '#041b5c', '#ffffff') });
  for (const side of [-1, 1]) b.box(side * 6, snow(run) + 2.85, -run, 0.63, 5.84, 0.61, 0x155be7);
  b.box(0, snow(run) + 5.33, -run, 12.64, 1.36, 0.66, label);
  b.flush();
}
export function landscape(ctx) {
  const u = uniforms({ reach: 0, paceD: 0, compare: 0 });
  const backdrop = mountRange(ctx);
  decor(ctx);
  piste(ctx, u);
  return (s, m) => {
    backdrop.position.set(0, m.lead.y, -m.lead.d);
    u.reach.value = m.lead.d;
    u.paceD.value = m.other.d;
    u.compare.value = +s.ghost;
  };
}

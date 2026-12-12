/* SPDX-License-Identifier: MIT */
import { T, mount, mesh, shape, canvasMap, metal, lathe, tau } from '../../shared/prism/objects.js';
import { groups, sag } from './tracer.js';
const dark = 0x151a20;
function engrave(index) {
  return canvasMap(2048, 160, (g, w, h) => {
    g.fillStyle = index === 5 ? '#353739' : '#191c22';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    for (let j = 0; j < 4; j++) {
      if (index === 0 || index === 5) {
        g.fillStyle = '#f0f0ef';
        g.font = '600 46px sans-serif';
        g.fillText(index === 0 ? 'OPTICA  50 mm' : '1 : 1.4     ⌀ 78', j * 512 + 256, 101);
      } else {
        for (let i = 0; i < 26; i++) {
          const x = (i / 26 + j) * 512;
          g.fillStyle = i === 0 ? '#fb522a' : '#bec2c4';
          g.fillRect(x - 1, 0, i % 5 ? 2 : 4, i % 5 ? 26 : 48);
        }
        g.font = '500 49px sans-serif';
        ['1.4', '2.8', '5.6', '11', '16'].forEach((v, i) =>
          g.fillText(v, 54 + j * 512 + 94 * i, 117),
        );
      }
    }
  });
}
function faceLabel() {
  return canvasMap(1024, 1024, (g, w, h) => {
    g.translate(512, 512);
    g.fillStyle = '#15181b';
    g.fillRect(-512, -512, 1024, 1024);
    const s =
      ' +   O P T I C A     A S P H    •     1 : 1.4    /    50 mm     •     Ø 78     •    No.  0306     ';
    g.fillStyle = '#e4edf3';
    g.font = '500 25px sans-serif';
    for (let i = 0; i < s.length; i++) {
      g.fillText(s[i], 0, -471);
      g.rotate(tau / s.length);
    }
  });
}
const glassVertex = `varying vec3 n,d;varying vec2 uv0;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;d=-v.xyz;uv0=uv;gl_Position=projectionMatrix*v;}`;
const glassFragment = `varying vec3 n,d;varying vec2 uv0;uniform float rayMode,side,film;
 void main(){
 vec3 N=normalize(n),V=normalize(d);
 float facing=abs(dot(N,V));float edge=pow(1.-facing,2.);
 vec3 R=reflect(-V,N);
 float flash=exp(-pow(abs(R.y+.46*R.x-.52)*9.,2.))*smoothstep(-.5,.5,-R.x+.33);
 float glint=exp(-pow(abs(R.x-.5)*13.,2.))*smoothstep(-.5,1.,R.y);
 float iris=smoothstep(.82,.99,uv0.y);
 vec3 shine=mix(vec3(.007,.019,.044),vec3(.107,.014,.157),.5+.5*cos(uv0.y*7.+film+R.x));
 shine+=mix(vec3(.007,.187,.276),vec3(.146,.045,.325),film)*(.21+edge+iris*.384);
 shine+=vec3(.85,.93,1.05)*flash+vec3(.18,.62,.57)*glint;
 shine+=vec3(.38,.65,.82)*pow(1.-abs(dot(V,N)),4.);
 float alpha=.157+.51*edge+.31*flash+.23*iris;
 gl_FragColor=vec4(shine,mix(alpha,.39,rayMode));
}`;
export function build(ctx) {
  const { scene } = ctx,
    steel = metal(0xa7abb3, 0.91, 0.29),
    black = metal(dark, 0.71, 0.4),
    poly = metal(0x313335, 0.41, 0.52),
    red = metal(0xcf3c17, 0.42, 0.34);
  const root = mount(scene),
    cells = [],
    lamellae = [];
  const U = { value: 0 };
  const annulus = (p, x, inner, outer, len, mat) => {
    const k = 0.014;
    const m = mesh(
      p,
      lathe(
        [
          [inner, -len / 2],
          [outer - k, -len / 2],
          [outer, -len / 2 + k],
          [outer, len / 2 - k],
          [outer - k, len / 2],
          [inner, len / 2],
          [inner, -len / 2],
        ],
        116,
      ),
      mat,
      x,
    );
    m.rotation.z = -tau / 4;
    return m;
  };

  for (const [i, [cx, w, r, a, bend]] of groups.entries()) {
    const cell = mount(root, cx);
    cells.push(cell);
    const shell = mount(cell);
    cell.userData.shell = shell;
    const optic = mount(cell);
    cell.userData.optic = optic;
    const sleeve = mount(shell);
    cell.userData.sleeve = sleeve;
    const outer = [2.43, 2.38, 2.29, 2.17, 2.08, 1.87][i],
      W = [1.21, 1.161, 1.02, 1.12, 1.02, 0.91][i];
    const ring = (x, inner, r, len, mat = black) => annulus(sleeve, x, inner, r, len, mat);
    ring(0, r + 0.024, outer - 0.127, W);
    ring(-W * 0.44, r, 0.0 + outer - 0.041, 0.098, i === 5 ? steel : poly);
    ring(W * 0.436, r, outer - 0.065, 0.073, steel);
    const f = ctx.fabric.batch(sleeve, false);
    if ([0, 2, 4, 5].includes(i)) {
      const mat = metal(0xffffff, 0.31, 0.52, { map: engrave(i) });
      const lens = mesh(
        sleeve,
        new T.CylinderGeometry(outer, outer, 0.43, 148, 1, true),
        mat,
        -0.159,
      );
      lens.rotation.z = 1.57;
      ring(-0.159, outer - 0.144, outer - 0.018, 0.427, poly);
      ring(0.17, outer - 0.19, outer - 0.022, 0.17, i === 0 ? red : black);
      ring(0.284, outer - 0.2, outer - 0.043, 0.043, steel);
    } else {
      ring(0, outer - 0.21, outer - 0.038, W * 0.74, black);
      for (let k = 0; k < 168; k++) {
        const a = (tau * k) / 168;
        f.box(0, Math.cos(a) * outer, Math.sin(a) * outer, W * 0.686, 0.077, 0.049, poly, a);
      }
    }
    if (i === 0) {
      const face = mesh(
        sleeve,
        new T.RingGeometry(r - 0.02, outer - 0.034, 148),
        metal(0xffffff, 0.21, 0.51, { map: faceLabel() }),
        -W * 0.5 - 0.003,
      );
      face.rotation.y = -tau * 0.25;
      for (let k = 0; k < 7; k++) ring(-0.55 + k * 0.046, r - 0.024, r + 0.035, 0.024, poly);
    }
    if (i === 5)
      for (let k = 0; k < 10; k++) {
        const a = (tau * k) / 10;
        f.disc(0.5, Math.sin(a) * 1.61, Math.cos(a) * 1.61, 0.054, 0.074, steel, 12, 0, 0, 1.57);
        f.box(0.54, Math.sin(a) * 1.61, Math.cos(a) * 1.61, 0.013, 0.015, 0.079, black, a);
      }
    f.flush();
    for (const side of [0, 1]) {
      const g = shape(
        96,
        18,
        (u, v) => {
          const x = (side ? 0.5 : -0.5) * w + sag(side ? bend : a, v * r);
          return [x, r * v * Math.cos(u * tau), r * v * Math.sin(u * tau)];
        },
        !!side,
      );
      const mat = new T.ShaderMaterial({
        vertexShader: glassVertex,
        fragmentShader: glassFragment,
        uniforms: { rayMode: U, film: { value: ((i + side) % 3) * 0.4 } },
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        forceSinglePass: true,
      });
      mesh(optic, g, mat, 0, 0, 0, false);
    }
    const edge = mesh(
      optic,
      new T.CylinderGeometry(r, r, w + sag(bend, r) - sag(a, r), 96, 1, true),
      metal(0x779bad, 0.28, 0.23, { side: T.DoubleSide }),
      0.5 * (sag(bend, r) + sag(a, r)),
    );
    edge.rotation.z = 1.57;
  }
  const iris = mount(root),
    caseGroup = mount(iris);
  annulus(caseGroup, -0.06, 1.514, 2.188, 0.74, black);
  annulus(caseGroup, -0.383, 1.59, 2.23, 0.073, steel);
  annulus(caseGroup, 0.32, 1.56, 2.203, 0.097, red);
  annulus(caseGroup, 0.43, 1.47, 2.138, 0.126, poly);
  const f = ctx.fabric.batch(caseGroup, false);
  for (let i = 0; i < 9; i++) {
    const angle = (tau * i) / 9;
    f.disc(
      -0.445,
      Math.cos(angle) * 1.885,
      Math.sin(angle) * 1.885,
      0.101,
      0.1,
      steel,
      20,
      0,
      0,
      1.57,
    );
    f.box(
      -0.501,
      Math.cos(angle) * 1.885,
      Math.sin(angle) * 1.885,
      0.012,
      0.035,
      0.143,
      black,
      angle - 0.34,
    );
    const blade = mesh(
      iris,
      new T.BufferGeometry(),
      metal(i % 2 ? 0x353b45 : 0x414752, 0.7, 0.49, { side: T.DoubleSide }),
    );
    lamellae.push(blade);
  }
  f.flush();
  let lastA, lastBench;
  const update = (s, m, split) => {
    const bench = s.view === 3;
    U.value = +bench;
    cells.forEach((cell, i) => {
      cell.position.x = groups[i][0] + (i - 2.5) * split * 0.802;
      cell.visible = s.view !== 2;
      cell.userData.shell.visible = !bench;
      cell.userData.optic.visible = s.view !== 4 || i < 2;
      if (s.view === 4 && i === 0) cell.userData.sleeve.rotation.x = m.f * 0.018;
      else cell.userData.sleeve.rotation.x = 0;
    });
    caseGroup.visible = !bench;
    if (lastA !== m.aperture || lastBench !== bench) {
      lastBench = bench;
      lastA = m.aperture;
      lamellae.forEach((obj, i) => {
        obj.geometry.dispose();
        obj.geometry = shape(12, 5, (u, v) => {
          const a = ((i + u * 1.034 + v * 0.68) * tau) / 9;
          const r = (lastA / Math.cos(((u - 0.5) * tau) / 9)) * (1 - v) + v * (bench ? 1.64 : 1.91);
          return [u * 0.039 - 0.021 + 0.043 * v, r * Math.sin(a), r * Math.cos(a)];
        });
      });
    }
  };
  return { root, cells, iris, update };
}

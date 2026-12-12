/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mount, mesh, metal } from '../../shared/voyage/fabric.js';

import { seed } from '../../shared/voyage/math.js';
export function detention(ctx) {
  const basin = mount(ctx.scene, 18.5, -12.16, 7.1);
  const b = ctx.fabric.batch(basin);
  for (const d of [-1, 1]) {
    b.box(6.54 * d, 2.32, 0, 0.37, 4.86, 8.73, 0x737e82);
    b.box(6.54 * d, 4.82, 0, 0.63, 0.25, 8.93, 0xa3bcc5);
    b.box(0, 4.76, 4.23 * d, 13.43, 0.24, 0.33, 0x849aa9);
  }
  b.box(0, 2.33, -4.21, 13.21, 4.74, 0.39, 0x304353);
  b.box(0, -0.04, 0, 13.62, 0.31, 8.44, 0x284857);
  const glass = metal(0x3e839e, 0.3, 0.12, { transparent: true, opacity: 0.31 });
  b.box(0, 2.31, 4.21, 12.69, 4.66, 0.19, glass);
  for (let i = -3; i <= 3; i++) b.box(i * 1.995, 2.26, 4.29, 0.16, 4.83, 0.2, 0x8ea9b9);
  for (let k = 0; k < 10; k++) {
    b.box(-6.08, 0.3 + 0.441 * k, 4.49, k % 5 ? 0.41 : 0.64, 0.044, 0.04, 0xf2fbfb);
  }
  for (let h = 0; h < 2; h++) {
    b.disc(3.49 - h * 5.16, 3.64, -3.96, 0.64, 0.32, 0x182738, 24, Math.PI / 2);
    b.hoop(3.49 - h * 5.16, 3.64, -3.76, 0.57, 0.11, 0xa6aeb7);
  }
  b.flush();
  const surfaceMat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, flow: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time,flow;
    varying vec2 uv0;varying vec3 pt;
    void main(){
     vec3 p=position;
     float wave=sin(p.x*4.1+time*2.2)*.038+sin(p.z*3.73-time*1.61)*.034;
     float d=min(length(p.xz-vec2(-1.67,-3.1)),length(p.xz-vec2(3.49,-3.1)));
     p.y+=wave+flow*sin(d*13.-time*6.14)*.19*exp(-d*.6);
     uv0=p.xz;pt=p;
     gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec2 uv0;varying vec3 pt;
     void main(){
       vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
       float light=pow(max(0.,dot(n,normalize(vec3(.22,.93,.28)))),19.);
       gl_FragColor=vec4(vec3(.014,.34,.41)+light*vec3(.15,.68,.54),.87);
     }`,
  });
  const water = mesh(
    basin,
    new T.PlaneGeometry(12.71, 7.99, 102, 68).rotateX(-Math.PI / 2),
    surfaceMat,
    0,
    2,
    0,
    false,
  );
  const fill = mesh(
    basin,
    new T.BoxGeometry(12.69, 1, 8.19),
    metal(0x0797a6, 0.25, 0.32, { transparent: true, opacity: 0.78 }),
    0,
    0,
    0,
    false,
  );
  const random = seed(238),
    coords = [];
  for (let i = 0; i < 4469; i++) {
    const x = (random() - 0.5) * 68,
      z = (random() - 0.5) * 42,
      y = random() * 23;
    coords.push(x, y, z, x, y + 0.59, z);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  const drops = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: surfaceMat.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time;varying float power;
     void main(){
       vec3 p=position;
       float y=p.y-(gl_VertexID%2==1?.59:0.);
       float wrap=mod(y-time*12.,23.);
       p.y=wrap-5.+(gl_VertexID%2==1?.59:0.);
       p.x+=p.y*.11;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       power=smoothstep(-5.,1.,p.y);
     }`,
      fragmentShader:
        'varying float power;uniform float flow;void main(){gl_FragColor=vec4(.48,.83,1.,flow*.64*power);}',
    }),
  );
  ctx.scene.add(drops);
  return {
    basin,
    update(s, m) {
      const depth = 0.06 + 4.48 * m.storage;
      fill.position.y = 0.21 + 0.5 * depth;
      fill.scale.y = depth;
      water.position.y = depth + 0.21;
      surfaceMat.uniforms.time.value = s.t;
      surfaceMat.uniforms.flow.value = m.intensity / 100;
      drops.visible = s.view === 4 || (s.view === 1 && s.rain > 28);
    },
  };
}

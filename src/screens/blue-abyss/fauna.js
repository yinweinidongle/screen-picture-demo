/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { lathe, mount, contour } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
export const shoalCenter = [-6.9, 0.86, -3.84];
export function life(ctx) {
  const random = seed(193);
  const root = mount(ctx.scene, ...shoalCenter);
  const clock = { value: 0 };
  const shape = lathe(
    [
      [0.001, 0.83],
      [0.22, 0.808],
      [0.439, 0.756],
      [0.61, 0.65],
      [0.72, 0.52],
      [0.808, 0.28],
      [0.779, 0.17],
      [0.682, 0.128],
      [0.589, 0.156],
      [0.445, 0.212],
      [0.24, 0.34],
      [0.001, 0.39],
    ],
    58,
  );
  const uniform = { time: clock };
  const define = `uniform float time;
 varying float mask,angle,phase;varying vec3 tone;
 void deform(inout vec3 p){
   phase=time*1.85+float(gl_InstanceID)*1.77;
   p.y+=.11*sin(phase*.7);
   float f=max(0.,.92-p.y);
   float pump=.08*sin(phase+f*.61);
   p.xz*=1.+(pump+.045*cos(12.*atan(p.z,p.x)+phase*.18))*min(1.,f*1.7);
   p.x+=max(.0,-p.y)*.16*sin(p.y*3.-phase);
   p.z+=max(.0,-p.y)*.11*cos(p.y*3.-phase*.8);
   tone=mix(vec3(.079,.74,1.),vec3(.62,.24,1.),.47+.5*sin(float(gl_InstanceID)*7.04));
 }`;
  const mat = new T.ShaderMaterial({
    uniforms: uniform,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      define +
      `varying vec3 n,v;
    void main(){
      vec3 a=position;deform(a);
      vec4 eye=modelViewMatrix*instanceMatrix*vec4(a,1.);
      mask=position.y;angle=uv.x;n=normalMatrix*normal;v=-eye.xyz;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `varying float mask,angle,phase;varying vec3 tone,n,v;
   void main(){
     float edge=pow(1.-abs(dot(normalize(n),normalize(v))),2.1);
     float rib=pow(.5+.5*cos(angle*75.39822),14.);
     float brim=exp(-38.*abs(mask-.175));
     float core=exp(-78.*abs(mask-.39));
     float pulse=.56+.34*sin(phase);
     float f=(.085+edge*.82+rib*.2+brim*.61+core*.32)*pulse;
     gl_FragColor=vec4(tone*f+rib*vec3(.031,.005,.01),.71);
   }`,
  });
  const instances = 27,
    medusa = new T.InstancedMesh(shape, mat, instances);
  const rows = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * tau;
    const len = 0.97 + random() * 1.92;
    const r = 0.29 + random() * 0.39;
    for (let j = 0; j < 27; j++) {
      const pair = [];
      for (let k = 0; k < 2; k++) {
        const f = (j + k) / 27;
        pair.push(
          Math.cos(a + f * 0.43) * r * (1 - 0.56 * f) + 0.04 * Math.sin(a + f * 12),
          0.24 - len * f,
          Math.sin(a + f * 0.45) * r * (1 - 0.46 * f),
        );
      }
      rows.push(...pair);
    }
  }
  const fibers = new T.InstancedBufferGeometry();
  fibers.setAttribute('position', new T.Float32BufferAttribute(rows, 3));
  fibers.setAttribute('transform', new T.InstancedBufferAttribute(medusa.instanceMatrix.array, 16));
  fibers.instanceCount = instances;
  const fringe = new T.LineSegments(
    fibers,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: uniform,
      vertexShader:
        define +
        `attribute mat4 transform;
     void main(){vec3 p=position;deform(p);mask=smoothstep(-2.66,.44,position.y);
       gl_Position=projectionMatrix*modelViewMatrix*transform*vec4(p,1.);}`,
      fragmentShader: `varying vec3 tone;varying float mask,phase;void main(){
      gl_FragColor=vec4(tone,mask*(.36+.27*sin(mask*14.+phase)));
    }`,
    }),
  );
  const objs = Array.from({ length: instances }, (_, i) => {
    const o = new T.Object3D();
    o.scale.setScalar(i === 0 ? 1.22 : 0.28 + 0.54 * random());
    o.position.set(
      i === 0 ? 0 : (random() - 0.73) * 13,
      i === 0 ? -0.4 : random() * 5.5 - 2,
      i === 0 ? 0 : -random() * 8,
    );
    return o;
  });
  root.add(medusa, fringe);
  medusa.frustumCulled = fringe.frustumCulled = false;
  const school = mount(ctx.scene);
  const profile = [
    [-0.67, 0.19, 0.018],
    [-0.58, 0.088, 0.028],
    [-0.49, 0.043, 0.026],
    [-0.33, 0.073, 0.05],
    [-0.08, 0.14, 0.096],
    [0.13, 0.16, 0.097],
    [0.35, 0.096, 0.084],
    [0.48, 0.032, 0.044],
    [0.5, 0.002, 0.003],
  ];
  const fishShape = contour(
    profile.map(([x, h, d]) =>
      Array.from({ length: 12 }, (_, i) => [
        x,
        h * Math.cos((i * tau) / 12),
        d * Math.sin((i * tau) / 12),
      ]),
    ),
  );
  const fishMat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: uniform,
    vertexShader: `uniform float time;varying vec3 color;void main(){
    vec3 p=position;
    p.z+=smoothstep(.05,.74,-p.x)*sin(time*7.6+p.x*4.+float(gl_InstanceID))*.175;
    color=mix(vec3(.106,.27,.31),vec3(.016,.038,.07),smoothstep(-.145,.044,p.y));
    color+=vec3(.34,.37,.14)*exp(-abs(p.y+.041)*94.);
    color*=.3+.67*abs(normal.y);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`,
    fragmentShader: `varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`,
  });
  const total = 132;
  const fish = new T.InstancedMesh(fishShape, fishMat, total);
  school.add(fish);
  fish.frustumCulled = false;
  const flock = Array.from({ length: total }, (_, i) => [
    random() * tau,
    random() * 4 - 1.49,
    random() * 3.9 + 8,
    random() * 0.52 + 0.13,
  ]);
  const tmp = new T.Object3D();
  return {
    root,
    update(s, m) {
      clock.value = s.t;
      root.visible = school.visible = !m.surface && s.view !== 4;
      objs.forEach((o, i) => {
        o.rotation.z = 0.112 * Math.cos(s.t * 0.72 + i * 1.15);
        o.updateMatrix();
        const matrix = o.matrix;
        matrix.elements[13] += 0.26 * Math.sin(s.t * 0.635 + i * 0.84);
        matrix.elements[12] += 0.29 * Math.sin(s.t * 0.24 + i * 0.3);
        medusa.setMatrixAt(i, matrix);
      });
      medusa.instanceMatrix.needsUpdate = true;
      fibers.attributes.transform.needsUpdate = true;
      for (let i = 0; i < total; i++) {
        const [angle, height, r, size] = flock[i],
          t = s.t * (i < 81 ? 0.087 : -0.063) + angle;
        tmp.position.set(
          r * Math.cos(t) + 2,
          height + Math.sin(t * 4) * 0.41 + 2.65,
          Math.sin(t) * r - 10.47,
        );
        tmp.rotation.y = -t - Math.PI / 2 + (i < 81 ? 0 : Math.PI);
        tmp.scale.setScalar(size);
        tmp.updateMatrix();
        fish.setMatrixAt(i, tmp.matrix);
      }
      fish.instanceMatrix.needsUpdate = true;
    },
  };
}

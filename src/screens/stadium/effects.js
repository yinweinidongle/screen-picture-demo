/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, mount, glints } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
import { oval, zones } from './attendance.js';
export function beams(ctx) {
  const parent = mount(ctx.scene);
  const axes = [],
    flares = [],
    inks = [0x45e6ff, 0xc368ff, 0xff4f99, 0x5684ff];
  const shape = new T.CylinderGeometry(0.13, 4.17, 1, 16, 1, true);
  shape.translate(0, -0.5, 0);
  const shaders = inks.map(
    (value) =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.FrontSide,
        blending: T.AdditiveBlending,
        uniforms: { energy: { value: 1 }, hue: { value: new T.Color(value) } },
        vertexShader: `varying vec2 st;varying vec3 vNormal,vEye;
     void main(){
       st=uv;vec4 v=modelViewMatrix*vec4(position,1.);vNormal=normalMatrix*normal;vEye=-v.xyz;
       gl_Position=projectionMatrix*v;
     }`,
        fragmentShader: `varying vec2 st;varying vec3 vNormal,vEye;uniform vec3 hue;uniform float energy;
     void main(){
      float k=abs(dot(normalize(vNormal),normalize(vEye)));
      float v=pow(st.y,1.3);
      gl_FragColor=vec4(hue,energy*(.032+.44*v)*smoothstep(0.,.72,k)*smoothstep(.0,.089,st.y));
     }`,
      }),
  );
  const disc = new T.PlaneGeometry(12.5, 12.5);
  const pool = inks.map(
    (value) =>
      new T.ShaderMaterial({
        uniforms: { color: { value: new T.Color(value) }, energy: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 st;uniform vec3 color;uniform float energy;void main(){float d=length(st-.5);gl_FragColor=vec4(color,energy*(1.-smoothstep(.16,.5,d))*.41);}',
      }),
  );
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28,
      src = oval(a, 1.08, 37.23);
    const beam = mesh(parent, shape, shaders[i % 4], ...src, false);
    const spot = mesh(parent, disc, pool[i % 4], 0, 0.19, 0, false);
    spot.rotation.x = -Math.PI / 2;
    flares.push([...src, 18.61, inks[i % 4]]);
    axes.push({ beam, spot, a });
  }
  const glows = glints(parent, flares, ctx.pixels, 1.26);
  const down = new T.Vector3(0, -1, 0),
    v = new T.Vector3();
  return {
    update(s, m) {
      parent.visible = s.light === 1;
      if (!parent.visible) return;
      for (const { beam, spot, a } of axes) {
        const phase = s.t * 0.62;
        const x = Math.sin(a + phase) * 37 + 6.2 * Math.sin(a * 4 + phase * 2.7);
        const z = Math.cos(a + phase) * 22 + 5.3 * Math.sin(a * 3 - phase * 2.4);
        spot.position.set(x, 0.196, z);
        v.subVectors(spot.position, beam.position);
        beam.scale.y = v.length();
        beam.quaternion.setFromUnitVectors(down, v.normalize());
      }
      glows.material.uniforms.power.value = (1.46 * m.brightness) / 0.32;
      for (let i = 0; i < 4; i++) {
        const val = ((0.91 + 0.27 * Math.sin(2.33 * s.t + i * 1.57)) * s.level) / 118;
        pool[i].uniforms.energy.value = val;
        shaders[i].uniforms.energy.value = val;
      }
    },
  };
}
export function pedestrianFlow(ctx) {
  const num = 300,
    positions = [],
    attr = [],
    idx = [],
    random = seed(2086);

  for (const [i, zone] of zones.entries()) {
    const { a } = zone;
    for (let k = 0; k < num; k++) {
      const bias = random() * 2 - 1;
      const p = oval(a + bias * 0.036, 36.45, 0.65),
        q = oval(a + bias * 0.044, 70, 1.01);
      positions.push(...p);
      attr.push(...q);
      idx.push(i, random(), (k + 0.5) / num, bias);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('destination', new T.Float32BufferAttribute(attr, 3));
  g.setAttribute('info', new T.Float32BufferAttribute(idx, 4));
  const uniforms = {
    clock: { value: 0 },
    rates: { value: new Float32Array(8) },
    pixels: ctx.pixels,
  };
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 destination;attribute vec4 info;uniform float rates[8],clock,pixels;
   varying vec3 tint;
   void main(){
     float offset=fract(info.y+clock*(.162+.023*info.w));
     vec3 p=mix(position,destination,offset);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(pixels*.305*projectionMatrix[1][1]/max(1.,-v.z),1.84,10.);
     tint=mix(vec3(.048,.84,.53),vec3(.55,1.,1.),info.z);
     tint*=step(info.z,rates[int(info.x)])*smoothstep(0.,.05,offset)*(1.-smoothstep(.91,1.,offset));
   }`,
    fragmentShader: `varying vec3 tint;void main(){
      vec2 d=2.*gl_PointCoord-1.;float r=dot(d,d);
      gl_FragColor=vec4(tint,exp(-4.*r)+.79*exp(-17.*r));
   }`,
  });
  const points = new T.Points(g, m);
  points.frustumCulled = false;
  ctx.scene.add(points);
  return {
    update(s, m) {
      points.visible = s.mode === 1;
      uniforms.clock.value = m.minutes * 2.63;
      m.districts.forEach((z, i) => (uniforms.rates.value[i] = z.rate / num));
    },
  };
}

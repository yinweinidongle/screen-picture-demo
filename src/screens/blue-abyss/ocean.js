/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { contour, mount, mesh, tiled, glints, metal, lit } from '../../shared/voyage/fabric.js';
import { seed, tau } from '../../shared/voyage/math.js';
import { terrain, vents } from './survey.js';
const noise = `
float hash(vec2 p){vec3 k=fract(p.xyx*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`;
export function below(ctx) {
  const { scene, pixels } = ctx;
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { clock: { value: 0 }, deep: { value: 1 } },
    vertexShader: `varying vec3 p;
   void main(){p=position;vec4 t=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=t.xyww;}`,
    fragmentShader:
      noise +
      `varying vec3 p; uniform float deep,clock;
   void main(){
     vec3 d=normalize(p);
     float above=smoothstep(-.51,1.,d.y);
     float glow=clamp(dot(d,normalize(vec3(-.5,.65,-.37))),0.,1.);
     float floorFog=1.-smoothstep(-.4,.32,d.y);
     vec3 c=mix(vec3(.001,.018,.036),vec3(.003,.175,.235),above);
     vec2 f=d.xz/(1.12+max(-.83,d.y));
     vec2 uv=vec2((f.x-.22*f.y)*57.+clock*.28, f.y*.9+clock*.07);
     float shaft=.5*noise(uv)+.33*noise(uv*1.4)+.16*noise(uv*3.3);
     float streak=max(0.,(shaft-.29)*2.36);
     c+=vec3(.018,.33,.36)*pow(glow,5.)*(.48+.88*streak);
     vec2 water=d.xz/max(.079,d.y);
     float ripple=noise(water*vec2(12.,23.)+clock*.64)*.7+noise(water*vec2(34.,53.)-clock*.76)*.3;
     vec3 caustic=vec3(.26,.81,1.)*pow(ripple,2.)*smoothstep(-.02,.48,d.y);
     c+=caustic*(1.-deep)*1.73;
     c*=mix(1.4,.36,deep)*(1.-floorFog*.38);
     gl_FragColor=vec4(c,1.);
   }`,
  });
  const dome = mesh(scene, new T.SphereGeometry(1, 46, 24), sky, 0, 0, 0, false);
  dome.frustumCulled = false;
  dome.renderOrder = 7;
  const points = [],
    random = seed(290);
  for (let i = 0; i < 5400; i++)
    points.push((random() - 0.5) * 54, random() * 25 - 8, (random() - 0.5) * 54);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const specs = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: sky.uniforms.clock, pixels, origin: { value: new T.Vector3() } },
      vertexShader: `uniform float time,pixels;uniform vec3 origin;varying float value;
      void main(){
       vec3 p=position;
       p.y=mod(p.y-time*.09,25.)-7.;
       p.x+=.64*sin(p.y*.64+time*.26)+.7*sin(time*.35+p.z*.3);
       p.z+=sin(time*.28+p.y)*.43;
       vec4 v=modelViewMatrix*vec4(p,1.);
       float l=length(p-origin);
       value=(.13+.94*exp(-l*.17))*(.3+.7*fract(sin(position.x*32.34)*1415.13));
       value*=smoothstep(0.,1.8,-v.z)*(1.-smoothstep(14.,38.,-v.z));
       gl_PointSize=clamp(pixels*(.015+value*.05)/max(.4,-v.z),1.,9.);
       gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `varying float value;void main(){
       float r=distance(gl_PointCoord,vec2(.5));
       gl_FragColor=vec4(.61,.91,1.,value*(1.-smoothstep(.08,.49,r)));
    }`,
    }),
  );
  scene.add(specs);
  return (s, m) => {
    const show = !m.surface && s.view !== 4;
    dome.visible = show;
    specs.visible = show;
    sky.uniforms.clock.value = s.t;
    sky.uniforms.deep.value = 1 - Math.exp(-m.depth / 375);
    specs.material.uniforms.origin.value.set(m.x, m.y, m.z);
  };
}
function ventPlumes(ctx, root) {
  const random = seed(160);
  const plumes = new T.BufferGeometry();
  const positions = [],
    phase = [];
  for (const [x, z, h, r] of vents) {
    const y = terrain(x, z) + h;
    for (let j = 0; j < 72; j++) {
      positions.push(x, y, z);
      phase.push(random(), random() - 0.5, r * (0.64 + random()));
    }
  }
  plumes.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  plumes.setAttribute('seed', new T.Float32BufferAttribute(phase, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, pixels: ctx.pixels },
    vertexShader: `attribute vec3 seed;uniform float time,pixels;varying float opacity,age,ofs;
   void main(){
    age=fract(seed.x+time*.097*(.98+seed.y*.19));
    float swell=.125+age*1.24;
    vec3 p=position;
    p.y+=age*(8.6+seed.z*2.);
    p.x+=age*age*3.5+sin(p.y*1.04+time*.4)*swell*.64+seed.y*swell;
    p.z+=age*age*.64+cos(seed.x*45.)*swell;
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((.66+age*4.8)*pixels*seed.z/max(.1,-v.z),1.,356.);
    opacity=.76*(1.-smoothstep(.23,1.,age))*smoothstep(.0,.044,age);ofs=seed.y*4.+time*.19;
   }`,
    fragmentShader:
      noise +
      `varying float opacity,age,ofs;void main(){
   vec2 pt=gl_PointCoord-.5;
   float dust=noise(pt*7.+ofs)*.7+noise(pt*19.-ofs)*.3;
   float mask=1.-smoothstep(.04,.5,length(pt)+.19*(dust-.5));
   gl_FragColor=vec4(mix(vec3(.019,.047,.058),vec3(.11,.21,.27),age*dust),opacity*mask*(.54+.85*dust));
 }`,
  });
  const cloud = new T.Points(plumes, material);
  cloud.frustumCulled = false;
  root.add(cloud);
  return (t) => {
    material.uniforms.time.value = t;
  };
}
export function seabed(ctx) {
  const { scene, fabric, pixels } = ctx,
    world = mount(scene),
    rng = seed(367),
    floor = mount(world);
  const stones = tiled(ctx.texture('rock'), 1, 1);
  const sand = tiled(ctx.texture('sand'), 8, 8);
  const seafloor = new T.PlaneGeometry(74, 74, 208, 208);
  seafloor.rotateX(-Math.PI / 2);
  const p = seafloor.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, terrain(p.getX(i), p.getZ(i)));
  seafloor.computeVertexNormals();
  const surface = metal(0x9abcc6, 0.07, 0.91, { map: sand, bumpMap: sand, bumpScale: 0.32 });
  mesh(floor, seafloor, surface, 0, 0, 0, false);
  const b = fabric.batch(floor, false);
  const rock = metal(0xffffff, 0.13, 0.85, { map: stones, bumpMap: stones, bumpScale: 0.098 });
  for (let k = 0; k < 5; k++) {
    const geo = new T.IcosahedronGeometry(1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const f =
        0.88 +
        0.23 * Math.sin(8.3 * pos.getX(i) + k * 3.71 + 2.3 * pos.getY(i) - pos.getZ(i) * 4.7);
      pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f);
    }
    geo.computeVertexNormals();
    for (let i = 0; i < 175; i++) {
      const a = tau * rng(),
        r = 2 + 26 * rng(),
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      const radius = 0.11 + Math.pow(rng(), 3) * 1.19 + Math.max(0, r - 14) * 0.233;
      const h = radius * (0.71 + rng() * 1.28);
      b.custom(
        geo,
        x,
        terrain(x, z) - 0.2 * radius,
        z,
        radius,
        h,
        radius * (0.5 + rng()),
        [rock, 0x819fab],
        rng() * 0.4,
        rng() * 6,
        0.13,
      );
    }
  }
  const lights = [];
  for (const [x, z, h, r] of vents) {
    const y = terrain(x, z);
    const levels = [];
    for (let i = 0; i <= 15; i++) {
      const f = i / 15;
      levels.push(
        Array.from({ length: 17 }, (_, j) => {
          const a = (tau * j) / 17,
            rad =
              r * (1.18 - 0.86 * Math.sqrt(f)) * (1 + 0.19 * Math.sin(7 * a + f) + rng() * 0.32);
          return [
            x + Math.sin(a) * rad + 0.12 * Math.sin(f * 6),
            y + f * h + rng() * 0.113 - 0.06,
            z + Math.cos(a) * rad,
          ];
        }),
      );
    }
    const rockmat = metal(0x879e9a, 0.23, 0.78, {
      side: T.DoubleSide,
      map: stones,
      bumpMap: stones,
      bumpScale: 0.14,
    });
    mesh(floor, contour(levels), rockmat);
    b.disc(x, y + h - 0.076, z, r * 0.284, 0.04, 0x141416);
    for (let i = 0; i < 13; i++) {
      const theta = rng() * tau;
      const rad = r * (0.56 + rng() * 0.42);
      const k = h * (0.29 + 0.49 * rng());
      b.ball(
        x + rad * Math.cos(theta),
        y + k * 0.3,
        z + rad * Math.sin(theta),
        r * 0.27,
        k * 0.64,
        r * 0.36,
        [rock, 0xb9aa83],
        9,
        0.14,
        0,
        0.18,
      );
    }
  }
  const glower = lit(0x45d9de, 0.85);
  const coral = lit(0xff825e, 0.74);
  for (let i = 0; i < 48; i++) {
    const x = rng() * 25 - 11,
      z = rng() * 17 - 9;
    const hot = x > 4 && z < 0;
    for (let j = 0; j < (hot ? 29 : 18); j++) {
      const px = x + rng() * 0.56,
        pz = z + rng() * 0.48,
        y = terrain(px, pz);
      const l = 0.22 + rng() * (hot ? 1.2 : 0.5);
      const tip = [px + (rng() - 0.5) * l * 0.49, y + l, pz + (rng() - 0.5) * 0.21];
      b.pipe([px, y - 0.12, pz], tip, 0.019 + rng() * 0.022, hot ? 0xb4a7a7 : 0x194f57, 5);
      b.ball(...tip, 0.038, 0.08, 0.038, hot ? coral : glower, 5);
      if (j % 4 === 0) lights.push([...tip, 0.49, hot ? 0xff6a32 : 0x2bbcff]);
    }
  }
  b.flush();
  glints(floor, lights, pixels, 1.14);
  const smoke = ventPlumes(ctx, floor);
  const scanning = mount(world);
  const m = new T.ShaderMaterial({
    uniforms: { wave: { value: 0 } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(0.,.046,0.),1.);}`,
    fragmentShader: `uniform float wave;varying vec3 p;void main(){
      float r=length(p.xz);
      vec2 d=abs(fract(p.xz*.84-.5)-.5)/max(fwidth(p.xz*.84),vec2(.001));
      float grid=1.-min(min(d.x,d.y),1.);
      float isoline=1.-smoothstep(.05,.23,abs(fract(p.y)-.5));
      float bright=exp(-abs(r-wave*29.)*1.4);
      vec3 tone=mix(vec3(.006,.18,.64),vec3(.014,.87,.63),smoothstep(-5.,4.,p.y));
      gl_FragColor=vec4(tone*(.17+grid*.44+isoline*.22+bright*2.1),1.-smoothstep(22.,31.,r));
    }`,
  });
  mesh(scanning, seafloor, m, 0, 0, 0, false);
  // Fan of pings terminating on the same sampled seabed rendered above.
  const lines = new T.BufferGeometry();
  const coords = new Float32Array(58 * 6);
  lines.setAttribute('position', new T.BufferAttribute(coords, 3));
  const fan = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      color: 0x2affec,
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  fan.frustumCulled = false;
  scanning.add(fan);
  return {
    world,
    frame(s, v) {
      world.position.y = -v.offset;
      world.visible = !v.surface && v.offset < 66;
      scanning.visible = s.view === 4;
      m.uniforms.wave.value = v.ping;
      smoke(s.t);
      if (scanning.visible) {
        for (let i = 0; i < 58; i++) {
          const a = (i / 57 - 0.5) * 1.6 + s.t * 0.64,
            r = v.ping * 29;
          const x = Math.cos(a) * r,
            z = Math.sin(a) * r;
          coords.set([v.x, v.y - 1, v.z, x, terrain(x, z), z], i * 6);
        }
        lines.attributes.position.needsUpdate = true;
      }
    },
  };
}

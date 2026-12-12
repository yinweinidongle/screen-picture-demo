/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { V, mesh } from './fabric.js';
import { clamp, mix, seed, tau } from './math.js';
// An inexpensive linear HDR light field for metal and coated surfaces.
// Prefiltering is left to Three's PMREM cache.
export function lightField(scene, indoor = false) {
  const w = 256,
    h = 128,
    pixels = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const y = Math.sin((j / h - 0.5) * Math.PI);
    for (let i = 0; i < w; i++) {
      const a = (i / w) * tau;
      const idx = (j * w + i) * 4;
      const horizon = Math.exp(-Math.abs(y) * 8);
      const bank = Math.pow(Math.max(0, Math.cos(a - 0.8)), 22);
      let r, g, b;
      if (indoor) {
        const plate = Math.max(Math.cos(a * 6), 0) ** 16;
        const strip = (y > 0.4 && y < 0.54 ? 3.5 : 0) + (y > 0.79 && y < 0.95 ? 1.2 : 0);
        const v =
          0.038 +
          0.11 * horizon +
          0.8 * plate * (y > -0.11 && y < 0.55) +
          strip * (0.25 + 0.94 * plate);
        r = v * 0.63;
        g = v * 0.81;
        b = v * 1.13;
      } else {
        const sky = y > 0 ? 0.58 + y * 0.22 : 0.085;
        r = 0.46 * sky + (0.4 + 4 * bank) * horizon;
        g = 0.72 * sky + (0.38 + 2 * bank) * horizon;
        b = sky + (0.32 + 0.68 * bank) * horizon;
      }
      pixels[idx] = T.DataUtils.toHalfFloat(r);
      pixels[idx + 1] = T.DataUtils.toHalfFloat(g);
      pixels[idx + 2] = T.DataUtils.toHalfFloat(b);
      pixels[idx + 3] = 0x3c00;
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  scene.environment = map;
  return map;
}
export function keyLight(
  ctx,
  {
    pos = [60, 70, 40],
    target = [0, 0, 0],
    radius = 60,
    color = 0xffefdc,
    strength = 2,
    normalBias = 0.045,
    resolution = 2048,
    freeze = false,
  } = {},
) {
  const { scene, display } = ctx;
  const sun = new T.DirectionalLight(color, strength);
  sun.position.copy(V(pos));
  sun.target.position.copy(V(target));
  scene.add(sun, sun.target);
  if (radius > 0) {
    display.shadowMap.enabled = true;
    sun.castShadow = true;
    const size = ctx.cheap ? 512 : ctx.embedded ? 1024 : resolution;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.bias = -0.00016;
    sun.shadow.normalBias = normalBias;
    sun.shadow.radius = 2;
    sun.shadow.autoUpdate = !freeze;
    sun.shadow.needsUpdate = true;
    Object.assign(sun.shadow.camera, {
      near: 0.05,
      far: sun.position.distanceTo(sun.target.position) + radius * 2,
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
    });
    sun.shadow.camera.updateProjectionMatrix();
  }
  return sun;
}
export function outside(
  ctx,
  {
    heading = -1.95,
    altitude = 0.084,
    density = 0.00123,
    radius = 175,
    center = [0, 0, 0],
    style = 0,
  } = {},
) {
  const { scene, settings, texture } = ctx;
  const dusk = texture('sunset'),
    night = texture('night');
  const dir = new T.Vector3(Math.sin(heading), Math.tan(altitude), Math.cos(heading)).normalize();
  const uniforms = {
    dusk: { value: dusk },
    midnight: { value: night },
    time: { value: 0 },
    dark: { value: 0 },
    sunVec: { value: dir },
    style: { value: style },
  };
  const sky = mesh(
    scene,
    new T.SphereGeometry(1, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
  void main(){
    ray=position;
    vec4 eye=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=eye.xyww;
  }`,
      fragmentShader: `varying vec3 ray;
  uniform float time,dark,style;
  uniform sampler2D dusk,midnight;
  uniform vec3 sunVec;
  float hash(vec2 p){vec3 k=fract(p.xyx*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
  void main(){
   vec3 d=normalize(ray);
   float el=asin(d.y);
   float dx=atan(d.x*sunVec.z-d.z*sunVec.x,dot(d.xz,sunVec.xz));
   float u=.586+.405*sin(dx*.86)+.008*sin(time*.01);
   float v=.005+max(0.,el)*1.22;
   vec3 a=texture2D(dusk,vec2(u,v)).rgb;
   vec3 b=texture2D(midnight,vec2(.55+.43*sin(dx),.06+v*.82)).rgb;
   float fade=smoothstep(1.34,2.37,abs(dx));
   a=mix(a,vec3(.19,.33,.52)*(.2+.8*exp(-el*3.)),.076+fade*.76);
   float horizon=exp(-abs(el)*10.);
   vec3 day=mix(a*.83,vec3(.25,.42,.62)+.12*a,horizon*.33);
   day=mix(day,vec3(.037,.15,.32)+a*.42+vec3(.34,.4,.42)*horizon,style);
   float r=distance(d,sunVec);
   day+=vec3(1.,.53,.22)*(1.12*exp(-r*6.)+1.75*exp(-r*32.));
   day+=vec3(14.,10.,5.)*(1.-smoothstep(.009,.012,r));
   vec3 moon=b*vec3(.017,.045,.23)+vec3(.006,.017,.049)*(.24+horizon);
   vec2 p=d.xz/(.88+abs(d.y))*920.;
   float stars=smoothstep(.997,1.,hash(floor(p)))*exp(-18.*dot(fract(p)-.5,fract(p)-.5))*smoothstep(.09,.34,el);
   moon+=stars*vec3(.6,.8,1.);
   vec3 color=mix(day,moon,dark);
   color=mix(color,mix(vec3(.52,.45,.4),vec3(.015,.031,.064),dark),1.-smoothstep(-.084,.009,el));
   gl_FragColor=vec4(color,1.);
  }`,
    }),
    0,
    0,
    0,
    false,
  );
  sky.frustumCulled = false;
  sky.renderOrder = 4;
  const ambient = new T.HemisphereLight(0xb6d5ff, 0x796457, 1.1);
  scene.add(ambient);
  lightField(scene);
  const sun = keyLight(ctx, {
    pos: V(center)
      .addScaledVector(V([dir.x, 0.55, dir.z]), radius * 2.7)
      .toArray(),
    radius,
    target: center,
    normalBias: radius * 0.0011,
    color: 0xffbe88,
    strength: 3.35,
  });
  const rim = new T.DirectionalLight(0x8bc7ff, 0.66);
  rim.position.set(45, 20, 98);
  scene.add(rim);
  const duskFog = new T.Color(0xd7b9ac).lerp(new T.Color(0xa5c8e9), style);
  const nightFog = new T.Color(0x26385c);
  scene.fog = new T.FogExp2(duskFog, density);
  const sunset = new T.Color(0xffbc80).lerp(new T.Color(0xffedd8), style);
  const twilight = new T.Color(0x92bfff);
  const high = new T.Color(0xafcfff),
    low = new T.Color(0x7183c6);
  function update(t, n) {
    uniforms.time.value = t;
    uniforms.dark.value = n;
    scene.fog.color.copy(duskFog).lerp(nightFog, n);
    sun.color.copy(sunset).lerp(twilight, n);
    sun.intensity = mix(2.95, 0.62, n);
    ambient.color.copy(high).lerp(low, n);
    ambient.intensity = mix(1.04, 0.43, n);
    rim.intensity = mix(0.58, 0.37, n);
    scene.environmentIntensity = mix(0.48, 0.126, n);
    settings.exposure = mix(0.9, 1.18, n);
    settings.bloom = mix(0.205, 0.44, n);
  }
  return { update, uniforms, sun, ambient, rim, sky };
}
export function stars(parent, count = 2600, radius = 800) {
  const random = seed(310),
    positions = [],
    colors = [];
  for (let i = 0; i < count; i++) {
    const theta = random() * tau,
      y = random() * 2 - 1,
      r = Math.sqrt(1 - y * y);
    positions.push(radius * r * Math.cos(theta), y * radius, radius * r * Math.sin(theta));
    const b = 0.07 + Math.pow(random(), 7) * 1.65;
    colors.push(clamp(b * 0.88, 0, 2), b, b * 1.24);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const star = new T.Points(
    geo,
    new T.PointsMaterial({
      vertexColors: true,
      sizeAttenuation: false,
      size: 1.2,
      depthWrite: false,
    }),
  );
  parent.add(star);
  return star;
}

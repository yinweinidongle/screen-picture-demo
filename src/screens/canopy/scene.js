/* SPDX-License-Identifier: MIT */
import { T, noise, uniforms, put, sceneQuad, V, pose } from '../../shared/prism/objects.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { terrain } from './forest.js';
import { plants, shafts, motes } from './understory.js';

function creek(ctx, u) {
  const surface = new Reflector(new T.PlaneGeometry(18, 52, 4, 20), {
    textureWidth: 480,
    textureHeight: 270,
    multisample: 0,
    clipBias: 0.002,
    shader: {
      uniforms: {
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        color: { value: null },
      },
      vertexShader: `uniform mat4 textureMatrix;varying vec3 p;varying vec4 v;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;v=textureMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        noise +
        `uniform sampler2D tDiffuse;uniform float t,night,wet,breeze;varying vec3 p;varying vec4 v;
 void main(){
    vec2 q=p.xz;
    vec2 flow=q-vec2(.118*sin(1.31*q.y),t*.98);
    float swell=fb2(flow*vec2(1.43,2.75)+fb2(q*.96));
    float crest=fb2(flow*vec2(3.56,9.46)+swell*.36);
    vec2 dv=vec2(swell,crest)-.51;
    dv*=.111+breeze*.012;
    vec2 coords=clamp(v.xy/v.w+dv,.001,.999);
    vec3 glass=texture2D(tDiffuse,coords).rgb;
    vec3 V=normalize(cameraPosition-p);
    float fres=.21+.79*pow(1.-abs(V.y),2.);
    vec3 deep=mix(vec3(.013,.037,.025),vec3(.038,.229,.174),swell*crest*2.);
    deep*=1.-night*.76;
    vec3 c=mix(deep,glass,fres);
    c+=smoothstep(.66,.96,crest*.69+swell*.36)*vec3(.57,.71,.66)*(1.-night*.81);
    gl_FragColor=vec4(c,1.);
 }`,
    },
  });
  Object.assign(surface.material.uniforms, u);
  surface.rotation.x = -1.570796;
  surface.position.z = -4;
  surface.renderOrder = 1;
  ctx.scene.add(surface);
  const target = surface.getRenderTarget();
  if (!ctx.display.extensions.has('EXT_color_buffer_float'))
    target.texture.type = T.UnsignedByteType;
  return {
    surface,
    resize(w, h) {
      const f = Math.min(ctx.cheap ? 0.243 : 0.42, 760 / w);
      target.setSize(Math.round(w * f), Math.round(h * f));
    },
    dispose() {
      target.dispose();
    },
  };
}
export function create(ctx) {
  const { scene } = ctx;
  const stone = ctx.texture('rock');
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  const u = uniforms({
    branch: ctx.texture('branch'),
    stone,
    t: 0,
    wet: 0,
    night: 0,
    breeze: 2,
    frost: 0,
    season: 0,
    fall: 0,
    sun: 0.5,
    L: V([0.29, 0.34, -0.96]).normalize(),
  });
  sceneQuad(
    scene,
    noise +
      `uniform float wet,sun,night;uniform vec3 L;
 void main(){
   vec3 n=normalize(ray);
   float h=abs(n.y),d=length(n-L);
   vec3 blue=mix(vec3(.76,.897,.85),vec3(.19,.48,.926),h);
   blue=mix(blue,vec3(.933,.861,.702),wet*.76);
   vec3 solar=vec3(1.24,.876,.39)*exp(-3.45*d)+vec3(4.42,3.16,1.23)*exp(-31.*d);
   vec3 C=mix(blue+solar*(1.-wet),vec3(.011,.055,.123),night);
   gl_FragColor=vec4(C,1.);
 }`,
    u,
  );
  terrain(ctx, u);
  const center = plants(ctx, u);
  const creekFX = creek(ctx, u);
  shafts(ctx, u);
  motes(ctx, u);
  const sun = new T.DirectionalLight(0xffdf99, 2.68),
    ambient = new T.HemisphereLight(0xc8e6ff, 0x785538, 1.05);
  scene.add(sun, ambient);
  Object.assign(ctx.settings, {
    grain: 0.72,
    exposure: 1.13,
    bloom: 0.25,
    ao: 1.11,
    vignette: 1.14,
  });
  return {
    camera(s, m) {
      const d = 0.31 * Math.sin(s.t * 0.12);
      const [x, y, z] = center;
      return [
        pose([0.36 + d, 1.52, 8.7 + d], [0.26, 2.21, -4.31], 57),
        pose([2.63 + 4 * d, 31.22, 12.36], [-3.4, 12.35, -8.77], 56),
        pose([x + 0.96, y + 0.39, z + 1.123], [x, y, z], 45),
        pose([-0.1, 0.51, 1.04 + d], [0.43, 0.26, -3.51], 62),
        pose([-0.75 + d, 1.28, 4.99], [0.26, 1.26, -2.74], 59),
      ][s.view];
    },
    dissolve: () => true,
    limits: (s) => (s.view === 1 ? [0.31, 1.39] : [-0.081, 1.03]),
    fit: () => 1,
    resize: creekFX.resize,
    dispose: creekFX.dispose,
    frame(s, m) {
      u.L.value.set((12 - m.h) * 0.088, 0.134 + 0.682 * m.sun, -0.91).normalize();
      put(u, {
        t: s.t,
        night: m.night,
        sun: m.sun,
        wet: m.wet,
        season: s.season,
        breeze: s.wind / 10,
        frost: +(s.season === 3),
        fall: +(s.season === 2),
      });
      sun.position.copy(u.L.value).multiplyScalar(10);
      sun.intensity = 2.79 - m.night * 2.47;
      ambient.intensity = 1.15 - m.night * 0.89;
      ctx.settings.bloom = 0.252 + m.night * 0.21;
      creekFX.surface.visible = s.view !== 1;
    },
  };
}

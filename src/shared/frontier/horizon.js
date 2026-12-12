/* SPDX-License-Identifier: MIT */
import {
  T,
  sceneQuad,
  uniforms,
  mistTexture,
  shade,
  mesh,
  shape,
  randomField,
  tau,
  cos,
  sin,
} from './world.js';
export const atmosphere = `
uniform vec3 sun,horizon,blue,glow;
uniform float day,clock;
uniform sampler2D ripples;
float noise2(vec2 p){return texture2D(ripples,p/256.).r;}
float vapour(vec2 p){
 float a=0.,w=.54;
 for(int i=0;i<5;i++){a+=noise2(p)*w;p=mat2(1.62,-1.34,1.34,1.62)*p+12.4;w*=.48;}
 return a;
}
vec3 atmosphere(vec3 r){
 float y=max(0.,r.y),n=clamp(dot(r,sun),0.,1.);
 vec3 air=mix(horizon,blue,pow(1.-exp(-y*4.3),.81));
 air+=glow*(pow(n,8.)*.41+pow(n,62.)*.86+pow(n,530.)*1.22);
 vec2 p=r.xz/max(.037,y+.011)*1.6;
 float cirrus=vapour(p*vec2(.74,1.84)+clock*.006);
 float cloud=smoothstep(.45,.88,cirrus)*smoothstep(.012,.24,y);
 air=mix(air,mix(vec3(.015,.02,.048),vec3(1.46,1.16,.89),day)*(.54+pow(n,3.)*.91),cloud*.83);
 air+=glow*(22.*smoothstep(.99983,.99992,n)+pow(n,7200.)*4.);
 return air;
}`;
export function horizon(ctx, u, { elevation = 1, hills = 3, terrain = 1 } = {}) {
  const { scene } = ctx;
  u.ripples = { value: mistTexture(256, 375) };
  sceneQuad(
    scene,
    atmosphere +
      `
 void main(){
 vec3 dir=normalize(ray);
 vec3 rgb=atmosphere(dir);
 float edge=exp(-abs(dir.y)*37.);
 gl_FragColor=vec4(rgb+glow*edge*.045,1.);
 }`,
    u,
  );
  for (let j = 0; j < hills; j++) {
    const ridge = randomField(7, 38617 + j * 713),
      radius = 255 + j * 82;
    const geo = shape(760, 15, (a, b) => {
      const x = cos(tau * a),
        z = sin(tau * a),
        k = 1.8 + 2.3 * ridge(x * 3, z * 3, 4);
      const h = 6 + 12 * k + 22 * ridge(x * 13, z * 13) + 20 * j;
      const r = radius - (1 - b) * 64 + 24 * ridge(x * 17 + b, z * 17, 4);
      return [
        x * r,
        -4 + elevation * (b * b * Math.max(9, h) + 8 * b * ridge(x * 46, z * 46 + b * 3)),
        r * z,
      ];
    });
    const mat = shade(
      { ...u, level: { value: j }, terrain: { value: terrain } },
      `varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      atmosphere +
        `
    uniform float level,terrain;varying vec3 p,n;
    void main(){
     vec3 dir=normalize(p-cameraPosition);
     float h=clamp(dot(normalize(n)*sign(n.y),sun),0.,1.);
     float f=noise2(p.xz*.6);
     vec3 ground=mix(vec3(.033,.073,.153),vec3(.26,.145,.109),terrain*day);
     vec3 rgb=ground*(.21+day*.36+h*day*.64)*(.8+.36*f);
     float haze=clamp(.21+.17*level+exp(-max(p.y,0.)*.12)*.4+pow(max(0.,dot(dir,sun)),4.)*.29,.07,.95);
     gl_FragColor=vec4(mix(rgb,horizon+glow*.32,haze)*(.44+.56*day),1.);
    }`,
      { side: T.DoubleSide },
    );
    mesh(scene, geo, mat, 0, 0, 0, false);
  }
}
export function skyUniforms() {
  return uniforms({
    sun: new T.Vector3(),
    horizon: new T.Color(),
    glow: new T.Color(),
    blue: new T.Color(),
    day: 1,
    clock: 0,
  });
}
export function lightSky(u, axis, day, t) {
  u.sun.value.fromArray(axis);
  const d = Math.max(0.0, axis[1]),
    dusk = 1 - Math.min(1, d * 1.49);
  u.day.value = day;
  u.clock.value = t;
  u.horizon.value.setRGB(
    0.028 + (0.97 + 0.11 * dusk) * day,
    0.073 + (0.82 - 0.49 * dusk) * day,
    0.165 + (0.87 - 0.7 * dusk) * day,
  );
  u.blue.value.setRGB(
    0.0017 + 0.033 * day,
    0.006 + (0.24 - 0.16 * dusk) * day,
    0.032 + (0.51 - 0.28 * dusk) * day,
  );
  u.glow.value.setRGB(1.48, 0.97 - 0.51 * dusk, 0.53 - 0.42 * dusk).multiplyScalar(day);
}

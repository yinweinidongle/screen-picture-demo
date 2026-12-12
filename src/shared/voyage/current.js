/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh, V } from './fabric.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// Group like-coloured pipe sleeves into one buffer while preserving the
// local longitudinal UVs. Flow direction and velocity remain controllable.
export function stream(
  parent,
  paths,
  {
    color = 0x35e8fa,
    r = 0.035,
    loops = 4,
    gain = 1,
    soft = false,
    sides = 7,
    closed = false,
    steps = 0,
    transparent = false,
  } = {},
) {
  const pieces = paths.map((p) => {
    const curve = p.isCurve
      ? p
      : new T.CatmullRomCurve3(p.map(V), closed, 'catmullrom', soft ? 0.46 : 0.04);
    return new T.TubeGeometry(curve, steps || Math.max(12, (p.length ?? 16) * 5), r, sides, closed);
  });
  const geometry = mergeGeometries(pieces);
  pieces.forEach((g) => g.dispose());
  const u = {
    tone: { value: new T.Color(color) },
    distanceTravelled: { value: 0 },
    gain: { value: gain },
    loops: { value: loops },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent,
    depthWrite: !transparent,
    side: T.DoubleSide,
    blending: transparent ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `varying vec2 st;varying vec3 n,v;void main(){
     vec4 eye=modelViewMatrix*vec4(position,1.);
     n=normalMatrix*normal;v=-eye.xyz;st=uv;gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `varying vec2 st;varying vec3 n,v;
    uniform float distanceTravelled,gain,loops;uniform vec3 tone;
    void main(){
      float x=fract((st.x-distanceTravelled)*loops);
      float phase=pow(x,4.)*(1.-smoothstep(.936,1.,x));
      float light=pow(1.-abs(dot(normalize(n),normalize(v))),2.);
      vec3 c=tone*(.29+2.8*phase+.64*light)+vec3(.57*pow(phase,4.)+.12*light);
      gl_FragColor=vec4(gain*c,.85);
    }`,
  });
  const tube = mesh(parent, geometry, mat, 0, 0, 0, false);
  return {
    tube,
    u,
    seek: (offset, brightness = gain) => {
      u.distanceTravelled.value = offset % 1;
      u.gain.value = brightness;
    },
  };
}
export function mergePipes(parent, paths, r, mat, sides = 7) {
  const parts = paths.map(
    (p) =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(p.map(V), false, 'catmullrom', 0.48),
        p.length * 4,
        r,
        sides,
        false,
      ),
  );
  const obj = mesh(parent, mergeGeometries(parts), mat, 0, 0, 0, false);
  parts.forEach((p) => p.dispose());
  return obj;
}

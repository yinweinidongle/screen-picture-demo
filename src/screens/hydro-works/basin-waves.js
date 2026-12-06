// The tracer stores metres of surface displacement and m/s of vertical motion.
// Float targets store signed values around zero. RGBA8 uses a byte-exact offset.
export const basinSurfaceGLSL = `
  const vec2 basinOrigin=vec2(-38.,44.), basinSize=vec2(67.,81.);
  uniform float levelZero;
  vec2 basinUV(vec2 p){return clamp((p-basinOrigin)/basinSize,0.,1.);}
  float basinEdge(vec2 p){
    vec2 d=min(p-basinOrigin,basinOrigin+basinSize-p);
    return smoothstep(0.,3.,min(d.x,d.y));
  }
  float basinHeight(sampler2D field,vec2 p){
    return (texture2D(field,basinUV(p)).b-levelZero)*4.*basinEdge(p);
  }`;

// The free surface, detached water and spray use one physical frame per bay.
export function setJumpScale(vector, flow, depth, froude) {
  const strength = Math.min(1.43, Math.sqrt(flow / 450));
  const conjugate = 0.5 * depth * (Math.sqrt(1 + 8 * froude * froude) - 1);
  const wetWidth = Math.min(1, Math.max(0, (flow - 2) / 118));
  vector.set(
    0.72 + 0.65 * wetWidth ** 2 * (3 - 2 * wetWidth),
    1.15 + 0.6 * Math.min(1.2, strength),
    Math.min(0.87, Math.max(0.25, 0.22 + 0.33 * strength + 0.045 * Math.min(conjugate, 4))),
  );
}

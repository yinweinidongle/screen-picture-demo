// Metres and seconds. The resolved gravity waves drive both the forebay surface
// and its monitoring buoy. Shorter wind ripples are shaded in the fragment pass.
export const buoyMooring = { x: 75, z: -119 };
const gravity = 9.81;
const swells = [
  { angle: 0.61, length: 24, height: 0.052, phase: 0.4 },
  { angle: 0.14, length: 13.7, height: 0.036, phase: 1.93 },
  { angle: 0.87, length: 8.1, height: 0.023, phase: 3.2 },
].map(({ angle, length, height, phase }) => {
  const k = (2 * Math.PI) / length;
  return {
    dx: k * Math.cos(angle),
    dz: k * Math.sin(angle),
    omega: Math.sqrt(gravity * k),
    height,
    phase,
  };
});
export function sampleReservoir(x, z, seconds, out) {
  out.set(0, 0, 0);
  for (const w of swells) {
    const angle = x * w.dx + z * w.dz - seconds * w.omega + w.phase;
    out.x += Math.cos(angle) * w.dx * w.height;
    out.y += Math.sin(angle) * w.height;
    out.z += Math.cos(angle) * w.dz * w.height;
  }
  return out;
}
export const reservoirSurfaceGLSL = `
vec3 longWaves(vec2 p,float seconds){
  vec3 waveState=vec3(0.);
  ${swells
    .map(
      (w) => `{
    vec2 k=vec2(${w.dx.toFixed(8)},${w.dz.toFixed(8)});
    float phase=dot(k,p)-seconds*${w.omega.toFixed(8)}+${w.phase.toFixed(4)};
    waveState+=vec3(k.x*cos(phase),sin(phase),k.y*cos(phase))*${w.height.toFixed(4)};
  }`,
    )
    .join('\n')}
  return waveState;
}`;

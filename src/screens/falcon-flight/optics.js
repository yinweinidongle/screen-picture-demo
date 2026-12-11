import * as T from 'three';

// The flight renderer uses a display-referred sky, ACES-lit surfaces and additive
// flames. Copy their resolved MSAA image once, without a readback or an extra
// full-size depth buffer. All scattering is spatial within the current frame.
export function makeOptics(renderer) {
  const vertexShader = `
    varying vec2 st;
    void main(){
      st=position.xy*.5+.5;
      gl_Position=vec4(position.xy,0.,1.);
    }`;
  const camera = new T.Camera();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
  function pass(uniforms, fragmentShader) {
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
    });
    const quad = new T.Mesh(geometry, material);
    quad.frustumCulled = false;
    return quad;
  }
  const pyramid = [4, 8, 16].map(() => new T.WebGLRenderTarget(1, 1, { depthBuffer: false }));
  const blur = {
    image: { value: null },
    stepUV: { value: new T.Vector2() },
    threshold: { value: 0 },
  };
  const filter = pass(
    blur,
    `
    varying vec2 st;
    uniform sampler2D image;
    uniform vec2 stepUV;
    uniform float threshold;
    vec3 sampleLight(vec2 offset){
      vec3 c=texture2D(image,st+stepUV*offset).rgb;
      float peak=max(max(c.r,c.g),c.b);
      return c*mix(1.,smoothstep(.64,1.,peak)*smoothstep(.24,.86,dot(c,vec3(.35,.5,.15))),threshold);
    }
    void main(){
      vec3 a=sampleLight(vec2(1.,1.))+sampleLight(vec2(-1.,1.))
            +sampleLight(vec2(1.,-1.))+sampleLight(vec2(-1.,-1.));
      vec3 b=sampleLight(vec2(1.6,0.))+sampleLight(vec2(0.,1.6))
            +sampleLight(vec2(-1.6,0.))+sampleLight(vec2(0.,-1.6));
      gl_FragColor=vec4((a+b)*.125,1.);
    }`,
  );
  const optics = {
    base: { value: null },
    fine: { value: pyramid[0].texture },
    soft: { value: pyramid[1].texture },
    wide: { value: pyramid[2].texture },
    vent: { value: new T.Vector2() },
    jet: { value: new T.Vector2() },
    clock: { value: 0 },
    power: { value: 0 },
    ratio: { value: 1 },
  };
  const lens = pass(
    optics,
    `
    varying vec2 st;
    uniform sampler2D base,fine,soft,wide;
    uniform vec2 vent,jet;
    uniform float power,clock,ratio;
    void main(){
      vec2 p=st;
      if(power>0.){
        vec2 v=vec2(ratio,1.);
        vec2 axis=(jet-vent)*v,d=(st-vent)*v;
        float a=dot(axis,d)/max(.000001,dot(axis,axis));
        float dist=length(d-axis*a);
        if(a>0. && a<1. && dist<.17){
          float heat=smoothstep(.0,.14,a)*(1.-smoothstep(.47,1.,a))
                    *(1.-smoothstep(.0,.047+.11*a,dist));
          vec2 shimmer=sin(d.yx*151.+sin(d.xy*73.-clock*15.)*1.43-clock*21.);
          p+=.0029*shimmer*heat*power/v;
        }
      }
      vec3 c=texture2D(base,p).rgb;
      vec3 glow=.155*texture2D(fine,st).rgb+.235*texture2D(soft,st).rgb+.31*texture2D(wide,st).rgb;
      // Extend the hottest highlights horizontally without streaking the rest of the frame.
      vec2 anamorphic=vec2(.027/ratio,0.);
      glow+=.073*(texture2D(wide,st-anamorphic).rgb+texture2D(wide,st+anamorphic).rgb);
      c+=glow*(1.-.76*c)*vec3(1.,.92,.86);
      c+=.125*c*(1.-c)*(2.*c-1.);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      gl_FragColor=vec4(c+.005*(grain-.5),1.);
    }`,
  );
  const position = new T.Vector3();
  let resolved;
  function render(state, vehicle, view, w, h) {
    if (!resolved || resolved.image.width !== w || resolved.image.height !== h) {
      resolved?.dispose();
      resolved = new T.FramebufferTexture(w, h);
      resolved.magFilter = resolved.minFilter = T.LinearFilter;
      optics.base.value = resolved;
      pyramid.forEach((target, i) =>
        target.setSize(Math.max(1, w >> (2 + i)), Math.max(1, h >> (2 + i))),
      );
    }
    renderer.copyFramebufferToTexture(resolved);
    for (let i = 0; i < pyramid.length; i++) {
      const target = pyramid[i];
      blur.image.value = i ? pyramid[i - 1].texture : resolved;
      blur.stepUV.value.set(1 / target.width, 1 / target.height).multiplyScalar(i ? 0.68 : 0.25);
      blur.threshold.value = Number(i === 0);
      renderer.setRenderTarget(target);
      renderer.render(filter, camera);
    }
    function project(offset, to) {
      position.copy(vehicle.body.position).addScaledVector(vehicle.axis, -offset).project(view);
      to.set(0.5 + 0.5 * position.x, 0.5 + 0.5 * position.y);
      return position.z < 1 && position.z > -1;
    }
    const visible =
      project(0, optics.vent.value) && project(state.engines === 9 ? 56 : 28, optics.jet.value);
    optics.power.value = visible ? state.throttle : 0;
    optics.ratio.value = w / h;
    optics.clock.value = state.t;
    renderer.setRenderTarget(null);
    renderer.render(lens, camera);
  }
  function dispose() {
    for (const target of pyramid) target.dispose();
    geometry.dispose();
    filter.material.dispose();
    lens.material.dispose();
    resolved?.dispose();
  }
  return { render, dispose };
}

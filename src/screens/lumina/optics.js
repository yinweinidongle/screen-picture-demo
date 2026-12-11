import * as T from 'three';

// Keep the opaque scene multisampled. Only highlights at quarter resolution
// go through the separable blur, leaving the mullions and the HUD sharp.
export function optics(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, { samples: 4 });
  const low = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { depthBuffer: false }));
  const plane = new T.PlaneGeometry(2, 2),
    camera = new T.OrthographicCamera();
  const scene = new T.Scene();
  const viewport = new T.Vector2();
  const texel = new T.Vector2();
  const uniforms = {
    image: { value: target.texture },
    small: { value: low[0].texture },
    texel: { value: texel },
    axis: { value: new T.Vector2() },
    strength: { value: 1 },
  };
  function pass(fragmentShader) {
    return new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:
        `varying vec2 st;
       uniform vec2 texel,axis;
       uniform float strength;
       uniform sampler2D image,small;
       ` + fragmentShader,
    });
  }
  const extract = pass(`
    vec3 highlight(vec2 dir){
      vec3 rgb=texture2D(image,st+dir*texel).rgb;
      float energy=dot(rgb,vec3(.27,.62,.11));
      return rgb*smoothstep(.4,.94,energy);
    }
    void main(){
      gl_FragColor=vec4((highlight(vec2(1.,1.))+highlight(vec2(1.,-1.))+highlight(vec2(-1.,1.))+highlight(vec2(-1.,-1.)))*.25,1.);
    }`);
  const blur = pass(`
    void main(){
      vec3 col=texture2D(small,st).rgb*.227027;
      col+=(texture2D(small,st+axis*1.384615).rgb+texture2D(small,st-axis*1.384615).rgb)*.316216;
      col+=(texture2D(small,st+axis*3.230769).rgb+texture2D(small,st-axis*3.230769).rgb)*.070270;
      gl_FragColor=vec4(col,1.);
    }`);
  const combine = pass(`
    void main(){
      vec3 raw=texture2D(image,st).rgb;
      vec3 glow=texture2D(small,st).rgb;
      vec3 mid=raw*raw*(3.-2.*raw);
      vec3 color=mix(raw,mid,.15*strength);
      color+=glow*(1.03-color*.72)*strength;
      color*=1.-.26*dot(st-.5,st-.5);
      gl_FragColor=vec4(color,1.);
    }`);
  const quad = new T.Mesh(plane, extract);
  quad.frustumCulled = false;
  scene.add(quad);
  function draw(program, destination) {
    quad.material = program;
    renderer.setRenderTarget(destination);
    renderer.render(scene, camera);
  }
  function resize() {
    renderer.getDrawingBufferSize(viewport);
    texel.set(1 / viewport.x, 1 / viewport.y);
    target.setSize(viewport.x, viewport.y);
    low.forEach((t) => t.setSize(Math.ceil(viewport.x / 4), Math.ceil(viewport.y / 4)));
  }
  function finish(day, inside, close) {
    draw(extract, low[0]);
    for (let i = 0; i < 2; i++) {
      uniforms.small.value = low[i].texture;
      uniforms.axis.value.set(
        i === 0 ? 1.45 / low[0].width : 0,
        i === 1 ? 1.45 / low[0].height : 0,
      );
      draw(blur, low[1 - i]);
    }
    uniforms.small.value = low[0].texture;
    uniforms.strength.value = inside ? 0.27 : (close ? 0.55 : 1.08) * (1 - 0.76 * day);
    draw(combine, null);
  }
  function dispose() {
    for (const item of [plane, extract, blur, combine, target, ...low]) item.dispose();
  }
  return { target, resize, finish, dispose };
}

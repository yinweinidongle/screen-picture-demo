/* SPDX-License-Identifier: MIT */
import * as T from 'three';
// Keep occlusion on the original depth buffer. Only the lens scatter
// is downsampled, so text on physical surfaces stays crisp.
export function lens(renderer, compact = false) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera();
  const depth = new T.DepthTexture(2, 2, T.UnsignedIntType);
  const film = new T.WebGLRenderTarget(2, 2, {
    type,
    samples: compact ? 0 : Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: depth,
  });
  const blur = [0, 1].map(() => new T.WebGLRenderTarget(2, 2, { type, depthBuffer: false }));
  const u = {
    image: { value: film.texture },
    outgoing: { value: null },
    dissolve: { value: 0 },
    sharp: { value: film.texture },
    depth: { value: depth },
    crop: { value: new T.Vector2() },
    axis: { value: new T.Vector2() },
    texel: { value: new T.Vector2() },
    intensity: { value: 1 },
    scatter: { value: 0.19 },
    contact: { value: 1 },
    grain: { value: 1 },
    vignette: { value: 1 },
    grade: { value: new T.Color(1, 1, 1) },
    threshold: { value: 0.75 },
  };
  function program(source) {
    return new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        `varying vec2 st;
    uniform float intensity,scatter,contact,threshold,grain,vignette;
    uniform vec2 texel,axis,crop;uniform vec3 grade;
    uniform sampler2D image,sharp,depth,outgoing;
    uniform float dissolve;
    ` + source,
    });
  }
  const tap = program(`
 vec3 bright(vec2 ofs){
    vec3 x=texture2D(sharp,st+ofs*texel).rgb;
    float l=max(x.r,max(x.g,x.b));
    return min(x,vec3(8.))*smoothstep(threshold*.44,threshold*1.9,l);
 }
 void main(){
   gl_FragColor=vec4(.25*(bright(vec2(1.,1.))+bright(vec2(1.,-1.))+bright(vec2(-1.,1.))+bright(vec2(-1.,-1.))),1.);
 }`);
  const filter = program(`
 void main(){
   vec3 glow=texture2D(image,st).rgb*.227027;
   glow+=(texture2D(image,st-axis*1.384615).rgb+texture2D(image,st+axis*1.384615).rgb)*.316216;
   glow+=(texture2D(image,st-axis*3.230769).rgb+texture2D(image,st+axis*3.230769).rgb)*.070270;
   gl_FragColor=vec4(glow,1.);
 }`);
  const compose = program(`
 float z(vec2 o){
   float d=texture2D(depth,st+o*texel).r;
   return crop.x*crop.y/(crop.y-d*(crop.y-crop.x));
 }
 float valley(vec2 o,float c){
   float scale=1./(c*texel.y*length(o));
   vec2 d=(c-vec2(z(o),z(-o)))*scale;
   vec2 edge=1.-smoothstep(vec2(3.),vec2(24.),abs(d));
   vec2 a=clamp(d*.59,-1.,1.)*edge;
   return clamp((a.x+a.y)-.10,0.,1.);
 }
 vec3 curve(vec3 x){
   return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
 }
 void main(){
   vec3 x=texture2D(sharp,st).rgb;
   float c=z(vec2(0.));
   float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(contact>.0 && c<.94*crop.y){
    float s=texel.y*1080.;
    float occ=valley(vec2(1.75,.22)/s,c)+valley(vec2(.21,-1.75)/s,c);
    occ+=.90*(valley(vec2(3.3,-3.7)/s,c)+valley(vec2(3.4,3.5)/s,c));
    occ+=.66*(valley(vec2(9.1,1.9)/s,c)+valley(vec2(1.8,-9.6)/s,c));
    x*=max(.32,1.-contact*occ*.11);
   }
   x+=scatter*texture2D(image,st).rgb;
   x=curve(x*grade*intensity);
   x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.045);
   x*=1.-vignette*smoothstep(.045,.61,dot(st-.5,st-.5))*.33;
   x=1.055*pow(max(x,vec3(.0031308)),vec3(.41666667))-.055;
   if (dissolve > 0.) {
     vec3 old=texture2D(outgoing,st).rgb;
     // Mix in approximate linear light so the transition doesn't dip to black.
     x=sqrt(mix(x*x,old*old,dissolve));
   }
   gl_FragColor=vec4(x+(n-.5)*.012*grain,1.);
 }`);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), compose);
  quad.frustumCulled = false;
  scene.add(quad);
  function draw(material, out) {
    quad.material = material;
    renderer.setRenderTarget(out);
    renderer.render(scene, camera);
  }
  const viewport = new T.Vector2();
  const settings = {
    exposure: 1,
    bloom: 0.21,
    ao: 1,
    grain: 1,
    vignette: 1,
    threshold: hdr ? 0.85 : 0.58,
    grade: [1, 1, 1],
  };
  let previous,
    valid = false;
  return {
    settings,
    // For cuts between distinct spaces, save the outgoing, graded render
    // once on the GPU. No readback and no second running scene are needed.
    hold() {
      if (!valid) return false;
      const ratio = Math.min(
        1,
        Math.sqrt((compact ? 480000 : 1382400) / (viewport.x * viewport.y)),
      );
      const target =
        previous && !u.outgoing.value
          ? previous
          : new T.WebGLRenderTarget(2, 2, { depthBuffer: false });
      target.setSize(
        Math.max(1, Math.round(viewport.x * ratio)),
        Math.max(1, Math.round(viewport.y * ratio)),
      );
      const restore = renderer.getRenderTarget();
      draw(compose, target);
      renderer.setRenderTarget(restore);
      if (previous !== target) previous?.dispose();
      previous = target;
      u.outgoing.value = target.texture;
      u.dissolve.value = 1;
      return true;
    },
    resize() {
      valid = false;
      renderer.getDrawingBufferSize(viewport);
      film.setSize(viewport.x, viewport.y);
      u.texel.value.set(1 / viewport.x, 1 / viewport.y);
      for (const target of blur)
        target.setSize(Math.ceil(viewport.x / 4), Math.ceil(viewport.y / 4));
    },
    render(world, eye, dissolve = 0) {
      u.dissolve.value = dissolve;
      if (!dissolve) u.outgoing.value = null;
      renderer.setRenderTarget(film);
      renderer.render(world, eye);
      u.crop.value.set(eye.near, eye.far);
      u.intensity.value = settings.exposure;
      u.scatter.value = settings.bloom;
      u.contact.value = settings.ao;
      u.grade.value.fromArray(settings.grade);
      u.grain.value = settings.grain;
      u.vignette.value = settings.vignette;
      u.threshold.value = settings.threshold;
      if (settings.bloom > 0) {
        draw(tap, blur[0]);
        for (let i = 0; i < 2; i++) {
          u.image.value = blur[i].texture;
          u.axis.value.set(i ? 0 : 1.4 / blur[0].width, i ? 1.4 / blur[0].height : 0);
          draw(filter, blur[1 - i]);
        }
      }
      u.image.value = blur[0].texture;
      draw(compose, null);
      valid = true;
    },
    dispose() {
      previous?.dispose();
      for (const target of [film, ...blur, tap, filter, compose, quad.geometry]) target.dispose();
    },
  };
}

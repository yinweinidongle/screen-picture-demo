/* SPDX-License-Identifier: MIT */
import * as T from 'three';

// One linear-light pass for short-range contact occlusion and the tracking
// lens. Keep the aircraft and the inspected row inside the focus interval.
export function inspectionOptics(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 2 });
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
  target.depthTexture = depth;
  const uniforms = {
    colorMap: { value: target.texture },
    depthMap: { value: depth },
    texel: { value: new T.Vector2() },
    projection: { value: new T.Vector4() },
    focus: { value: 6 },
    lens: { value: 1 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 screenUv;void main(){screenUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      uniform sampler2D colorMap,depthMap; uniform vec2 texel;
      uniform vec4 projection; uniform float focus,lens; varying vec2 screenUv;
      float eyeZ(vec2 uv){return projection.x/(projection.y-texture2D(depthMap,uv).r);}
      vec3 viewPoint(vec2 uv,float z){return vec3((uv*2.-1.)*projection.zw*z,-z);}
      void main(){
        vec2 uv=screenUv;
        float z=eyeZ(uv);vec3 point=viewPoint(uv,z);
        vec3 n=cross(dFdx(point),dFdy(point));n*=inversesqrt(max(dot(n,n),1.e-14));
        float occ=0.;
        float radius=clamp(.14/(2.*z*projection.w*texel.y),1.5,15.);
        float coc=clamp((abs(z-focus)/max(z,.01)-.36)*2.1,0.,1.5)*lens;
        vec3 result=texture2D(colorMap,uv).rgb;
        float weight=1.;
        for(int i=0;i<8;i++){
          float a=(float(i)+.375)*2.399963;
          vec2 axis=vec2(cos(a),sin(a));
          if(z<32.){
            vec2 q=uv+axis*texel*radius*(.34+.66*float(i)/7.);
            vec3 v=viewPoint(q,eyeZ(q))-point;float d=length(v);
            occ+=max(0.,dot(n,v)/max(d,.001)-.12)*(1.-smoothstep(.035,.23,d));
          }
          if(coc>.08){
            vec2 q=uv+axis*texel*coc;
            float keep=smoothstep(-.10,.15,eyeZ(q)-z+.3);
            result+=texture2D(colorMap,q).rgb*keep;weight+=keep;
          }
        }
        result=result/weight*(1.-min(.24,occ*.075));
        gl_FragColor=vec4(result,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
  const quad = new T.Mesh(geometry, mat);
  quad.frustumCulled = false;
  const post = new T.Scene();
  post.add(quad);
  const screenCamera = new T.Camera();
  return {
    draw(scene, camera, focalDistance, follow) {
      const w = renderer.domElement.width,
        h = renderer.domElement.height;
      target.setSize(w, h);
      uniforms.texel.value.set(1 / w, 1 / h);
      const { near, far } = camera;
      uniforms.projection.value.set(
        (far * near) / (far - near),
        far / (far - near),
        1 / camera.projectionMatrix.elements[0],
        1 / camera.projectionMatrix.elements[5],
      );
      uniforms.focus.value = focalDistance;
      uniforms.lens.value = Number(follow);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      const calls = renderer.info.render.calls,
        triangles = renderer.info.render.triangles;
      renderer.setRenderTarget(null);
      renderer.render(post, screenCamera);
      return { calls: calls + 1, triangles: triangles + 1 };
    },
    dispose() {
      geometry.dispose();
      mat.dispose();
      target.dispose();
    },
  };
}

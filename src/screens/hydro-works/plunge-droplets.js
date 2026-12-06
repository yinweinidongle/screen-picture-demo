import * as T from 'three';

// One instanced draw per bay reconstructs coherent liquid parcels sampled from
// Blender's secondary-particle tracks. Slot identity persists between frames.
export function createTrackedDroplets(uniforms) {
  const source = new T.IcosahedronGeometry(1, 1);
  const g = new T.InstancedBufferGeometry().copy(source);
  source.dispose();
  g.instanceCount = 64;
  g.setAttribute(
    'slot',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: 64 }, (_, i) => i),
      1,
    ),
  );
  const mat = new T.ShaderMaterial({
    name: 'FLIP ejected water parcels',
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float slot;uniform vec3 dimension;uniform float time,bay,centre,dropReady,opening,fallSpeed,jetDepth,power;
      uniform sampler2D parcelAtlas;varying vec3 N,W;varying float opacity;
      vec3 decode(vec4 s){return vec3(-4.95+s.r*9.9,s.b*5.9-1.23,-3.4+s.g*10.7);}
      void main(){
        float phase=mod(time*18.+bay*19.71,56.)+8.;
        float frame=floor(phase),f=fract(phase);
        vec4 a=texture2D(parcelAtlas,(vec2(slot,frame)+.5)/64.);
        vec4 b=texture2D(parcelAtlas,(vec2(slot,mod(frame+1.,64.))+.5)/64.);
        vec3 c=decode(a),d=decode(b);
        bool linked=a.a>.003 && b.a>.003 && distance(c,d)<1.7 && frame<63.;
        float alpha=linked?1.:(f<.5 ? 1.-smoothstep(.0,.5,f) : smoothstep(.5,1.,f));
        vec3 p=linked?mix(c,d,f):(f<.5?c:d);
        float r=linked?mix(a.a,b.a,f):(f<.5?a.a:b.a);
        float energy=clamp(.30+.67*sqrt(power),.32,1.19);
        p.x*=mod(bay,2.)<.5?1.:-1.;
        p=vec3(centre+p.x*dimension.x,1.+p.y*dimension.z,48.+p.z*dimension.y);
        vec3 dir=normalize(d-c+vec3(.021,.08,.043));float speed=linked?length(d-c)*18.:0.;
        float radius=r*.14*energy;
        vec3 local=position*radius;
        local+=dir*dot(local,dir)*clamp(speed*.058,0.,1.3);
        p+=local;
        opacity=(1.-smoothstep(62.,64.,phase))*smoothstep(8.,9.,phase)*dropReady*alpha*smoothstep(.002,.065,r)*smoothstep(.009,.19,power);
        N=normalize(normal-dir*dot(normal,dir)*.35);
        W=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
      }`,
    fragmentShader: `
      uniform samplerCube environmentMap;varying vec3 N,W;varying float opacity;
      void main(){
        if(opacity<.016)discard;
        vec3 n=normalize(N),v=normalize(cameraPosition-W),l=normalize(vec3(-.58,.76,.31));
        vec3 reflection=textureCube(environmentMap,reflect(-v,n)).rgb;
        float fringe=pow(1.-abs(dot(v,n)),3.);
        float sun=pow(max(0.,dot(n,normalize(v+l))),96.);
        vec3 water=mix(vec3(.15,.27,.265),reflection,.33+.65*fringe);
        water+=vec3(.73,.78,.755)*(.17+.42*max(0.,dot(n,l)))+sun*vec3(1.4,1.2,.94);
        gl_FragColor=vec4(water,.87*opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new T.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}

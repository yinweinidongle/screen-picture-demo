import * as THREE from 'three';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export function workshopOptics(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 128), 0.085, 0.16, 2.18);
  composer.addPass(bloom);
  const film = new OutputPass();
  film.material.fragmentShader = film.material.fragmentShader.replace(
    '// color space',
    `
    // Gentle contrast in display-linear light, with a restrained lens falloff.
    vec2 sensor = (vUv - .5) * vec2(1., .78);
    float vignette = 1. - .20 * smoothstep(.04,.44,dot(sensor,sensor));
    gl_FragColor.rgb *= vignette;
    gl_FragColor.rgb = max(vec3(0.),(gl_FragColor.rgb-.18)*1.06+.18);
    // color space`,
  );
  composer.addPass(film);
  return {
    resize(w, h, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      bloom.setSize(
        Math.max(1, Math.floor(w * pixelRatio * 0.5)),
        Math.max(1, Math.floor(h * pixelRatio * 0.5)),
      );
    },
    dispose() {
      bloom.dispose();
      film.dispose();
      composer.dispose();
    },
    render() {
      composer.render();
    },
  };
}

// The south clerestory admits a raking daylight band between its transoms.
export function windowShadows(scene) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const bars = [];
  for (let x = -37; x < 38; x += 3.6) bars.push([x, 5.8, -15.7, 0.17, 7, 0.36]);
  for (const y of [3.25, 5.12, 7.9]) bars.push([0, y, -15.7, 76, 0.19, 0.32]);
  bars.push([0, 11.5, -15.7, 78, 6.9, 0.5]);
  const mesh = new THREE.InstancedMesh(geometry, material, bars.length);
  mesh.name = 'South clerestory · projected daylight';
  mesh.userData.shadowProxy = true;
  const transform = new THREE.Object3D();
  bars.forEach(([x, y, z, w, h, d], i) => {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
  });
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
}

export function epoxyReflection(scene, Reflector, studio) {
  const source = Reflector.ReflectorShader;
  const shader = {
    name: 'Epoxy clear surface',
    uniforms: source.uniforms,
    vertexShader: source.vertexShader
      .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vWorld;')
      .replace(
        'vUv = textureMatrix',
        'vWorld=(modelMatrix*vec4(position,1.)).xyz; vUv = textureMatrix',
      ),
    fragmentShader: `
      uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vec2 uv=vUv.xy/vUv.w;
        float grazing=1.-max(0.,normalize(cameraPosition-vWorld).y);
        float width=mix(.003,.010,grazing);
        vec3 light=vec3(0.);
        for(int i=0;i<12;i++){
          float fi=float(i)+.5;
          vec2 dir=vec2(cos(fi*2.39996),sin(fi*2.39996));
          light+=texture2D(tDiffuse,uv+dir*sqrt(fi/12.)*width*vec2(.52,1.)).rgb;
        }
        gl_FragColor=vec4(light/12.,mix(.06,.31,grazing*grazing));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const plane = new Reflector(new THREE.PlaneGeometry(72, 33.6), {
    shader,
    textureWidth: 576,
    textureHeight: 320,
    multisample: 0,
    clipBias: 0.002,
  });
  plane.name = 'Epoxy reflection';
  plane.userData.shadowProxy = true;
  plane.position.set(0, -0.0035, 0.5);
  plane.rotation.x = -Math.PI / 2;
  plane.material.transparent = true;
  plane.material.depthWrite = false;
  plane.renderOrder = -1;
  const refresh = plane.onBeforeRender;
  let frames = 0;
  plane.onBeforeRender = function (renderer, scene, camera) {
    if (studio || frames++ % 2 === 0) refresh.call(this, renderer, scene, camera);
  };
  scene.add(plane);
  return plane;
}

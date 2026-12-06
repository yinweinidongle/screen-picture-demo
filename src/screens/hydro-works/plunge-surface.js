import * as T from 'three';
import { createPlungeVolume, loadPlungeVolume } from './plunge-volume.js';
import { createTrackedDroplets } from './plunge-droplets.js';
import { waterFieldGLSL } from './water-fields.js';

const atlasGLSL = `
uniform sampler2D plungeNormal,plungeFlood;
uniform float time,bay,floodReady;
vec4 liquidFrame(sampler2D film,float k,vec2 uv) {
  vec2 tile=vec2(mod(k,8.),floor(k/8.));
  return texture2D(film,(tile+(vec2(.5)+clamp(uv,0.,1.)*95.)/96.)/8.);
}
vec4 interval(sampler2D film,float frame,vec2 uv) {
  float k=floor(frame);
  return mix(liquidFrame(film,k,uv),liquidFrame(film,min(63.,k+1.),uv),fract(frame));
}
vec4 surfaceSample(sampler2D film,float clock,vec2 uv){
  float k=mod(clock,56.);
  vec4 sample0=interval(film,k+8.,uv);
  if(k>48.) sample0=mix(sample0,interval(film,k-48.,uv),smoothstep(48.,56.,k));
  return sample0;
}`;

export function createHydraulicJump(x, idx) {
  const mat = new T.ShaderMaterial({
    name: 'FLIP plunge free surface',
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      opening: { value: 0 },
      power: { value: 0.35 },
      impactAge: { value: 4 },
      bay: { value: idx },
      centre: { value: x },
      dimension: { value: new T.Vector3(1, 1, 1) },
      historyOffset: { value: 0 },
      flowHistory: { value: null },
      fallSpeed: { value: 4 },
      jetDepth: { value: 0.55 },
      froude: { value: 4 },
      plungeNormal: { value: null },
      plungeFlood: { value: null },
      plungeReady: { value: 0 },
      floodReady: { value: 0 },
      parcelAtlas: { value: null },
      dropReady: { value: 0 },
      environmentMap: { value: null },
      foamTransport: { value: null },
      levelZero: { value: 0 },
    },
    vertexShader: `
      ${waterFieldGLSL}
      ${atlasGLSL}
      uniform vec3 dimension;uniform float centre,opening,power,impactAge,fallSpeed,jetDepth,froude,plungeReady;
      varying vec3 wp,liquidNormal;
      varying vec4 state;
      void main(){
        vec2 sampleUV=vec2(mod(bay,2.)<.5?uv.x:1.-uv.x,uv.y);
        float down=mix(-3.4,7.3,uv.y);
        vec3 incoming=dischargeAt(bay,impactAge+max(0.,down)*.18);
        float flux=incoming.x, wet=smoothstep(.08,9.,flux);
        float strength=clamp(sqrt(flux/450.),0.,1.43);
        float mixFlood=smoothstep(290.,620.,flux)*floodReady;
        float clock=time*18.+bay*19.71;
        vec4 data=surfaceSample(plungeNormal,clock,sampleUV);
        if(mixFlood>.001)data=mix(data,surfaceSample(plungeFlood,clock,sampleUV),mixFlood);
        float edge=smoothstep(0.,.115,uv.x)*smoothstep(0.,.115,1.-uv.x);
        float along=smoothstep(0.,.19,uv.y)*(1.-smoothstep(.69,1.,uv.y));
        float footprint=edge*along;
        // The atlas stores absolute free-surface heights in the flume, in metres.
        // Calibrate its jump amplitude to the arriving unit discharge and incident momentum.
        float raised=max(-.45,data.r*5.5-1.23);
        float gain=dimension.z;
        float rise=raised*gain*footprint*wet;
        float px=(uv.x-.5)*9.9*dimension.x;
        float scaleZ=dimension.y;
        vec3 P=vec3(centre+px,1.+.04+rise,48.+down*scaleZ);
        wp=(modelMatrix*vec4(P,1.)).xyz;
        vec2 gradient=data.gb*2.-1.;
        gradient.x*=mod(bay,2.)<.5?1.:-1.;
        liquidNormal=normalize(vec3(gradient.x*gain*.76,sqrt(max(.025,1.-dot(gradient,gradient))),gradient.y*gain/scaleZ));
        state=vec4(wet*footprint*plungeReady,data.a,strength,clamp(raised/2.5,0.,1.));
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
      varying vec3 wp,liquidNormal;varying vec4 state;
      uniform samplerCube environmentMap;uniform sampler2D foamTransport;
      uniform float time;
      void main(){
        if(state.x<.012)discard;
        vec3 geom=normalize(cross(dFdx(wp),dFdy(wp)));if(geom.y<0.)geom=-geom;
        vec3 N=normalize(mix(normalize(liquidNormal),geom,.32));
        vec3 V=normalize(cameraPosition-wp);
        vec3 L=normalize(vec3(-.58,.76,.31));
        float nv=max(.01,dot(N,V)), nl=max(0.,dot(L,N)), sky=.5+.5*N.y;
        vec3 reflection=textureCube(environmentMap,reflect(-V,N)).rgb;
        float fres=.0204+.9796*pow(1.-nv,5.);
        vec2 field=texture2D(foamTransport,clamp((wp.xz-vec2(-38.,44.))/vec2(67.,81.),0.,1.)).rg;
        // Crest breakage comes from the FLIP surface. Foam below the roller persists in the transported field.
        float collapse=clamp(state.y*1.1+state.w*.23+(1.-N.y)*.15,0.,1.);
        float scattering=clamp(.15+.52*collapse+.42*field.x+.19*field.y,0.,.98);
        float air=1.-exp(-scattering*scattering*(1.7+2.*min(1.,state.z)));
        vec3 wet=mix(vec3(.045,.112,.108),reflection,.17+.76*fres);
        float spec=pow(max(0.,dot(N,normalize(V+L))),95.)*(1.-.75*air);
        // The shaded base remains blue-grey and the up-facing crests scatter warm skylight.
        vec3 foam=mix(vec3(.23,.34,.34),vec3(.95,.965,.90),.21+.47*nl+.26*sky);
        vec3 color=mix(wet,foam,air)+vec3(1.12,.98,.76)*spec*.55;
        gl_FragColor=vec4(color,state.x*(.64+.34*air));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 90, 74), mat);
  mesh.userData.volume = createPlungeVolume(mat.uniforms);
  mesh.add(createTrackedDroplets(mat.uniforms), mesh.userData.volume);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

// Keep numerical RGB channels intact even where A (breakage) is close to zero.
export function loadPlungeAtlases(urls, rollers, sprays) {
  const controller = new AbortController(),
    textures = [];
  let disposed = false;
  const bitmapOptions = {
    imageOrientation: 'none',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  };
  async function load(url, name) {
    if (!url) return;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const blob = await response.blob();
    const img = await createImageBitmap(blob, bitmapOptions);
    if (disposed) {
      img.close();
      return;
    }
    const tex = new T.Texture(img);
    tex.flipY = false;
    tex.generateMipmaps = false;
    tex.minFilter = tex.magFilter = name === 'parcelAtlas' ? T.NearestFilter : T.LinearFilter;
    tex.needsUpdate = true;
    textures.push(tex);
    if (name === 'sprayDensity') {
      for (const spray of sprays) {
        spray.material.uniforms.sprayDensity.value = tex;
        spray.material.uniforms.densityReady.value = 1;
      }
      return;
    }
    for (const m of rollers) {
      const u = m.material.uniforms;
      if (name === 'plungeNormal' && !u.floodReady.value) u.plungeFlood.value = tex;
      u[name].value = tex;
      u[
        name === 'plungeNormal'
          ? 'plungeReady'
          : name === 'plungeFlood'
            ? 'floodReady'
            : 'dropReady'
      ].value = 1;
    }
  }
  Promise.allSettled([
    load(urls.normal, 'plungeNormal'),
    load(urls.flood, 'plungeFlood'),
    load(urls.droplets, 'parcelAtlas'),
  ]).then((results) => {
    if (!disposed)
      for (const r of results)
        if (r.status === 'rejected') console.warn('水跃流体缓存读取失败', r.reason);
  });
  const volumes = { normal: null, flood: null };
  const requested = new Set();
  function ensureVolume(key) {
    if (requested.has(key)) return;
    requested.add(key);
    if (key === 'normal' && urls.density)
      load(urls.density, 'sprayDensity').catch((e) => {
        if (!disposed) console.warn('消力池喷雾采样读取失败', e);
      });
    const url = key === 'flood' ? urls.volumehigh : urls.volume;
    loadPlungeVolume(url, controller.signal)
      .then((frames) => {
        if (disposed) frames?.forEach((tex) => tex.dispose());
        else volumes[key] = frames;
      })
      .catch((e) => {
        if (!disposed) console.warn('水跃体积缓存读取失败', e);
      });
  }
  function dispose() {
    disposed = true;
    controller.abort();
    for (const t of textures) {
      t.image.close();
      t.dispose();
    }
    for (const frames of Object.values(volumes)) frames?.forEach((tex) => tex.dispose());
  }
  return { volumes, ensureVolume, dispose };
}

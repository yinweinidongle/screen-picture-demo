import * as T from 'three';
import { group, mesh, seeded, tau } from './geometry.js';
import { smooth, pulse } from './mission.js';
import { footHeight } from './vehicle.js';

const noiseGLSL = `
float hash(vec2 p) {
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float field(vec2 p){
  return .57*noise(p)+.27*noise(2.07*p+17.)+.16*noise(4.35*p-7.);
}
`;
// Cylinder slices start at the bell lip. Noise in the circumferential frame
// stays on the jet during camera orbits and reverses exactly when scrubbing.
function plume(root, uniforms, kind) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    defines: { LAYER: kind },
    vertexShader: `
    uniform float clock,spread;
    varying float axial,face;
    varying vec2 circular;
    void main(){
      float t=.5-position.y;
      vec2 around=position.xz;
      float a=uv.x*6.283185;
      float ripple=sin(a*7.+t*23.-clock*15.)*.16+sin(a*13.-t*37.+clock*23.)*.12;
      float radius=1.+ripple*sqrt(t);
      #if LAYER == 0
        radius*=1.-t*.39+sin(32.*t)*.08;
      #elif LAYER == 1
        radius*=1.+t*(1.36+spread*5.8);
      #else
        radius*=1.+sqrt(t)*(1.85+spread*2.)+t*(1.5+spread*5.);
      #endif
      vec3 p=vec3(around.x*radius,-t,around.y*radius);
      p.xz+=t*t*.45*vec2(sin(clock*7.+t*16.),cos(clock*9.-t*18.));
      vec4 view=modelViewMatrix*vec4(p,1.);
      axial=t;
      circular=around;
      face=abs(dot(normalize(normalMatrix*normal),normalize(-view.xyz)));
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader:
      noiseGLSL +
      `
      varying float axial,face;
      varying vec2 circular;
      uniform float clock,throttle,spread,debug,vacuum;
      void main(){
        float t=axial;
        vec2 f=vec2(6.*circular.x+3.1*circular.y,t*11.-clock*11.);
        float turbulence=field(f);
        float vein=field(vec2(circular.y*9.-circular.x*6.,t*21.-clock*16.));
        float end=t+.34*(turbulence-.5)*smoothstep(0.,.55,t);
        float a=(1.-smoothstep(.37,1.,end))*smoothstep(-.025,.045,t);
        vec3 col;
        #if LAYER == 0
          col=mix(vec3(1.,.97,.86),vec3(1.,.37,.064),smoothstep(.0,.61,t));
          a*=face*(.43+.36*vein)*(1.-smoothstep(.14,.75,t));
        #elif LAYER == 1
          col=mix(vec3(1.,.77,.31),vec3(1.,.19,.025),smoothstep(.015,.46,t));
          col=mix(col,vec3(.93,.39,.22),spread*.38);
          a*= (.46+vein)*pow(face,1.37)*(1.-t*.7);
        #else
          col=mix(vec3(1.,.32,.04),vec3(1.,.096,.013),t);
          a*= (1.1+vein)*face*pow(turbulence,1.64)*(1.-t*.56);
        #endif
        if(vacuum>.5){
          float tip=exp(-10.*t);
          float ripples=.52+.48*cos(65.*t+vein*3.);
          col=mix(vec3(.47,.41,.96),vec3(1.,.57,.32),tip+.22*vein);
          col+=vec3(.36,.21,.02)*ripples;
          a*=.18+.34*tip;
        }
        a*=smoothstep(.01,.29,throttle);
        if(debug==1.)col=vec3(.12,.28,.12);
        if(debug==2.)col=vec3(dot(col,vec3(.2126,.7152,.0722)));
        gl_FragColor=vec4(col,a);
      }`,
  });
  const g = new T.CylinderGeometry(1, 1, 1, 32, 18, true);
  const jet = mesh(root, g, mat);
  jet.frustumCulled = false;
  jet.renderOrder = 6;
  return jet;
}
// Integrate a turbulent radial profile across the projected jet, without a full-screen pass.
// Using the projected thrust axis keeps the feathered edge coherent during the flip.
function mixingLayer(parent, uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 local;
      void main(){
        vec3 axis=modelViewMatrix[1].xyz;
        vec2 side=normalize(vec2(axis.y,-axis.x)+vec2(.00001));
        vec3 p=modelViewMatrix[3].xyz-axis*(1.-uv.y);
        p.xy+=side*position.x*length(modelViewMatrix[0].xyz);
        local=vec2(2.*uv.x-1.,1.-uv.y);
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:
      noiseGLSL +
      `
      varying vec2 local;
      uniform float clock,throttle,spread,debug,vacuum;
      void main(){
        float x=local.x,t=local.y;
        float flow=t*18.-clock*12.;
        float n=field(vec2(x*8.,flow*.47));
        float n2=field(vec2(x*24.+n*3.,flow+n*1.4));
        float r=abs(x+(n-.5)*(.032+.17*t));
        float width=(.134+sqrt(t)*.24+spread*t*.23)*(.46+.47*n+.59*n2);
        float core=1.-smoothstep(.0,1.,r/width);
        float edges=exp(-r*5.)*(.23+.52*n2);
        float fade=(1.-smoothstep(.13,.99,t+.31*(n2-.5)))*smoothstep(0.,.06,t);
        float luma=core*(.67+n2*1.19)+edges;
        vec3 tint=mix(vec3(1.,.49,.25),vec3(1.,.14,.019),smoothstep(.08,.6,t+r+n*.13));
        if(vacuum>.5) {
          tint=mix(vec3(.33,.36,.9),vec3(.98,.43,.25),exp(-t*10.));
          luma*=.19;
        }
        if(debug==1.)tint=vec3(.12,.28,.12);
        if(debug==2.)tint=vec3(dot(tint,vec3(.2126,.7152,.0722)));
        gl_FragColor=vec4(tint,luma*fade*smoothstep(.01,.33,throttle));
      }`,
  });
  const plane = mesh(parent, new T.PlaneGeometry(1, 1), material);
  plane.frustumCulled = false;
  plane.renderOrder = 6;
  return plane;
}
function halo(parent, vacuum = false) {
  const flare = mesh(
    parent,
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { glow: { value: 1 }, vacuum: { value: Number(vacuum) } },
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv=uv; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec2 vUv;
      uniform float glow,vacuum;
      void main(){
        vec2 p=2.*(vUv-.5);
        float d=length(p);
        vec3 fiery=vec3(1.,.32,.056)*exp(-5.2*d)*1.52;
        fiery+=vec3(1.,.77,.52)*exp(-11.*d);
        fiery+=vec3(1.,.47,.19)*exp(-37.*abs(p.y)-5.*abs(p.x))*.43;
        if (vacuum>.5)fiery=mix(vec3(.44,.39,1.),vec3(1.,.52,.24),exp(-13.*d))*exp(-4.6*d)*1.5;
        gl_FragColor=vec4(fiery,(1.-smoothstep(.65,1.,d))*glow);
      }`,
    }),
  );
  flare.frustumCulled = false;
  flare.renderOrder = 9;
  return flare;
}
function thruster(parent, positions, y, debug) {
  const mount = group(parent, 0, y, 0);
  const vacuum = positions.length === 1;
  const uni = {
    vacuum: { value: Number(vacuum) },
    clock: { value: 0 },
    spread: { value: 0 },
    throttle: { value: 1 },
    debug: { value: debug },
  };
  const motors = positions.map(([x, z]) => {
    const engine = plume(mount, uni, 0);
    engine.position.set(x, 0.035, z);
    return engine;
  });
  const hot = plume(mount, uni, 1),
    diffuse = plume(mount, uni, 2),
    light = halo(mount, vacuum);
  const mixing = mixingLayer(mount, uni);
  return function update(t, count, throttle, spread, reach) {
    mount.visible = throttle > 0.002;
    if (!mount.visible) return;
    uni.clock.value = t;
    uni.throttle.value = throttle;

    // Feather the widening cone as the upper stage ignites in the separation gap.
    if (vacuum) spread *= smooth(0, 22, reach);
    uni.spread.value = spread;
    const width = vacuum
      ? Math.min(1.31, 0.22 + reach * 0.095)
      : count === 9
        ? 1.66
        : count === 3
          ? 1.01
          : 0.47;
    for (const [i, motor] of motors.entries()) {
      motor.visible = i === 0 || count === 9 || (count === 3 && (i === 1 || i === 5));
      const r = vacuum ? Math.min(1.3, 0.4 + 0.18 * reach) : 0.423;
      motor.scale.set(r, reach * (0.43 + 0.048 * Math.sin(t * 28 + i * 2.7)), r);
    }
    hot.scale.set(width * 0.96, reach, width * 0.96);
    diffuse.scale.set(width * 1.4, reach * 1.22, width * 1.4);
    mixing.scale.set(width * (14 + spread * 10), reach * 1.17, 1);
    const diameter = width * 21 + reach * 0.58;
    light.position.y = -Math.min(reach * 0.14, 2.5);
    light.scale.set(diameter, diameter * 0.92, 1);
    light.visible = debug !== 3;
    light.material.uniforms.glow.value = Math.sqrt(throttle) * (0.75 + 0.05 * Math.sin(t * 45));
  };
}

// A closed, flow-aligned envelope around the returning booster.
function shockEnvelope(body) {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, heat: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time;
      varying float height,rim;
      varying vec2 phase;
      void main(){
        float h=uv.y;
        float r=1.97+smoothstep(.0,.14,h)*.87+h*h*5.2;
        r+=sin(uv.x*75.398+10.*h-time*18.)*.21*h;
        vec4 v=modelViewMatrix*vec4(position.x*r,h*56.-.9,position.z*r,1.);
        height=h;phase=position.xz;
        rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz))),1.65);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:
      noiseGLSL +
      `
      varying float height,rim;
      varying vec2 phase;
      uniform float time,heat;
      void main(){
        float n=field(vec2(phase.x*11.+phase.y*7.,height*12.-time*9.));
        float head=exp(-5.*height);
        float vein=.5+.5*sin(phase.y*19.+phase.x*32.+n*3.7-height*5.);
        float a=(.27+2.25*rim)*(.32+head)*(n+vein*.5)*(1.-smoothstep(.24,.99,height+n*.18));
        gl_FragColor=vec4(mix(vec3(1.,.117,.019),vec3(1.,.46,.16),head*.81),heat*a);
      }`,
  });
  const sheath = mesh(body, new T.CylinderGeometry(1, 1, 1, 64, 32, true), material);
  sheath.frustumCulled = false;
  sheath.renderOrder = 7;
  return ({ heat, t }) => {
    sheath.visible = heat > 0;
    material.uniforms.heat.value = heat;
    material.uniforms.time.value = t;
  };
}

// A short-lived condensation cone. The two faces fade at different rates
// so the leading ring stays attached as the view travels over the fairing.
function condensation(body) {
  const uniforms = { clock: { value: 0 }, density: { value: 0 } };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec3 layer;
      varying float rim;
      uniform float clock;
      void main(){
        float t=1.-uv.y;
        float waviness=sin(uv.x*43.982+clock*9.+t*8.)*.095+sin(uv.x*75.4-clock*7.)*.07;
        float r=2.42+(pow(t,.78)*8.+t*t*3.2)*(1.+waviness);
        vec4 v=modelViewMatrix*vec4(position.x*r,62.85-21.*t,position.z*r,1.);
        layer=vec3(position.xz,t);
        rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:
      noiseGLSL +
      `
      uniform float clock,density;
      varying vec3 layer;
      varying float rim;
      void main(){
        float t=layer.z;
        float mist=field(vec2(layer.x*11.+layer.y*6.,t*12.-clock*7.));
        float air=.46+mist*.62+.27*rim;
        float alpha=air*smoothstep(.0,.08,t)*(1.-smoothstep(.09,.73,t+.52*(mist-.5)));
        vec3 tint=mix(vec3(.65,.78,.92),vec3(1.,.96,.87),mist);
        gl_FragColor=vec4(tint,density*alpha*.35);
      }`,
  });
  const cloud = mesh(body, new T.CylinderGeometry(1, 1, 1, 48, 16, true), mat);
  cloud.frustumCulled = false;
  cloud.renderOrder = 4;
  return ({ t }) => {
    uniforms.clock.value = t;
    uniforms.density.value = pulse(19.2, 22.8, 23.43, 25.3, t);
    cloud.visible = uniforms.density.value > 0.002;
  };
}

// Each glint is a stretched camera-facing quad. Sample its age from the
// mission clock, so both the staging burst and re-entry trails are reversible.
function fragments(body) {
  const random = seeded(213);
  const count = 384;
  const geom = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geom.setIndex(quad.index);
  geom.setAttribute('position', quad.attributes.position);
  geom.setAttribute('uv', quad.attributes.uv);
  geom.setAttribute(
    'seed',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: count * 4 }, () => random()),
      4,
    ),
  );
  geom.instanceCount = count;
  const uniforms = {
    clock: { value: 0 },
    fire: { value: 0 },
    stage: { value: 0 },
    ice: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 seed;
      uniform float clock,fire,stage,ice;
      varying vec4 color;
      varying vec2 at;
      void main(){
        float a=seed.y*6.283185;
        vec3 radial=vec3(cos(a),0.,sin(a));
        float age=fract(seed.x+clock*(.94+seed.z*.49));
        vec3 p=radial*(2.09+age*(1.2+7.*seed.z));
        p.y=age*(56.+20.*seed.z);
        vec3 tail=normalize(radial*.12+vec3(0,1,0));
        float size=.033+.057*seed.w;
        float stretch=.4+seed.z*seed.z*5.8;
        float alpha=fire*(1.-smoothstep(.12,.96,age))*smoothstep(0.,.12,age);
        vec3 tint=mix(vec3(1.,.51,.21),vec3(1.,.1,.011),age);
        if(fire==0.){
          if(clock<20.){
            age=fract(clock*(.27+seed.z*.18)+seed.x);
            p=radial*(1.9+age*age*seed.z*5.);
            p.y=seed.w*35.+3.-age*age*32.;
            alpha=ice*smoothstep(.04,.18,age)*(1.-smoothstep(.39,1.,age));
          }else{
            age=max(0.,clock-37.-seed.x*.86);
            p=radial*(1.7+age*(1.+seed.z*5.));
            p.y=44.9+age*(seed.w-.33)*7.4;
            alpha=stage*smoothstep(0.,.18,age);
            tail=normalize(radial+vec3(0.,seed.w-.33,0.));
          }
          size=.027+.107*pow(seed.z,3.);
          stretch=size*(1.1+seed.w*1.6);
          tint=vec3(.73,.88,1.)*(.59+.57*sin(clock*7.+seed.z*72.));
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        vec2 dir=normalize((modelViewMatrix*vec4(tail,0.)).xy+vec2(.00001));
        v.xy+=dir*position.y*stretch+vec2(dir.y,-dir.x)*position.x*size;
        gl_Position=projectionMatrix*v;
        color=vec4(tint,alpha);
        at=position.xy*2.;
      }`,
    fragmentShader: `
      varying vec4 color; varying vec2 at;
      void main(){
        gl_FragColor=vec4(color.rgb,color.a*max(0.,1.-dot(at,at)));
      }`,
  });
  const sparks = mesh(body, geom, mat);
  sparks.frustumCulled = false;
  sparks.renderOrder = 8;
  return ({ t, heat }) => {
    uniforms.clock.value = t;
    uniforms.fire.value = heat;
    uniforms.ice.value = pulse(1.8, 3.2, 8, 13, t);
    uniforms.stage.value = pulse(37, 37.39, 39, 42.4, t);
    sparks.visible = heat + uniforms.ice.value + uniforms.stage.value > 0;
  };
}
function makeSteam(scene, atlas, debug) {
  const quad = new T.PlaneGeometry(1, 1, 4, 6);
  const geom = new T.InstancedBufferGeometry();
  geom.setIndex(quad.index);
  geom.setAttribute('position', quad.attributes.position);
  geom.setAttribute('uv', quad.attributes.uv);
  const count = 216;
  const random = seeded(1337);
  const offsets = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(
    T.DynamicDrawUsage,
  );
  const shades = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(
    T.DynamicDrawUsage,
  );
  const tiles = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(
    T.DynamicDrawUsage,
  );
  const seeds = Array.from({ length: count }, () => [
    random(),
    random(),
    random(),
    random(),
    random(),
  ]);
  geom.setAttribute('offset', offsets);
  geom.setAttribute('shade', shades);
  geom.setAttribute('tile', tiles);
  const mat = new T.ShaderMaterial({
    uniforms: { atlas: { value: atlas }, debug: { value: debug }, floorY: { value: -10000 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 offset,shade;
      attribute float tile;
      uniform float floorY;
      varying vec2 st;
      varying vec3 response;
      void main(){
        vec4 view=modelViewMatrix*vec4(offset.xyz,1.);
        float c=cos(shade.w),s=sin(shade.w);
        vec2 delta=mat2(c,-s,s,c)*position.xy*offset.w;
        view.xy+=delta;
        // Roll the bottom of each puff along the deck rather than slicing
        // upright sprites on the depth buffer at a straight horizontal edge.
        float y=offset.y+dot(viewMatrix[1].xy,delta);
        float below=max(0.,floorY-y);
        vec2 forward=normalize(cameraPosition.xz-offset.xz+vec2(.00001));
        view.xyz+=mat3(viewMatrix)*vec3(forward.x*.92,1.,forward.y*.92)*below;
        gl_Position=projectionMatrix*view;
        st=(uv+vec2(mod(tile,2.),mod(floor(tile/2.),2.)))*.5;
        response=shade.xyz;
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform float debug;
      varying vec2 st;
      varying vec3 response;
      void main(){
        float density=texture2D(atlas,st).r;
        if(density<.015)discard;
        float edge=1.-smoothstep(.85,1.,length(fract(st*2.)*2.-1.));
        vec3 color=mix(vec3(.095,.117,.16),vec3(.74,.783,.86),density*response.z);
        color+=vec3(1.,.355,.052)*response.y*(.37+density*1.08);
        if(debug==1.)color=vec3(.22,.7,.81);
        if(debug==4.)color=vec3(response.x,response.y,.25);
        gl_FragColor=vec4(color,smoothstep(.03,.51,density)*response.x*edge);
      }`,
  });
  const clouds = mesh(scene, geom, mat);
  clouds.frustumCulled = false;
  clouds.renderOrder = 3;
  const order = Array.from({ length: count }, (_, i) => i);
  const puffs = seeds.map(() => new Float32Array(10));
  return function update(state, camera) {
    const { t, height, range, launch, landing } = state;
    const lifting = t < 17,
      settling = t >= 92;
    const haze = pulse(600, 1600, 3500, 7400, height);
    const trail = pulse(4.5, 7, 21, 29, t);
    clouds.visible =
      lifting ||
      settling ||
      haze > 0 ||
      trail > 0 ||
      (state.separation > 0 && state.separation < 9);
    if (!clouds.visible) return;
    let n = 0;
    const view = camera.matrixWorldInverse.elements;
    mat.uniforms.floorY.value = settling
      ? -height - footHeight + 0.21
      : lifting
        ? -height - 8.7
        : -10000;
    function add(id, x, y, z, size, opacity, hot, color, turn) {
      // Dissolve billboards as a close-up or onboard camera passes through them.
      const depth = view[2] * x + view[6] * y + view[10] * z;
      opacity *= smooth(0.035, 0.58, -(depth + view[14]) / size);
      if (opacity < 0.008 || size < 0.2 || n >= count) return;
      const p = puffs[n++];
      p[0] = x;
      p[1] = y;
      p[2] = z;
      p[3] = size;
      p[4] = opacity;
      p[5] = hot;
      p[6] = color;
      p[7] = turn;
      p[8] = depth;
      p[9] = id % 4;
    }
    if (lifting || settling) {
      const ageBase = lifting ? t - 0.78 : t - 96.5;
      const level = lifting ? -height - 7 : -height - footHeight;
      const origin = lifting ? -range : 491475.4 - range;
      const power = lifting ? launch : landing;
      for (let j = 0; j < 78; j++) {
        const [a, b, c, d, e] = seeds[j];
        const age = ageBase - d * (lifting ? 5.7 : 4.4);
        if (age <= 0) continue;
        const rad = (age * (4.2 + 8 * c) + Math.sqrt(age) * 4) * (lifting ? 1 : 0.68);
        const angle = a * tau;
        const x = rad * Math.sin(angle) + age * 0.88,
          z = rad * Math.cos(angle) * 0.58;
        const size = (4 + Math.sqrt(age) * (7 + 11 * e)) * (lifting ? 1 : 0.416);
        const y = level + (0.1 + 0.22 * b) * size + (lifting ? age * 0.65 : 0);
        const light = power * Math.exp(-rad / (lifting ? 21 : 12)) * (lifting ? 2.46 : 1.34);
        const opacity = smooth(0, 0.45, age) * (1 - smooth(5, 10, age));
        const front = z > 0 ? 0.18 + 0.63 * smooth(4, 26, Math.abs(x)) : 0.96;
        const disperse = lifting ? 1 : 1 - smooth(101.5, 107.5, t);
        add(
          j,
          origin + x,
          y,
          z,
          size,
          opacity * front * disperse,
          light,
          0.55 + b * 0.33,
          (c - 0.5) * 1.6 + age * (e - 0.5) * 0.39,
        );
      }
      if (lifting) {
        for (let j = 144; j < 188; j++) {
          const [a, b, c, d, e] = seeds[j];
          const drift = (a + t * 0.041) % 1;
          add(
            j,
            origin - 89 + drift * 178,
            level + b * 9,
            -13 - 28 * c,
            16 + 26 * d,
            (0.21 + e * 0.28) * pulse(0.02, 0.19, 0.77, 1, drift) * (1 - smooth(3, 9, t)),
            0.073 + launch * 0.8 * Math.exp(-Math.abs(drift - 0.5) * 10),
            0.84 + e * 0.27,
            e + 0.1 * t,
          );
        }
        for (let j = 78; j < 104; j++) {
          const [a, b, c, d] = seeds[j];
          const f = (a + t * 0.36) % 1;
          add(
            j,
            (b - 0.5) * 9 * f,
            28 - f * 17,
            -2.45 + c * 3,
            2 + f * 6,
            0.34 * (1 - f) * (1 - smooth(1.7, 4, t)),
            0,
            0.96,
            d + f,
          );
          const vapor = (c + 0.245 * t) % 1;
          add(
            j,
            1.82 + vapor * (1 + b * 8),
            36.7 - 12 * vapor * vapor,
            1.4 + vapor * d,
            1.1 + vapor * (6 + 4 * a),
            (0.26 + 0.39 * a) * pulse(0, 0.12, 0.42, 1, vapor) * (1 - smooth(1.6, 4.1, t)),
            0,
            1.11,
            d + vapor * 0.9,
          );
          const age = ageBase - 0.45 - 2.7 * a;
          if (age <= 0) continue;
          const side = b > 0.5 ? 1 : -1;
          const radius = age * (3 + 5 * d);
          const size = 5 + Math.sqrt(age) * (4 + 6 * c);
          add(
            j,
            origin + side * (2 + radius),
            level + size * 0.14,
            8.75 + age * (3.5 + c),
            size,
            0.73 * pulse(0.06, 0.78, 4.65, 7, age),
            power * 1.47 * Math.exp(-radius / 15),
            0.66 + d * 0.24,
            1.7 * b + age * (c - 0.4) * 0.38,
          );
        }
      }
    }
    // The ascending stage can enter the first cloud bank while there is
    // still steam at the pad. Give both effects their own fade interval.
    if (haze > 0) {
      for (let j = 0; j < 36; j++) {
        const [a, b, c, d] = seeds[j];
        const h = (((c + (t < 30 ? -t : t) * 0.17) % 1) + 1) % 1;
        add(
          j,
          (a - 0.5) * 505,
          (h - 0.5) * 425,
          -290 + 275 * b,
          80 + 99 * d,
          haze * 0.67 * Math.sin(h * Math.PI),
          0,
          0.95,
          d * 0.83,
        );
      }
    } else if (state.separation > 0 && state.separation < 6) {
      for (let j = 0; j < 21; j++) {
        const [a, b, c, d] = seeds[j];
        const age = state.separation - a * 1.1;
        if (age > 0)
          add(
            j,
            20 + age * (b - 0.45) * 5,
            31 + (d - 0.51) * age * 6,
            (c - 0.5) * 7,
            2 + age * 2.5,
            0.29 * pulse(0, 0.69, 1.3, 4.4, age),
            0,
            0.96,
            c + age * 0.38,
          );
      }
    }
    const cloudRing = pulse(19.2, 22.8, 23.43, 25.4, t);
    if (cloudRing > 0) {
      const dx = Math.sin(state.pitch),
        dy = Math.cos(state.pitch);
      for (let i = 0; i < 77; i++) {
        const [a, b, c, d, e] = seeds[105 + i];
        const age = (a + t * (0.83 + 0.29 * c)) % 1;
        const r = 2.3 + age * (5 + 5 * d);
        const x = Math.cos(b * tau) * r,
          h = 40.4 - (12 + 8 * c) * age;
        add(
          i,
          dx * h + dy * x,
          22 + dy * h - dx * x,
          Math.sin(b * tau) * r,
          2.4 + r * (0.46 + e * 0.6),
          cloudRing * pulse(0, 0.1, 0.24, 0.96, age) * 0.38,
          0.035,
          1.28,
          e + age * (b - 0.5),
        );
      }
    }
    // Deterministic eddy ages keep the wake attached even when seeking backwards.
    if (trail > 0) {
      const dx = Math.sin(state.pitch),
        dy = Math.cos(state.pitch);
      for (let j = 104; j < 144; j++) {
        const [a, b, c, d, e] = seeds[j];
        const age = (a + t * (0.69 + 0.13 * d)) % 1;
        const s = 8 + age * (38 + age * 37),
          rad = 1.3 + age * 8.4;
        const u = rad * (b - 0.5) * 1.7,
          heat = (1 - age) ** 2;
        const alpha =
          trail * 0.53 * pulse(0, 0.16, 0.72, 1, age) * (1 - smooth(height + 1, height + 12, s));
        add(
          j,
          -dx * (22 + s) + dy * u,
          22 - dy * (22 + s) - dx * u,
          -2.3 - rad * c,
          rad * (1.85 + e * 2.65),
          alpha,
          heat * 1.6,
          0.4 + 0.3 * d,
          a + age * (b - 0.5) * 2.2,
        );
      }
    }
    for (let i = 0; i < n; i++) order[i] = i;
    order.length = n;
    order.sort((a, b) => puffs[a][8] - puffs[b][8]);
    for (let j = 0; j < n; j++) {
      const p = puffs[order[j]];
      offsets.setXYZW(j, p[0], p[1], p[2], p[3]);
      shades.setXYZW(j, p[4], p[5], p[6], p[7]);
      tiles.setX(j, p[9]);
    }
    offsets.needsUpdate = shades.needsUpdate = tiles.needsUpdate = true;
    geom.instanceCount = n;
  };
}
export function createExhaust(scene, rocket, atlas, mode) {
  const debug = ['', 'overdraw', 'luminance', 'baseline', 'spawn'].indexOf(mode);
  const booster = thruster(rocket.body, rocket.positions, 0, debug);
  const secondStage = thruster(rocket.upper, [[0, 0]], -3.43, debug);
  const steam = makeSteam(scene, atlas, debug);
  const entry = shockEnvelope(rocket.body);
  const cone = condensation(rocket.body);
  const sparks = fragments(rocket.body);
  const flameLight = new T.PointLight(0xff8034, 0, 65, 1.7);
  rocket.body.add(flameLight);
  const blast = halo(scene);
  blast.material.depthTest = false;
  return function update(state, camera) {
    const { height, throttle, t, engines, upperBurn } = state;
    const spread = smooth(4300, 55000, height);
    const reach = (engines === 9 ? 43 : engines === 3 ? 30 : 19) * Math.sqrt(throttle);
    const cap = height + (t < 38 ? 9 : footHeight);
    booster(t, engines, throttle, spread, Math.min(reach, cap));
    secondStage(t, 1, upperBurn, 1, 32 * upperBurn * smooth(39.3, 42.35, t));
    flameLight.position.y = -Math.min(3, cap * 0.55);
    flameLight.intensity = throttle * (engines === 9 ? 1320 : 490) * (1 + 0.06 * Math.sin(t * 38));
    blast.visible = throttle > 0 && cap < 48 && debug !== 3;
    if (blast.visible) {
      blast.position.set(0, -cap + 0.6, 1);
      const power = throttle * (1 - smooth(12, 48, cap));
      blast.scale.set(90, 44, 1).multiplyScalar(engines === 9 ? 1 : 0.61);
      blast.material.uniforms.glow.value = power * (engines === 9 ? 2.1 : 1.35);
    }
    steam(state, camera);
    entry(state);
    cone(state);
    sparks(state);
  };
}

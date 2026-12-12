/* SPDX-License-Identifier: MIT */
import {
  T,
  seed,
  shape,
  mesh,
  shade,
  uniforms,
  sceneQuad,
  glints,
  tau,
  cos,
  sin,
  mistTexture,
} from '../../shared/frontier/world.js';
import { hubs } from './flow.js';
const mist = `
uniform vec3 sun,ambient,zenith,sunset;
uniform float moment,day,warm;
uniform sampler2D grain;
float speck(vec2 p){return texture2D(grain,p/256.).r;}
float fractal(vec2 p){
 float v=.53*speck(p);
 p=mat2(1.66,-1.38,1.38,1.66)*p+201.;
 v+=.26*speck(p);
 p=mat2(1.74,-1.27,1.27,1.74)*p;
 return v+.134*speck(p)+.07*speck(p*2.04);
}
vec3 sky(vec3 r){
 float y=abs(r.y);
 float alignment=max(0.,dot(r,sun));
 vec3 air=mix(ambient,zenith,1.-exp(-y*6.3));
 float pos=pow(alignment,9.)*.39+pow(alignment,108.)*.42;
 air+=sunset*(pos+exp(-y*12.)*.23);
 return air;
}
vec3 haze(vec3 p,vec3 rgb){
 vec3 eye=p-cameraPosition;
 float d=length(eye);
 float w=1.-exp(-max(0.,d-16.)*(.0065+.0131*exp(-.143*max(0.,p.y))));
 vec3 horizon=sky(normalize(eye));
 return mix(rgb,horizon,w*w);
}`;
export function skyline(ctx, world) {
  const u = uniforms({
    sun: new T.Vector3(),
    ambient: new T.Color(),
    zenith: new T.Color(),
    sunset: new T.Color(),
    day: 0.1,
    warm: 0.8,
    grain: mistTexture(256, 294),
    moment: 0,
  });
  const bg = sceneQuad(
    world,
    mist +
      `
 void main(){
  vec3 r=normalize(ray);
  float y=max(.0,r.y),sh=clamp(dot(r,sun),0.,1.);
  vec3 col=sky(r);
  float fog=exp(-abs(y-.02)*18.);
  vec2 p=r.xz/max(.029,.05+y)*vec2(4.7,1.56)+moment*.004;
  float strat=fractal(p*2.+fractal(p*1.44)*1.61);
  float k=smoothstep(.456,.756,strat)*smoothstep(.013,.24,y);
  col=mix(col,mix(ambient*.42,vec3(.025,.042,.095)+sunset*(.38+.34*sh),smoothstep(.48,.76,strat)),k*.65);
  col+=sunset*(22.*smoothstep(.99965,.99974,sh)+1.2*pow(sh,421.)+.59*pow(sh,2650.));
  col+=fog*ambient*.37;
  gl_FragColor=vec4(col,1.);
 }`,
    u,
  );
  // Every office window occupies one cell in a seeded, world-sized facade.
  // A projected footprint fades sub-pixel mullions into a filtered average.
  const facade = shade(
    u,
    `varying vec3 q,n;varying vec2 uvBlock;
 varying float salt,levels,style,angle;
 attribute vec4 block;
 void main(){
   vec4 pos=instanceMatrix*vec4(position,1.);
   q=pos.xyz;
   n=normalize(mat3(instanceMatrix)*normal);
   salt=block.x;style=block.y;levels=block.z;angle=block.w;
   uvBlock=uv;
   gl_Position=projectionMatrix*modelViewMatrix*pos;
 }`,
    mist +
      `
 varying vec3 q,n;varying vec2 uvBlock;varying float salt,levels,style,angle;
 void main(){
   vec3 face=normalize(n),dir=normalize(q-cameraPosition);
   float pane=dot(dir,face);
   vec3 mirror=reflect(dir,face);
   float vis=pow(1.-abs(pane),2.);
   vec2 tiles=vec2(uvBlock.x*angle,uvBlock.y*levels);
   vec2 grid=fract(tiles),cell=floor(tiles);
   vec2 a=fwidth(tiles);
   vec2 smoothGrid=1.-smoothstep(vec2(.32),vec2(1.32),a);
   float rnd=texture2D(grain,(cell+floor(vec2(salt*130.,salt*617.))+.5)/256.).r;
   float large=texture2D(grain,(floor(cell*vec2(.34,.9))+salt*133.)/256.).r;
   vec2 frame=smoothstep(vec2(.28,.21)-a*.44,vec2(.38,.34)+a*.44,abs(grid-.5));
   frame=mix(vec2(.24,.39),frame,smoothGrid);
   vec3 base=vec3(.0036,.011,.026)*(.47+salt)+vec3(.01,.013,.024)*day;
   vec3 reflected=sky(mirror);
   float skylight=clamp(.72*uvBlock.y+.26*mirror.y,.0,.98);
   float vertical=.152+.58*pow(max(.0,dot(mirror,sun)),12.);
   vec3 glass=base+vertical*reflected*(.13+.62*skylight+.18*vis)*(.19+.35*large+vis);
   float dim=mix(1.31,.24,day);
   float window=smoothstep( .62+.22*salt,.946,(.76*rnd+.52*large));
   float beacon=mod(floor(tiles.y)+floor(salt*12.),17.)<1.?1.:0.;
   float edgeLight=step(.982,fract(uvBlock.x*4.));
   vec3 ice=vec3(.22,.719,1.0);
   vec3 amber=vec3(1.,.398,.121);
   vec3 light=mix(ice,amber,step(.57,large*.64+salt*.79));
   float glow=mix(window,.12,1.-smoothGrid.x)*(.56+salt*.78);
   vec3 emission=(light*glow*dim+ice*.044*beacon)*(1.-frame.x*.84)*(1.-frame.y*.91);
   vec3 structure=mix(glass,base*.35,frame.y*.68+frame.x*.19);
   vec3 rgb=structure+emission;
   float top=smoothstep(.88,1.,uvBlock.y);
   if(style>.5){
    float stripe=step(.975,fract(uvBlock.x*8.+.5));
    float rib=(1.-smoothstep(.007,.018,abs(fract(uvBlock.x*16.+.5)-.5)));
    rgb+=vec3(.001,.025,.057)*(.5+uvBlock.y);
    rgb+=stripe*ice*(.07+top*.5)+rib*vec3(.37,.46,.58)*.18;
    rgb+=ice*.27*beacon*(1.-frame.y);
   }else{
    rgb+=.29*light*step(.953,salt)*edgeLight*uvBlock.y;
    rgb+=vec3(.031,.072,.073)*beacon*step(.7,salt);
    if(abs(n.y)>.5)rgb=base*2.+reflected*.109;
   }
   float low=mix(.84,1.,smoothstep(.0,3.,q.y));
   gl_FragColor=vec4(haze(q,rgb*low),1.);
 }`,
  );
  const r = seed(5051),
    distant = [],
    close = [],
    lamps = [];
  function fill(type, x, y, z, w, h, d, detail = 0) {
    const wide = Math.max(w, d);
    const id = r();
    (detail ? close : distant).push({
      x,
      y,
      z,
      w,
      h,
      d,
      props: [
        id,
        detail,
        Math.floor(h * 5.69),
        Math.max(4, Math.round((detail ? 3.3 : 1) * wide * 5.83)),
      ],
    });
    if (id > 0.7 && h > 9) lamps.push([x, y + h + 0.069, z, 0.215, 0xff3855]);
  }
  // Keep the diagonal sight lines from the three interchange districts clear.
  for (let i = -23; i <= 23; i++)
    for (let j = -23; j <= 23; j++) {
      const x = i * 5.4 + (r() - 0.5) * 1.73,
        z = j * 5.4 + (r() - 0.5) * 1.21;
      const dist = Math.hypot(x, z);
      if (
        dist > 137 ||
        (Math.abs(x) < 10.4 && Math.abs(z) < 75) ||
        hubs.some((h) => Math.hypot(x - h.x, z - h.z) < 6.68)
      )
        continue;
      if (
        (Math.abs(z - 3.4) < 2.7 && Math.abs(x) < 44) ||
        (Math.abs(z - 18) < 2.6 && Math.abs(x) < 46)
      )
        continue;
      if ((Math.abs(Math.abs(x) - 13) < 3 && z > 11 && z < 29) || r() < 0.074) continue;
      let h = 1.8 + Math.pow(r(), 1.65) * (dist > 49 ? 24 : 17);
      if (z > 8 && Math.abs(x) < 24) h *= 0.4;
      if (dist < 29) h *= 0.71;
      const a = 1.68 + r() * 2.41,
        b = 1.81 + r() * 2.32,
        y = 0.75;
      fill('city', x, y, z, a, h, b);
      if (h > 8 || dist < 38) {
        const tier = r() * h * 0.23 + 0.24;
        fill('city', x, h + y, z, a * 0.827, tier, b * 0.84);
        fill('city', x, h + y + tier, z, a * 0.42, 0.52, b * 0.51);
      }
    }
  // Elliptical twisting towers are swept as real surfaces, with repeated
  // instances sharing one smooth geometry and a different window seed.
  const superell = (p) => Math.sign(p) * Math.abs(p) ** 0.74;
  function twist(a, b) {
    const ang = a * tau,
      lean = 0.194 * sin(Math.PI * b),
      k = 1 - 0.295 * b + 0.06 * cos(b * 7.1),
      turn = 0.62 * b;
    const x = superell(cos(ang)) * 0.5 * k,
      z = superell(sin(ang)) * 0.5 * k;
    return [x * cos(turn) + z * sin(turn) + lean, b - 0.5, z * cos(turn) - x * sin(turn)];
  }
  const curved = shape(28, 13, twist, true);
  for (const h of hubs) {
    const main = h.code === 'CEN',
      w = main ? 4.1 : 3.55;
    fill('tower', h.x, 0.78, h.z, w, h.height, w, 1);
    for (const s of [-1, 1]) {
      const dx = main ? s * 2.91 : s * 2.33;
      fill(
        'wing',
        h.x + dx,
        0.77,
        h.z - 0.1 - s * 0.86,
        w * 0.47,
        h.height * (s < 0 ? 0.87 : 0.73),
        w * 0.514,
        1,
      );
    }
  }
  for (let k = 0; k < 32; k++) {
    const angle = (k * tau) / 32,
      rad = 24 + r() * 18,
      x = sin(angle) * rad,
      z = cos(angle) * rad;
    if (z > 4 && Math.abs(x) < 21) continue;
    fill('sky', x, 0.79, z, 2.68, 8 + 16 * r(), 2.59, 1);
  }
  for (const [set, g] of [
    [distant, new T.BoxGeometry(1, 1, 1)],
    [close, curved],
  ]) {
    set.sort((a, b) => Math.hypot(a.x, a.z - 15) - Math.hypot(b.x, b.z - 15));
    const blocks = new T.InstancedMesh(g, facade, set.length),
      motor = new T.Object3D();
    set.forEach(({ x, y, z, w, h, d }, i) => {
      motor.position.set(x, y + h * 0.5, z);
      motor.scale.set(w, h, d);
      motor.updateMatrix();
      blocks.setMatrixAt(i, motor.matrix);
    });
    g.setAttribute(
      'block',
      new T.InstancedBufferAttribute(new Float32Array(set.flatMap((b) => b.props)), 4),
    );
    world.add(blocks);
  }
  const leds = glints(world, lamps, ctx.pixels, 4.2);
  return {
    u,
    update(s, m) {
      const d = m.day,
        t = m.warm;
      u.sun.value.set(-0.43, 0.079 + d * 0.054 - t * 0.079, -1).normalize();
      u.ambient.value.setRGB(
        0.023 + 0.124 * d + 0.19 * t,
        0.065 + 0.213 * d + 0.074 * t,
        0.156 + 0.361 * d + 0.047 * t,
      );
      u.zenith.value.setRGB(
        0.001 + 0.021 * d + 0.009 * t,
        0.008 + 0.119 * d + 0.006 * t,
        0.046 + 0.263 * d + 0.032 * t,
      );
      u.sunset.value.setRGB(1.58, 0.516, 0.193).multiplyScalar(0.026 + 0.281 * d + 0.738 * t);
      u.day.value = d;
      u.warm.value = t;
      u.moment.value = s.t;
      leds.material.uniforms.power.value = 3.29 + 1.21 * sin(s.t * 4.78);
    },
  };
}
// Render the inverted bank once at a limited, adaptive resolution. The same
// off-axis projection is used for reflections, including on portrait screens.
export function river(ctx, world, u) {
  const { cam, display } = ctx;
  const reflected = new T.PerspectiveCamera();
  // Omit tiny ribs, trees and propellers from the half-resolution reflection.
  // A second visibility layer keeps the primary camera fully detailed.
  ctx.scene.traverse((o) => {
    if (
      o.isLight ||
      o.isPoints ||
      (o.isMesh &&
        (o.geometry.getAttribute('block') ||
          o.geometry.type === 'PlaneGeometry' ||
          o.geometry.type === 'BoxGeometry' ||
          (o.geometry.parameters?.radialSegments ?? 0) >= 28))
    )
      o.layers.enable(1);
  });
  const target = new T.WebGLRenderTarget(4, 4, {
    type: display.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  });
  const water = mesh(
    world,
    new T.PlaneGeometry(22, 198),
    shade(
      { ...u, image: { value: target.texture } },
      `varying vec3 point;varying vec4 screen;
 void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  screen=projectionMatrix*viewMatrix*vec4(point,1.);
  gl_Position=screen;
 }`,
      mist +
        `
 uniform sampler2D image;varying vec3 point;varying vec4 screen;
 void main(){
   vec2 uv=screen.xy/screen.w*.5+.5;uv.y=1.-uv.y;
   float d=length(cameraPosition-point);
   vec2 p=vec2(point.x*2.61,point.z*7.05);
   float n=fractal(p+moment*.37);
   float f=fractal(.65*p+vec2(.29,-.37)*moment);
   uv+=vec2(.004*(f-.5),.067*(n-.52))*(1.+19./max(d,2.));
   vec3 mirror=texture2D(image,clamp(uv,vec2(.001),vec2(.999))).rgb;
   float fres=pow(1.-abs(normalize(cameraPosition-point).y),2.2);
   vec3 rgb=mix(vec3(.002,.041,.071),mirror*vec3(.73,.8,.89),.42+.52*fres);
   rgb+=vec3(.013,.07,.123)*smoothstep(.63,.88,n);
   gl_FragColor=vec4(haze(point,rgb),1.);
 }`,
    ),
    0,
    0,
    0,
    false,
  );
  water.rotation.x = -Math.PI / 2;
  const size = new T.Vector2();
  return {
    render() {
      display.getDrawingBufferSize(size);
      const factor = Math.min(
        0.49,
        (ctx.cheap || ctx.embedded ? 424 : 768) / Math.max(size.x, size.y),
      );
      target.setSize(
        Math.max(1, Math.floor(size.x * factor)),
        Math.max(1, Math.floor(size.y * factor)),
      );
      reflected.copy(cam);
      reflected.layers.set(1);
      reflected.position.y *= -1;
      reflected.quaternion.set(
        -cam.quaternion.x,
        cam.quaternion.y,
        -cam.quaternion.z,
        cam.quaternion.w,
      );
      reflected.projectionMatrix.elements[9] *= -1;
      reflected.updateMatrixWorld();
      water.visible = false;
      const restore = display.getRenderTarget();
      display.setRenderTarget(target);
      display.render(ctx.scene, reflected);
      display.setRenderTarget(restore);
      water.visible = true;
    },
    dispose() {
      target.dispose();
    },
  };
}

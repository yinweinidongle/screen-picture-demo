/* SPDX-License-Identifier: MIT */
import {
  T,
  sceneQuad,
  mesh,
  pass,
  coords,
  mistTexture,
  uniforms,
  shade,
  cos,
  sin,
  trace,
  samples,
  tau,
  orbit,
  glints,
  seed,
} from '../../shared/frontier/world.js';
const textureNoise = `uniform sampler2D turbulence;
float field(vec2 p){return texture2D(turbulence,p/256.).r;}
float vapor(vec2 p){
 float f=.5*field(p);p=mat2(1.53,-1.38,1.38,1.53)*p+2.;
 f+=.28*field(p);p=mat2(1.56,-1.48,1.48,1.56)*p+16.;
 f+=.135*field(p);f+=.08*field(p*2.14);return f;
}
uniform float t,highlight,haze,filterOn;
uniform vec3 planet;`;
// The photosphere is intersected analytically: its limb, corona, and the
// occultation share a common origin, even during a camera move.
const sun =
  textureNoise +
  `
void main(){
 vec3 r=normalize(ray),e=cameraPosition;
 float axial=dot(-e,r);
 vec3 perp=e+r*axial;
 float rr=length(perp)/6.;
 vec2 hazeUV=r.xy*4.+r.z*vec2(1.1,-1.7);
 float neb=vapor(hazeUV*2.4);
 vec3 space=vec3(.00035,.00048,.0025)+vec3(.013,.006,.023)*neb*neb;
 space+=vec3(.009,.018,.038)*pow(neb,4.);
 if(axial<=0.){gl_FragColor=vec4(space,1.);return;}
 float arc=atan(perp.y,perp.x)+.5*perp.z/max(.1,length(perp));
 float d=abs(rr-1.);
 vec2 band=vec2(arc*53.,rr*3.);
 float whisker=vapor(band+vapor(band*.22+t*.023)*2.);
 float flame=vapor(band*vec2(.48,12.)+vec2(t*.08,-t*.41)+whisker*3.);
 float corona=(.08+.64*whisker)*exp(-d*2.35)+pow(whisker*1.16,5.)*.68*exp(-d*5.)+pow(flame*1.14,4.)*1.47*exp(-d*15.);
 corona+=exp(-d*92.)*2.;
 vec3 outer=space+vec3(.75,.174,.034)*corona;
 vec3 n=(perp-r*(6.*sqrt(max(0.,1.-rr*rr))))/6.;
 vec2 p=vec2(atan(n.z,n.x),asin(clamp(n.y,-1.,1.)))*29.;
 p.x+=t*.115;
 float granules=vapor(p*4.+vapor(p*.74+t*.021)*2.);
 float plage=vapor(p*.77+vec2(.0,.023*t));
 float temp=clamp(granules*.67+plage*.48,0.,1.);
 vec3 core=mix(vec3(.7,.08,.018),vec3(3.5,1.35,.43),temp*temp*1.43);
 core*=.46+1.08*sqrt(max(0.,1.-rr*rr));
 core*=1.-smoothstep(.72,.91,plage)*.85;
 core+=vec3(.83,.38,.09)*exp(-d*76.);
 vec3 rgb=mix(core,outer,smoothstep(.999,1.001,rr));
 float go=dot(planet-e,r);vec3 q=e-planet+go*r;float atm=length(q)/1.33;
 if(go>0. && (axial>go || rr>1.)){
 float glow=exp(-max(0.,atm-1.)*(11.-haze*4.));
 float sunset=pow(max(0.,dot(normalize(q),-normalize(planet))),2.);
 rgb+=vec3(1.9,.79,.23)*pow(sunset,15.)*pow(glow,2.)*(.86+cos(arc*81.+flame*3.)*.13);
 rgb+=glow*(.12+sunset)*mix(vec3(1.54,.39,.055),vec3(.36,.69,1.),highlight*.48);
 rgb+=exp(-abs(atm-1.02)*83.)*(.08+sunset)*vec3(1.,.67,.23)*(1.+1.8*highlight);
 float ring=1.04+highlight*.054;
 if(filterOn>.5)rgb+=vec3(.22,.83,1.)*exp(-abs(atm-ring)*272.)*1.02;
 }
 gl_FragColor=vec4(rgb,1.);
}`;
const gas =
  coords +
  textureNoise +
  `
 void main(){
 vec3 n=normalize(pos),light=-normalize(planet),eye=normalize(cameraPosition-worldPoint);
 float sunCos=dot(n,light);
 float mu=clamp(dot(n,eye),0.,1.);
 float y=n.y*.97+n.x*.19;
 float a=atan(n.z,n.x)*.97+t*.034;
 vec2 pt=vec2(a*5.,y*37.);
 float warp=vapor(pt*1.06+vec2(t*.07,y));
 float weather=vapor(pt*vec2(.68,2.9)+.55*warp);
 float front=vapor(pt*vec2(1.74,3.74)+vec2(weather,warp)*1.6);
 float stripe=.48+.27*cos(y*31.+weather*3.)+.17*cos(y*56.+front*1.7)+.13*cos(y*109.+warp*2.);
 float jet=vapor(vec2(a*11.,y*167.)+vec2(.3*t+warp,weather*1.8));
 float d=clamp(stripe*.6+warp*.22+jet*.24+front*.18-.13,0.,1.);
 vec3 gas=mix(vec3(.094,.044,.03),vec3(.88,.612,.409),d);
 float lit=smoothstep(-.27,.59,sunCos);
 vec3 deep=mix(vec3(.00048,.00078,.0025),vec3(.009,.017,.024),weather*d);
 vec3 rgb=gas*vec3(2.6,1.17,.57)*pow(lit,1.73)+deep*(1.+2.42*(1.-mu));
 float limb=pow(1.-mu,4.);
 rgb+=vec3(.032,.11,.205)*pow(1.-mu,2.)*(.21+haze*.21);
 rgb+=mix(vec3(1.,.19,.069),vec3(1.,.54,.17),highlight)*limb*(4.4*lit+.49);
 rgb+=vec3(.17,.32,.53)*pow(1.-mu,9.)*(.83+1.96*highlight);
 gl_FragColor=vec4(rgb,1.);
 }`;
export function create(ctx) {
  const { scene, pixels } = ctx;
  Object.assign(ctx.settings, {
    bloom: 0.29,
    exposure: 1.04,
    threshold: 0.91,
    ao: 0,
    vignette: 1.19,
    grain: 0.69,
  });
  const u = uniforms({
    t: 0,
    turbulence: mistTexture(256, 410),
    highlight: 0,
    haze: 0,
    filterOn: 1,
    planet: new T.Vector3(),
  });
  sceneQuad(scene, sun, u);
  const planet = mesh(
    scene,
    new T.SphereGeometry(1.33, 128, 72),
    shade(u, pass, gas),
    0,
    0,
    0,
    false,
  );
  // A curved orbital guide is rendered only in the remote camera.
  const path = trace(
    scene,
    samples(220, (k) => [16 * sin(k * tau), 0.79 * cos(k * tau), 16 * cos(k * tau)]),
    0xcbdcfc,
    0.4,
    true,
  );
  const r = seed(281),
    stars = [];
  for (let i = 0; i < 13200; i++) {
    const a = r() * tau,
      y = r() * 2 - 1,
      l = Math.sqrt(1 - y * y);
    stars.push([
      cos(a) * l * 220,
      y * 220,
      sin(a) * l * 220,
      0.12 + r() ** 6 * 1.06,
      [0x928ea8, 0xffe8b5, 0xabc9ff][i % 3],
    ]);
  }
  const sky = glints(scene, stars, pixels, 0.61);
  sky.material.vertexShader = sky.material.vertexShader.replace(
    'light=lamp.rgb',
    `vec3 d=normalize(position-cameraPosition);
 float a=dot(-cameraPosition,d);
 float mask=(a>0.&&length(cameraPosition+a*d)<6.04)?0.:1.;
 light=mask*lamp.rgb`,
  );
  return {
    camera(s, m) {
      const [x, y, z] = m.planet;
      return orbit(
        [
          [x - 0.41, y + 0.09, z, 0.014, 0.105, 7.94, 35.7],
          [0, 0, 0, 0.0, 0, 108, 13.6],
          [x - 0.89, y + 0.47, z, -0.32, 0.03, 3.34, 36],
          [0, 0, 0, 0.86, 0.68, 57, 43],
          [x, y, z, -2.36, 0.28, 6.87, 38],
        ],
        s,
        {
          yaw: s.view === 1 ? 0 : 0.036,
          speed: 0.095,
          pitch: s.view === 1 ? 0 : 0.023,
          zoom: 0.03,
        },
      );
    },
    transition: 2.84,
    clip: () => [0.024, 360],
    dissolve(a, b) {
      return a === 3 || b === 3 || a === 4 || b === 4;
    },
    frame(s, m) {
      planet.position.fromArray(m.planet);
      u.planet.value.copy(planet.position);
      u.t.value = s.t;
      u.haze.value = s.haze * 0.01;
      u.highlight.value = m.amount;
      u.filterOn.value = +s.ring;
      path.visible = s.view === 3;
    },
  };
}

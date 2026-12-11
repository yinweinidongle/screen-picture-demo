import * as T from 'three';
import { mesh } from './geometry.js';
import { smooth } from './mission.js';

const fragmentShader = `
  uniform sampler2D twilight, planet, sunrise, cloudsea;
  uniform float clock, seaY, orbit, travel, land, storm,shipX, clouds, returning, fire;
  varying vec3 ray;
  varying vec2 screenUV;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  vec3 ocean(vec3 d,vec3 sky,float angle,float sun){
    float dist=max(0.,cameraPosition.y-seaY)/max(.00001,-d.y);
    vec2 ground=cameraPosition.xz+d.xz*dist;
    vec2 p=ground+vec2(-min(shipX,6000.),clock*.56);
    vec2 w=p*vec2(.18,.54);
    float fine=1.-smoothstep(180.,1050.,dist);
    float swell=noise(p*.026+clock*.08);
    float m=.46*noise(.34*w+vec2(0,-clock*.38))+.24*noise(w+vec2(.6*clock,clock*.9))
      +.19*mix(.5,noise(w*3.7),fine)+swell*.11;
    float ridge=smoothstep(.5,.84,m);
    float mist=1.-exp(-.00039*dist);
    vec3 sea=mix(vec3(.012,.062,.116),vec3(.09,.235,.34),m+ridge*.54);
    sea+=vec3(.22,.29,.37)*smoothstep(.68,.86,m)*fine;
    sea=mix(sea,sky*.56+vec3(.036,.064,.11),mist);
    float glint=pow(max(0.,cos(angle-sun)),56.)*exp(3.8*d.y);
    sea+=vec3(1.,.56,.23)*glint*(.24+smoothstep(.46,.77,m)*2.4);
    sea=mix(sea,vec3(.021,.042,.075)+.069*m,land);
    if(shipX<440. && dist<825.){
      vec2 ship=abs(ground-vec2(shipX,0.))-vec2(25.7,43.9);
      float edge=length(max(ship,0.));
      float foam=1.-smoothstep(-1.,5.,edge+4.*(m-.5)+1.25*sin(clock+ground.x*.17));
      float shadow=1.-smoothstep(0.,11.,edge+2.*m);
      sea*=1.-.75*shadow;
      sea+=vec3(.56,.73,.86)*foam*smoothstep(.29,.71,noise(w*1.4+clock*.58));
      sea+=vec3(.16,.37,.61)*exp(-edge*.09)*ridge;
      float plume=length(ground-d.xz*dot(ground,d.xz));
      sea+=vec3(1.,.27,.047)*exp(-plume*.12)*ridge*fire;
    }
    return sea;
  }
  vec3 starfield(vec3 d){
    // Sample a direction in 3D so there is never a longitude cut at the poles.
    vec3 p=d*258.,i=floor(p);
    float rnd=hash(i.xy+i.z*vec2(17.,83.));
    vec3 v=fract(p)-.5;
    float speck=smoothstep(.984,1.,rnd)*exp(-dot(v,v)*13.);
    return vec3(.009,.019,.05)+mix(vec3(.48,.7,1.),vec3(1.,.86,.67),hash(i.yz))*speck*1.8;
  }
  vec3 solar(vec2 p, float intensity) {
    float r=length(p);
    float rays=pow(abs(sin(atan(p.y,p.x)*6.)),14.);
    vec3 halo=vec3(1.,.37,.088)*(.52*exp(-5.*r)+.39*exp(-16.*r));
    halo+=vec3(1.,.68,.3)*exp(-31.*r)*(1.25+.7*rays);
    halo+=vec3(1.,.82,.58)*(1.-smoothstep(.008,.013,r));
    halo+=vec3(1.,.52,.28)*exp(-372.*abs(p.y)-6.*abs(p.x))*.55;
    return intensity*halo;
  }
  vec3 atmosphere(vec3 d,float angle,float el){
    float sun=mix(.595,.28,returning);
    float dx=angle-sun;
    float longitude=sin(angle*.68);
    float seam=1.-smoothstep(2.1,3.14,abs(angle));
    vec2 uv=vec2(.604+.398*dx,.004+max(.0,el)*1.14);
    vec3 low=texture2D(sunrise,uv).rgb;
    vec3 dusk=texture2D(twilight,vec2(.47+.75*longitude,.05+max(.0,el)*1.17)).rgb;
    low=mix(low,dusk,.075+.51*returning);
    low=mix(low,vec3(.075,.144,.247),1.-seam);
    low=mix(low,vec3(.012,.04,.102),smoothstep(.77,1.29,uv.y));
    low+=solar(vec2(dx,el-mix(.089,.038,returning)),seam*.88);
    if(el<0. && clouds<1.) low=mix(low,ocean(d,low,angle,sun),smoothstep(0.,.005,-el));
    if(clouds<=0.) return low;
    // Stereographic near-field projection retains the cloud shapes when
    // looking straight down. Blend to the panorama only near the skyline.
    float drift=(travel-.5)*.115+clock*.0004;
    float down=smoothstep(.06,.46,-el);
    vec2 top=vec2(.48+drift+.36*longitude,.777+d.y*.73);
    vec3 layer=texture2D(cloudsea,top).rgb;
    layer=mix(layer,vec3(.016,.046,.109),smoothstep(.934,1.33,top.y));
    if(down>0.){
      vec2 nadir=vec2(.46+drift,.185)+d.xz*vec2(.393,-.817)/(1.-d.y);
      vec3 floorColor=texture2D(cloudsea,nadir).rgb;
      if(nadir.y<.16){
        vec2 back=vec2(.63-nadir.x*.43,.45-nadir.y*.47);
        floorColor=mix(floorColor,texture2D(cloudsea,back).rgb,1.-smoothstep(.005,.16,nadir.y));
      }
      layer=mix(layer,floorColor,down);
    }
    layer=mix(vec3(.12,.22,.36),layer,max(seam,down));
    return mix(low,layer,clouds);
  }
  vec3 earth(vec3 d,float angle,float el){
    vec2 forward=normalize(-vec2(viewMatrix[0].z,viewMatrix[2].z));
    float bend=1.-dot(normalize(d.xz),forward);
    float h=el+.086+.47*bend/(1.+1.4*bend)*smoothstep(-1.26,-.46,el);
    float sun=angle-.865-.55*returning;
    float depth=max(0.,-h);
    // Project only the ocean and cloud area of the panorama. Generate the
    // continuous thin atmospheric limb independently of the source image.
    float u=.452+.397*angle+travel*.152;
    float v=.637-.611*(1.-exp(-1.86*depth));
    vec2 coords=vec2(u,v);
    // Overlap two different longitudes rather than mirroring cloud banks.
    float blend=smoothstep(.316,.49,abs(u-.5));
    vec3 base=texture2D(planet,coords).rgb;
    if(blend>0.) base=mix(base,texture2D(planet,coords-vec2(sign(u-.5)*.691,0.)).rgb,blend);
    if(el<-.52) base=mix(base,texture2D(planet,vec2(.42+travel*.23,.27)+d.xz*vec2(.39,-.285)).rgb,smoothstep(.52,1.,-el));
    float seam=1.-smoothstep(2.45,3.14,abs(angle));
    base=mix(vec3(.035,.132,.25),base,max(seam,smoothstep(.5,1.44,-el)));
    base*=vec3(.82,.95,1.07)*(.92-.19*smoothstep(.2,1.1,depth));
    base*=1.-.30*exp(-depth*5.);
    vec3 surface=mix(base,vec3(.11,.321,.623),.73*exp(-depth*13.));
    vec3 night=starfield(d);
    vec3 sky=mix(surface,night,smoothstep(-.006,.008,h));
    float warm=exp(-abs(sun)*4.);
    sky+=mix(vec3(.004,.15,.55),vec3(1.,.28,.094),warm)*exp(-abs(h)*39.);
    sky+=mix(vec3(.35,.70,1.),vec3(1.,.85,.54),warm)*exp(-abs(h)*154.);
    sky+=vec3(.013,.084,.25)*exp(-abs(h)*8.);
    sky+=solar(vec2(sun,h-.015),.97)*(.29+.71*smoothstep(-.07,.009,h));
    return sky;
  }
  void main(){
    vec3 d=normalize(ray);
    float angle=atan(d.x,-d.z);
    float el=asin(clamp(d.y,-1.,1.));
    vec3 sky=vec3(0.);
    if(orbit<1.)sky=atmosphere(d,angle,el);
    if(orbit>0.)sky=mix(sky,earth(d,angle,el),orbit);
    float haze=storm*(.16+.49*noise(d.xy*8.+clock*.36)+.35*noise(d.xy*25.-clock*.44));
    sky=mix(sky,vec3(.86,.80,.81),haze);
    float vignette=1.-.29*dot(screenUV-.5,screenUV-.5);
    gl_FragColor=vec4(sky*vignette+(hash(gl_FragCoord.xy)-.5)/390.,1.);
  }
`;
export function createHorizon(scene, twilight, planet, sunrise, cloudsea) {
  for (const texture of [twilight, planet, sunrise, cloudsea]) {
    texture.wrapS = T.MirroredRepeatWrapping;
    texture.minFilter = T.LinearFilter;
    texture.generateMipmaps = false;
  }
  const uniforms = {
    sunrise: { value: sunrise },
    cloudsea: { value: cloudsea },
    clouds: { value: 0 },
    returning: { value: 0 },
    fire: { value: 0 },
    twilight: { value: twilight },
    planet: { value: planet },
    clock: { value: 0 },
    seaY: { value: 0 },
    orbit: { value: 0 },
    travel: { value: 0 },
    land: { value: 1 },
    storm: { value: 0 },
    shipX: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec3 ray;varying vec2 screenUV;
      void main(){
        screenUV=uv;
        ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,.9999,1.);
      }`,
    fragmentShader,
  });
  const sky = mesh(scene, new T.PlaneGeometry(2, 2), mat);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  return function update({ t, range, height, throttle }, sea) {
    uniforms.clock.value = t;
    uniforms.travel.value = range / 500000;
    uniforms.orbit.value = smooth(11800, 31500, height);
    uniforms.clouds.value = smooth(880, 3680, height);
    uniforms.returning.value = smooth(45, 63, t);
    uniforms.fire.value = throttle;
    uniforms.storm.value = 0.67 * smooth(1050, 1850, height) * (1 - smooth(1850, 4300, height));
    uniforms.land.value = t > 47 ? 0 : 1 - smooth(120, 850, height);
    uniforms.shipX.value = 491475.4 - range;
    uniforms.seaY.value = sea;
  };
}

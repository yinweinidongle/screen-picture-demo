/* SPDX-License-Identifier: MIT */
import { sceneQuad, uniforms, noise, seed, lit } from '../frontier/world.js';
export function lake(ctx, night = false) {
  const u = uniforms({ moment: 0 });
  sceneQuad(
    ctx.scene,
    noise +
      `
 uniform float moment;
 vec3 paint(vec3 d,float water){
 float h=max(0.,d.y+.08);
 vec3 sun=normalize(vec3(-.42,.083,-1.));
 float l=length(d-sun);
 float x=atan(d.x,-d.z);
 float hill=.02+.035*n2(vec2(x*16.,4.))+.026*n2(vec2(x*58.,7.));
 vec2 p=vec2(x*2.5,h*6.);
 float f=fb2(p+moment*.006+fb2(p*.9));
 vec3 col;
 #ifdef NIGHT
 col=mix(vec3(.048,.015,.14),vec3(.002,.005,.023),smoothstep(.0,.39,h));
 col+=vec3(.015,.023,.061)*f*f*2.;
 col+=vec3(.084,.018,.11)*exp(-12.*h);
 col+=vec3(.35,.54,.87)*step(.998,hash21(floor(d.xy*539.)))*smoothstep(.12,.5,h);
 #else
 col=mix(vec3(1.58,.46,.13),vec3(.07,.17,.33),smoothstep(.09,.66,h));
 col+=vec3(2.,.8,.19)*exp(-6.*l)+vec3(5.,4.,1.7)*(1.-smoothstep(.039,.041,l));
 col=mix(col,vec3(.28,.082,.115)+vec3(.73,.31,.17)*exp(-6.*l),smoothstep(.46,.78,f)*.79);
 if(d.y<hill+.078*n2(vec2(x*4.,2.)))col=vec3(.28,.097,.109)+vec3(.85,.38,.12)*exp(-6.*l);
 #endif
 if(d.y<hill)col=vec3(.024,.018,.041);
 return col;
 }
 void main(){
 vec3 d=normalize(ray);
 float water=step(d.y,0.);
 if(water>.5){
 vec2 p=d.xz/max(.003,-d.y);
 float r=n2(vec2(p.x*7.,p.y*35.+moment*.62))-.5;
 d.y=abs(d.y)+r*(.037+abs(d.y)*.32);d.x+=r*.02;}
 vec3 col=paint(d,water);
 if(water>.5)col=col*.48+vec3(.005,.009,.018);
 gl_FragColor=vec4(col,1.);
 }`,
    u,
  ).material.defines = night ? { NIGHT: 1 } : {};
  if (night) {
    const b = ctx.fabric.batch(ctx.scene, false),
      rng = seed(99),
      black = lit(0x0a1025),
      a = lit(0x57b6ff, 2),
      c = lit(0xff9c62, 3);
    for (let i = 0; i < 145; i++) {
      const x = (i - 72) * 1.27,
        h = 1.1 + rng() ** 3 * 6,
        z = -57 - rng() * 18;
      b.box(x, -4 + h / 2, z, 1.21, h, 1.7, black);
      if (i % 8 === 0) b.pipe([x, h - 4, z], [x, h - 2.3, z], 0.034, c);
      for (let j = 0; j < h * 4; j++)
        if (rng() < 0.52)
          b.box(x, h - 4 - j * 0.25, z + 0.87, rng(), 0.061, 0.045, rng() < 0.64 ? a : c);
    }
    b.flush();
  }
  return (t) => (u.moment.value = t);
}

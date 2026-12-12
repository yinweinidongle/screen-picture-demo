/* SPDX-License-Identifier: MIT */
import { T, canvasMap, noise, tau } from '../../shared/prism/objects.js';
export function motif() {
  const tex = canvasMap(2048, 1200, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff';
    g.fillStyle = '#fff';
    const band = (y, k = 2) => g.fillRect(0, y, w, k);
    for (const y of [
      6, 29, 34, 81, 84, 225, 230, 357, 376, 382, 865, 875, 885, 1041, 1045, 1096, 1102, 1178,
    ])
      band(y, y === 6 ? 8 : 2);
    g.lineWidth = 2.65;
    g.lineCap = 'round';
    function petal(len, width) {
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-width * 0.6, -len * 0.42, -width, -len * 0.73, 0, -len);
      g.bezierCurveTo(width, -len * 0.73, width * 0.6, -len * 0.42, 0, 0);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) {
      g.save();
      g.translate(((i + 0.5) * w) / 40, 1031);
      petal(142, 19);
      g.lineWidth = 1.6;
      petal(122, 13);
      g.beginPath();
      g.moveTo(0, -21);
      g.lineTo(0, -107);
      g.stroke();
      g.restore();
    }
    for (let i = 0; i < 16; i++) {
      const k = w / 16;
      g.save();
      g.translate((i + 0.5) * k, 271);
      g.beginPath();
      g.moveTo(-k / 2, 27);
      g.quadraticCurveTo(-k * 0.4, -7, 0, -7);
      g.bezierCurveTo(31, -8, 50, 18, 26, 37);
      g.bezierCurveTo(0, 55, -24, 17, 1, 13);
      g.stroke();
      g.beginPath();
      g.moveTo(26, 37);
      g.quadraticCurveTo(48, 33, k / 2, 27);
      g.stroke();
      g.translate(-33, -68);
      g.rotate(0.52);
      petal(96, 13);
      g.restore();
    }
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(((i + 0.5) * w) / 8, 600);
      g.lineWidth = 3;
      for (let k = 0; k < 10; k++) {
        g.rotate(tau / 10);
        g.save();
        g.translate(0, -27);
        petal(83, 22);
        g.restore();
      }
      for (const r of [20, 26, 115, 120]) {
        g.beginPath();
        g.arc(0, 0, r, 0, tau);
        g.stroke();
      }
      g.scale(1, 1.72);
      for (let j = 0; j < 2; j++) {
        g.beginPath();
        g.moveTo(-126, 0);
        g.bezierCurveTo(-102, -64, -24, -72, 0, -112);
        g.bezierCurveTo(24, -72, 102, -64, 126, 0);
        g.stroke();
        g.beginPath();
        g.moveTo(0, -114);
        g.lineTo(-6, -121);
        g.lineTo(0, -129);
        g.lineTo(6, -121);
        g.closePath();
        g.fill();
        g.rotate(Math.PI);
      }
      g.restore();
    }
    for (let i = 0; i < 64; i++) {
      const x = (w * i) / 64;
      g.beginPath();
      g.moveTo(x, 1064);
      g.lineTo(x + 19, 1064);
      g.lineTo(x + 19, 1081);
      g.lineTo(x + 9, 1081);
      g.lineTo(x + 9, 1073);
      g.lineTo(x + 26, 1073);
      g.lineTo(x + 26, 1055);
      g.lineTo(x + 32, 1055);
      g.lineTo(x + 32, 1064);
      g.stroke();
    }
  });
  tex.wrapS = T.RepeatWrapping;
  return tex;
}
export const vertex = `attribute vec2 edge;
 varying vec3 p,w,n;varying vec2 slot,v;
 void main(){
   slot=edge;v=uv;p=position;
   n=normalize(mat3(modelMatrix)*normal);w=(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`;
export const fragment =
  noise +
  `
 varying vec3 p,w,n;varying vec2 slot,v;
 uniform sampler2D paint;
 uniform float scan,clock,polish,dye,angle,picked,open,match;
 float craze(vec2 p){
   vec2 j=floor(p),f=fract(p);
   float a=8.,b=8.;
   for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){
     vec2 t=vec2(float(i),float(k));
     vec2 r=t+vec2(hash21(j+t),hash21(j+t+65.09))-f;
     float e=dot(r,r);
     if(e<a){b=a;a=e;}else b=min(b,e);
   }
   return sqrt(b)-sqrt(a);
 }
 void main(){
   vec3 N=normalize(n),V=normalize(cameraPosition-w);
   if(dot(N,V)<.0)N=-N;
   float cell=fbm(p*6.91);
   float grain=n3(p*147.);
   vec2 coords=vec2(v.x*9.5,v.y*5.6);
   float width=5.8;
   float hair=craze(coords*width+.18*cell+.069*grain);
   float line=1.-smoothstep(.0,.038+fwidth(hair)*.12,hair);
   float edge=slot.x;
   float crack=1.-smoothstep(.002,.018+fwidth(edge)*.41,edge+.008*cell-.006*grain);
   float art=texture2D(paint,v).r*(1.-step(.5,slot.y));
   float rim=smoothstep(.991,.998,v.y);
   float gilt=max(rim,max(crack*match,max(art*.58,.0)));
   vec3 K=normalize(vec3(sin(angle),.687,cos(angle)));
   N=normalize(N+vec3(cell,grain,cell*grain)*.044);
   vec3 R=reflect(-V,N);
   float facing=max(.0,dot(N,V));
   float A=max(dot(K,N),.0);
   vec3 jade=mix(vec3(.018,.143,.138),vec3(.255,.51,.409),cell);
   if(dye>.5)jade=mix(vec3(.01,.043,.176),vec3(.041,.174,.32),cell);
   if(dye>1.5)jade=mix(vec3(.521,.446,.32),vec3(.939,.862,.679),cell);
   jade*=.77+.26*grain+.16*cell;
   jade=mix(jade,vec3(.053,.019,.008),line*.439);
   jade=mix(jade,vec3(.015,.039,.035),art*.94);
   vec3 col=jade*(.165+.82*A+.21*max(.0,dot(N,vec3(-.6,.4,-.9))))*vec3(1.,.946,.897);
   float gloss=.21+.79*polish;
   float panel=smoothstep(.14,.35,R.y)*smoothstep(-.91,-.78,R.x)*(1.-smoothstep(-.56,-.44,R.x));
   panel+=.87*exp(-abs(R.x-.7)*24.)*smoothstep(-.75,.36,R.y);
   float spec=pow(max(.0,dot(N,normalize(K+V))),mix(25.,154.,polish));
   float fres=pow(1.-facing,2.);
   col+=gloss*(.56*spec+.32*panel+fres*(.14+max(.0,R.y)*.49))*vec3(.81,.823,.755);
   vec3 metal=vec3(.932,.51,.156)*(.36+A*1.19+.5*grain+.51*panel+1.05*spec+fres*.51);
   col=mix(col,metal,gilt);
   if(slot.y>.5)col*=slot.y>1.5?1.:.47;
   if(slot.y>1.5)col=vec3(.33,.192,.113)*(grain*.51+.21+A*.22);
   col*=.58+.42*smoothstep(-2.86,-2.07,p.y);
   col+=vec3(.326,.121,.02)*picked*(.1+.94*crack+.56*fres);
   if(scan>.5){
     float y=mod(clock*1.24,7.)-3.5;
     if(p.y>y+.09)col*=.158;
     else col=mix(vec3(.01,.098,.13),vec3(.41,.93,.92),fres+crack*.55+line*.145);
     col+=exp(-abs(p.y-y)*21.)*vec3(.84,1.9,1.746);
   }
   gl_FragColor=vec4(col,1.);
 }`;

/* SPDX-License-Identifier: MIT */
import {
  T,
  mount,
  mesh,
  shape,
  seed,
  cos,
  sin,
  mix,
  tau,
  metal,
  lit,
  color,
  uniforms,
  rail,
} from '../../shared/frontier/world.js';
import { blueprint, disposition, florets, golden, rays } from './garden.js';

const palettes = [
  [0x780c26, 0xf12e24, 0xffaf99, 0xffb020],
  [0x560e34, 0xc92564, 0xffd7d6, 0xef8052],
  [0x9d3515, 0xff9b16, 0xfff0b1, 0xffd946],
  [0x493479, 0xb682de, 0xffeffc, 0xffc545],
];

// One instanced surface, one set of parameters for colour and shadow passes.
// Rows follow the centre curve. Cross sections pinch at the base and roll at
// the edge. The spiral diverges continuously rather than in concentric tiers.
const deform = `
 attribute vec4 anatomy,axisData,styleData;
 varying vec4 detail;
 vec3 petal(float x,float v){
  float a=axisData.x, span=axisData.y,angle=axisData.z,w=axisData.w;
  float seed=styleData.x;
  float p=clamp(v,0.,1.);
  float width=w*(.086+.92*pow(max(0.,sin(3.141593*pow(p,1.22))),.616));
  float wobble=sin(13.31*v+seed*38.);
  float folded=.091*sin(p*3.1)*span;
  float bow=anatomy.z*width*x*x;
  bow+=width*(.082*sin(2.*x+seed*4.)+.072*cos(x*7.1+.3*wobble))*(.185+p);
  bow+=width*styleData.z*x*v+.034*wobble*w*abs(x);
  float h=folded+bow-span*(.142*anatomy.w*pow(p,3.03)+.108*anatomy.w*pow(p,7.));
  float along=span*v-width*.122*x*x*(.79+v);
  float dx=anatomy.y+along*cos(angle)-h*sin(angle)-styleData.w*span*p*p*p;
  float dy=anatomy.x+along*sin(angle)+h*cos(angle);
  float dz=width*x*(1.-.13*anatomy.z*x*x)+w*(styleData.z*p*p+.079*wobble*p);
  return vec3(dx*cos(a)-dz*sin(a),dy,dx*sin(a)+dz*cos(a));
 }
`;
const surface = `
 varying vec4 detail;
 uniform vec3 heart,mid,tip,gold;
 float line(float a,float b){return exp(-a*a/(b*b));}
`;
const dye = `
 float x=detail.x,t=detail.y,hue=detail.z,age=detail.w;
 float v=smoothstep(.07,.91,t+.074*hue+.063*age);
 float width=.4+.57*sin(3.14*pow(max(.0,t),1.19));
 float p=x*(14.+width*5.)+sin(3.*x+8.*t+hue*6.)*.516;
 float ribs=.048*sin(p*2.62)+.038*sin(p*5.2+.56)+.021*sin(p*11.58);
 ribs*=1.-smoothstep(.23,.87,fwidth(p));
 float fiber=sin(213.*x+2.*sin(t*19.+p*2.))*(1.-smoothstep(.5,1.8,fwidth(x)*116.));
 float pale=pow(abs(x),5.4)*(.364+.44*t);
 float fold=line(x,.061)*(.113+.067*cos(t*18.));
 vec3 pigment=mix(heart,mid,smoothstep(.032,.72,v));
 pigment=mix(pigment,tip,clamp(.072+.526*pow(v,3.)+.315*pale-.26*(1.-age)+.16*(hue-.5),0.,.94));
 pigment=mix(pigment,gold,(1.-smoothstep(.02,.49,age))*.686*smoothstep(.0,.87,t));
 pigment*=.75+.195*hue+.2*v+ribs+fiber*.031+fold;
 pigment+=tip*(.037*pale+.09*smoothstep(.975,1.,t));
 diffuseColor.rgb=pigment;
`;
function patch(material, u, depth = false) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      deform +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   float px=uv.x*2.-1.;
   vec3 transformed=petal(px,uv.y);
   detail=vec4(px,uv.y,styleData.xy);
  `,
      );
    if (depth) return;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
   float across=uv.x*2.-1.,along=uv.y;
   vec3 tangentU=petal(across+.011,along)-petal(across-.011,along);
   vec3 tangentV=petal(across,along+.003)-petal(across,along-.003);
   vec3 objectNormal=normalize(cross(tangentU,tangentV));
  `,
    );
    Object.assign(shader.uniforms, u);
    shader.fragmentShader =
      surface +
      shader.fragmentShader.replace('#include <color_fragment>', dye).replace(
        '#include <emissivemap_fragment>',
        `
   float trans=.077+.134*v+.122*pale;
   totalEmissiveRadiance+=diffuseColor.rgb*trans*vec3(1.063,.74,.66);
  `,
      );
  };
  material.customProgramCacheKey = () => (depth ? 'ray-depth' : 'ray-silk');
  return material;
}

export function petals(parent, ctx) {
  const plan = blueprint(),
    properties = uniforms({ heart: color(0), mid: color(0), tip: color(0), gold: color(0) });
  const geo = new T.InstancedBufferGeometry();
  const stock = new T.PlaneGeometry(1, 1, ctx.cheap ? 10 : 16, ctx.cheap ? 18 : 26);
  geo.setIndex(stock.index);
  for (const k in stock.attributes) geo.setAttribute(k, stock.attributes[k]);
  const vector = () => new T.InstancedBufferAttribute(new Float32Array(rays * 4), 4);
  const base = vector(),
    axis = vector(),
    mod = vector();
  geo.setAttribute('anatomy', base);
  geo.setAttribute('axisData', axis);
  geo.setAttribute('styleData', mod);
  geo.instanceCount = rays;
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 5.77);
  const mat = patch(
    metal(0xffffff, 0, 0.645, { side: T.DoubleSide, shadowSide: T.DoubleSide }),
    properties,
  );
  const flower = mesh(parent, geo, mat);
  flower.customDepthMaterial = patch(
    new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }),
    null,
    true,
  );
  ctx.assets.push(flower.customDepthMaterial);
  let previous;
  return function expand(s, m) {
    const id = [s.palette, s.bloom, s.dissection].join('.');
    if (id === previous) return false;
    previous = id;
    Object.values(properties).forEach((v, i) => v.value.setHex(palettes[s.palette][i]));
    plan.forEach((f, i) => {
      const a = disposition(f, f.k, m.bloom, m.cut);
      base.setXYZW(i, a.y, a.base, a.channel, a.bend);
      axis.setXYZW(i, f.a, a.length, a.incline, a.width);
      mod.setXYZW(i, f.pigment, f.k, f.torsion, a.wrap);
    });
    base.needsUpdate = axis.needsUpdate = mod.needsUpdate = true;
    return true;
  };
}

export function disk(parent, ctx) {
  const disk = mount(parent),
    rnd = seed(3394);
  const caps = ctx.fabric.batch(disk, true);
  const hair = metal(0xff971d, 0.024, 0.72, { emissive: 0x653109 });
  const grain = metal(0xffc733, 0.021, 0.585, { emissive: 0x77430e });
  const tube = shape(15, 6, (u, v) => {
    const t = tau * u;
    const r = 0.021 + 0.003 * cos(5 * t) + 0.006 * v + 0.019 * v ** 7;
    return [cos(t) * r, 0.164 * v + (0.008 + 0.008 * cos(5 * t)) * v ** 7, sin(t) * r];
  });
  const stems = metal(0xffcf7c, 0.013, 0.53, { side: T.DoubleSide });
  for (let i = 0; i < florets; i++) {
    const q = Math.sqrt(i / florets),
      a = i * golden;
    const r = 0.425 * q;
    const x = r * cos(a),
      z = r * sin(a),
      y = 0.331 + 0.189 * (1 - q * q) + 0.014 * rnd();
    caps.custom(
      tube,
      x,
      y - 0.079,
      z,
      0.58,
      0.94 + rnd() * 0.186,
      0.58,
      [stems, i % 3 ? 0xe36813 : 0xffc838],
      q * 0.31 * sin(a),
      0,
      -q * 0.31 * cos(a),
    );
    caps.pipe([x, y, z], [x * 1.046, y + 0.126, z * 1.046], 0.008, hair, 6);
    caps.ball(
      x * 1.046,
      y + 0.117,
      z * 1.046,
      0.015,
      0.034,
      0.016,
      [grain, i % 4 ? 0xffda63 : 0xffb52b],
      7,
    );
  }
  caps.ball(0, 0.351, 0, 0.412, 0.191, 0.408, metal(0xb8410b, 0, 0.6), 42);
  caps.flush();
  return disk;
}

export function tracing(parent) {
  const group = mount(parent);
  const mat = lit(0xffe798, 1.91);
  for (let k = 0; k < 8; k++) {
    const track = [];
    for (let j = k; j < florets; j += 8) {
      const q = Math.sqrt(j / florets),
        t = j * golden;
      track.push([0.445 * q * cos(t), 0.699 - 0.189 * q * q, 0.445 * q * sin(t)]);
    }
    rail(group, track, 0.0046, mat, 108, false, true, 5);
  }
  return group;
}

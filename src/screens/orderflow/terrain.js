/* SPDX-License-Identifier: MIT */
import {
  T,
  mesh,
  mount,
  pose,
  shape,
  uniforms,
  sceneQuad,
  clamp,
  sign,
} from '../../shared/prism/objects.js';
import { levels, history } from './book.js';

const colors = `
vec3 sideColor(float direction){return direction>0.?vec3(.014,1.,.70):vec3(1.,.109,.149);}
float hair(float x,float w){
 float t=max(.0001,fwidth(x));
 return (1.-smoothstep(0.,t*w,abs(fract(x+.5)-.5)))*(1.-smoothstep(.48,1.36,t));
}`;
const floor = `
${colors}
void main(){
 vec3 d=normalize(ray);
 float t=(-.14-cameraPosition.y)/min(-.00001,d.y);
 vec2 x=(cameraPosition+t*d).xz;
 float haze=exp(-.0016*dot(x,x))*(1.-smoothstep(-.15,0.,d.y));
 float edge=mix(.038,.14,hair(x.y*.25,.87));
 float line=max(hair(x.x,.84),hair(x.y,.84));
 float dotMark=hair(x.x,1.55)*hair(x.y,1.55);
 vec3 tone=mix(vec3(.005,.009,.015),vec3(.002,.005,.01),st.y);
 tone+=mix(vec3(.017,.1,.115),vec3(.12,.008,.024),smoothstep(-8.,8.,x.x))*haze*(.21+line*edge+dotMark*.65);
 tone+=vec3(.027,.06,.068)*exp(-abs(x.x)*4.)*haze;
 gl_FragColor=vec4(tone,1.);
}`;
const surface = `
uniform float frame,camMode;
uniform sampler2D data;
varying vec3 loc;
varying vec2 domain;
varying float height,bid,wall;
float lookup(vec2 p){
 p.x=clamp(p.x,0.,23.);
 p.y=clamp(p.y,0.,${history - 1}.);
 p.x+=bid>0.?0.:24.;
 return texture2D(data,(vec2(p.x,frame-p.y)+.5)/vec2(textureSize(data,0))).r;
}
float smoothLevel(vec2 p){
 return .22*lookup(p)+.156*(lookup(p+vec2(.62,0.))+lookup(p-vec2(.62,0.)))+.117*(lookup(p+vec2(.51,1.47))+lookup(p+vec2(-.51,1.47))+lookup(p+vec2(.51,-1.47))+lookup(p-vec2(.51,1.47)));
}
void main(){
 bid=sign(position.x);
 wall=position.y;
 domain=vec2(uv.x*23.,uv.y*${history - 1}.);
 float value=smoothLevel(domain);
 height=value;
 float h=camMode==1.?.09:1.;
 h*=camMode==3.?.48:1.;
 vec3 q=vec3(position.x, (.14+h*(value*6.5+value*value*4.))*wall,position.z);
 loc=q;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`;
const ribbon = `
${colors}
uniform float frame,camMode,selection;
varying vec3 loc;
varying vec2 domain;
varying float height,bid,wall;
void main(){
 vec3 tone=sideColor(bid);
 float span=domain.y;
 float mask=1.-smoothstep(78.,134.,span);
 float level=hair(domain.x,.84);
 float stripes=hair(span*.5,1.17);
 float edge=pow(max(0.,wall),8.);
 float above=smoothstep(.995,1.,wall);
 float ridge=hair(span*.125,1.5)*hair(domain.x,1.57);
 float lit=exp(-abs(fract(.25+(frame-span)*.014+domain.x*.018)-.5)*45.);
 float rim=1.-abs(dot(normalize(cross(dFdx(loc),dFdy(loc))),normalize(cameraPosition-loc)));
 float z=height;
 float heat=camMode==1.?2.7:1.;
 vec3 c=tone*(.021+z*z*.46*heat+rim*rim*.13);
 c+=tone*(.023+level*.075+stripes*(.17+.8*z+lit*.57)+ridge*.8)*above;
 c+=tone*(.18+z*1.1)*edge*exp(-span*2.);
 c+=vec3(.57,.84,1.)*(ridge*.22+stripes*.67*smoothstep(.43,.8,z)+.57*exp(-span*7.))*above;
 c+=tone*(.011+pow(wall,6.)*.13+hair(wall*9.,.88)*.015+level*(wall*.32))*(1.-above);
 c+=tone*lit*.14;
 float trail=exp(-abs(domain.x-abs(selection)+1.)*13.)*step(.5,bid*selection);
 c+=vec3(.55,.7,.9)*trail*above*(.6+lit);
 if(camMode==3.)c*=.26;
 gl_FragColor=vec4(mix(vec3(.004,.009,.013),c,mask),1.);
}`;

function terrain({ scene, cheap }, frames) {
  // The full two-sided replay fits in a single immutable 48 x 1568 texture.
  const a = new Uint8Array(frames.length * levels * 2);
  frames.forEach((f, i) => {
    for (let j = 0; j < levels; j++) {
      a[i * 48 + j] = Math.min(255, Math.round(f.bids[j].qty / 1.45));
      a[i * 48 + 24 + j] = Math.min(255, Math.round(f.asks[j].qty / 1.45));
    }
  });
  const tex = new T.DataTexture(a, 48, frames.length, T.RedFormat);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const u = uniforms({ data: tex, frame: history, camMode: 0, selection: 0 });
  const m = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: surface,
    fragmentShader: ribbon,
    side: T.DoubleSide,
  });
  const group = mount(scene);

  for (const side of [1, -1]) {
    const x = (t) => side * (0.75 + t * 9.65);
    const n = cheap ? 70 : 125;
    const top = shape(n, cheap ? 140 : 208, (a, b) => [x(a), 1, 5 - 16 * b]);
    const front = shape(n, 1, (a, b) => [x(a), b, 5]);
    for (let i = 0; i < front.attributes.uv.count; i++) front.attributes.uv.setY(i, 0);
    for (const g of [top, front]) {
      const o = mesh(group, g, m, 0, 0, 0, false);
      o.frustumCulled = false;
    }
  }
  return (s, motion) => {
    group.visible = s.view !== 4;
    u.frame.value = history + motion.progress;
    u.camMode.value = s.view;
    u.selection.value = s.selected;
  };
}
function bars(scene) {
  const box = new T.BoxGeometry();
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec3 tint,local;
     void main(){local=position;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 tint,local;
    void main(){
      float h=.5+local.y;
      vec3 p=abs(local);
      float edge=step(.473,max(min(p.x,p.z),min(p.y,max(p.x,p.z))));
      vec3 c=tint*(.044+h*h*.4+.26*edge+.26*step(.46,local.y));
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const blocks = new T.InstancedMesh(box, mat, 512);
  scene.add(blocks);
  blocks.frustumCulled = false;
  const dummy = new T.Object3D(),
    c = new T.Color();
  const picks = [];
  const add = (p, x, y, z, w, h, d, dir, gain) => {
    dummy.position.set(x, y + h * 0.5, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    blocks.setMatrixAt(picks.length, dummy.matrix);
    c.setRGB(...(dir > 0 ? [0.015, 1, 0.68] : [1, 0.11, 0.12])).multiplyScalar(gain);
    blocks.setColorAt(picks.length, c);
    picks.push(p);
  };
  let previous;
  return {
    update(s, m) {
      const state = m.frame.step + '/' + s.view + '/' + s.selected;
      if (previous === state) return;
      previous = state;
      picks.length = 0;
      if (s.view === 4) {
        const recent = m.recent.slice(-84);
        recent.forEach((f, i) => {
          const x = 8 - (recent.length - i - 1) * 0.194;
          const z = (f.price - m.frame.last) * 0.25;
          add(
            'fill:' + f.index,
            x,
            0,
            z,
            0.159,
            0.11 + Math.sqrt(f.qty) * 0.52,
            0.19,
            f.side,
            1.05,
          );
          add('fill:' + f.index, x, 0.01, z, 0.15, 0.015, 6, f.side, 0.13);
        });
      } else
        for (const dir of [1, -1]) {
          const set = dir === 1 ? m.frame.bids : m.frame.asks;
          for (let k = 0; k < levels; k++) {
            const x = dir * (0.75 + (9.65 * k) / 23),
              q = set[k],
              id = dir * (k + 1),
              sel = s.selected === id;
            if (s.view === 3) {
              let y = 0;
              q.orders.forEach((o, i) => {
                const h = o.qty * 0.022;
                add('rank:' + id, x, y, 5.6, 0.31, h, 0.47, dir, sel ? 3.2 : 1.53 - 0.62 * (i % 2));
                y += h + 0.052;
              });
            } else {
              add(
                'rank:' + id,
                x,
                0,
                5.64,
                0.29,
                s.view === 1 ? 0.05 : 0.08 + q.qty * 0.006,
                0.42,
                dir,
                sel ? 4 : 1,
              );
              add(
                'rank:' + id,
                x,
                0,
                6.09,
                0.035,
                0.024,
                k % 4 === 0 ? 0.41 : 0.17,
                dir,
                sel ? 4 : 0.84,
              );
            }
          }
        }
      blocks.count = picks.length;
      blocks.instanceMatrix.needsUpdate = true;
      blocks.instanceColor.needsUpdate = true;
      blocks.boundingSphere = null;
    },
    pick(ray) {
      return picks[ray.intersectObject(blocks, false)[0]?.instanceId];
    },
  };
}
function tape({ scene, pixels }, trades) {
  const points = new T.BufferGeometry(),
    n = trades.length;
  const xyz = new Float32Array(3 * n),
    u = uniforms({ time: 0 });
  u.pixels = pixels;
  trades.forEach(({ step, qty, side }, i) => xyz.set([step, qty, side], i * 3));
  points.setAttribute('position', new T.BufferAttribute(xyz, 3));
  const beads = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float pixels,time;varying float age,side;
   void main(){
     float a=time-position.x;age=a/128.;side=position.z;
     float x=side*.28+sin(position.x*1.54)*.2;
     vec4 camera=modelViewMatrix*vec4(x,.29+sqrt(position.y)*.086,5.-a*.125,1.);
     gl_PointSize=clamp((.052+.018*sqrt(position.y))*pixels/max(.25,-camera.z)*3.,1.,pixels*.17);
     gl_Position=projectionMatrix*camera;
   }`,
      fragmentShader: `${colors}varying float age,side;
   void main(){
     vec2 p=gl_PointCoord-.5;float q=dot(p,p);
     gl_FragColor=vec4((sideColor(side)*(2.1*exp(-q*24.)+.19*exp(-q*8.))+1.75*exp(-q*134.))*(1.-age),1.);
   }`,
    }),
  );
  beads.frustumCulled = false;
  scene.add(beads);
  return (s, m) => {
    const count = m.frame.done;
    const first = Math.max(0, count - 196);
    points.setDrawRange(first, count - first);
    u.time.value = m.progress;
    beads.visible = s.view !== 4;
  };
}
export function landscape(ctx, timeline) {
  const { scene, settings } = ctx;
  Object.assign(settings, { bloom: 0.46, threshold: 0.68, grain: 0.41, ao: 0, vignette: 0.64 });
  sceneQuad(scene, floor);
  const updateSurface = terrain(ctx, timeline.frames),
    updateTape = tape(ctx, timeline.trades),
    ladder = bars(scene);
  const labels = mount(scene);
  for (const side of [1, -1]) {
    const color = side > 0 ? '#74ffdb' : '#ff858e';
    sign(
      labels,
      side > 0 ? 'B I D    +' : '−    A S K',
      1.75,
      0.29,
      [side * 4.6, 0.03, 6.93],
      0,
      color,
      -Math.PI * 0.5,
      true,
    );
    for (let k = 3; k < levels; k += 4)
      sign(
        labels,
        String(k + 1).padStart(2, '0'),
        0.23,
        0.145,
        [side * (0.75 + (9.65 * k) / 23), 0.01, 6.52],
        0,
        color,
        -Math.PI * 0.5,
        true,
      );
  }
  return {
    camera(s) {
      return [
        pose([5, 14.1, 24.8], [0, 1.9, -0.36], 43),
        pose([0, 32.5, -2.9], [0, 0, -3], 47),
        pose([0.14, 2.9, 11.1], [0, 1.45, -6], 62),
        pose([-0.5, 5.6, 25.8], [0, 1.6, 5.15], 46),
        pose([-3, 9, 15], [0, 1.49, 0], 44),
      ][s.view];
    },
    limits: () => [0.064, 1.568],
    fit(s, m, a) {
      return s.compact ? clamp(1.24 / a, 1, 1.86) : s.immersive ? 0.86 : Math.max(1, 1.61 / a);
    },
    dissolve: (from, to) => from === 4 || to === 4,
    frame(s, m) {
      labels.visible = s.view !== 4;
      updateSurface(s, m);
      ladder.update(s, m);
      updateTape(s, m);
    },
    pick: (ray) => ladder.pick(ray),
  };
}

import * as T from 'three';
import { BAY_WIDTH, GATES, GATE_PIVOT_Y, GATE_PIVOT_Z, GATE_RADIUS } from './site.js';
import { gateLoad, impactLoad, impactSection, loadColors, loadScale } from './loads.js';

const colors = loadColors.map((hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (
    'vec3(' + [16, 8, 0].map((shift) => (((n >> shift) & 255) / 255).toFixed(5)).join(',') + ')'
  );
});
const paint = `
vec3 pressureColor(float p,float limit){
  float v=clamp(p/limit,0.,1.)*5.;
  vec3 c=${colors[0]};
  ${colors
    .slice(1)
    .map((c, i) => `c=mix(c,${c},clamp(v-${i}.,0.,1.));`)
    .join('\n')}
  float band=p/(limit/10.);
  float line=abs(fract(band+.5)-.5)/max(fwidth(band),.0001);
  return mix(c,vec3(.87,.94,.94),(1.-smoothstep(.0,1.10,line))*.39*smoothstep(.08,.4,band));
}
float probeMark(vec2 d){
  float s=length(d);
  float aa=max(.01,fwidth(s));
  return 1.-smoothstep(.04,.04+aa,abs(s-.37));
}
`;
const vertexShader = `
varying vec3 point;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 point=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`;

// The survey is a horizontal section through the impact level. On the gates the
// same colour scale is applied directly to the rotating steel skin.
export function createLoadMap(scene, gates) {
  const group = new T.Group();
  const materials = [],
    panels = [],
    skins = gates.map((g) => g.getObjectByName('Radial gate skin'));
  const originals = skins.map((m) => m.material);
  const gateMaterials = [];
  const depth = impactSection[1] - impactSection[0];
  const geo = new T.PlaneGeometry(BAY_WIDTH, depth);
  geo.rotateX(-Math.PI / 2);
  for (const [i, x] of GATES.entries()) {
    const uniforms = {
      station: { value: new T.Vector4(x, 60, 6, 4) },
      peak: { value: 0 },
      level: { value: 0 },
      probePoint: { value: new T.Vector2() },
      selected: { value: 0 },
      centre: { value: x },
    };
    const basin = new T.ShaderMaterial({
      name: 'Jet impact pressure section',
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: `
      varying vec3 point;uniform vec4 station;uniform vec2 probePoint;uniform float peak,selected,centre;
      ${paint}
      void main(){
        vec2 d=abs((point.xz-station.xy)/station.zw);
        vec2 w=cos(min(d,vec2(1.))*1.5707963);
        float p=peak*w.x*w.x*w.y*w.y;
        vec3 c=pressureColor(p,${loadScale.impact}.);
        vec2 pos=point.xz-vec2(centre,${impactSection[0]}.);
        vec2 tile=abs(fract(pos/2.+.5)-.5)/max(fwidth(pos/2.),vec2(.001));
        c=mix(c,vec3(.67,.80,.82),.12*(1.-smoothstep(.0,1.,min(tile.x,tile.y))));
        float hair=(1.-smoothstep(.025,.025+fwidth(pos.x),abs(point.x-probePoint.x)))*step(.44,fract(pos.y*.55));
        float rim=1.-smoothstep(.055,.055+fwidth(pos.x),${BAY_WIDTH / 2}-abs(pos.x));
        c=mix(c,vec3(.95,.98,.95),selected*max(.34*hair,max(.80*rim,probeMark(point.xz-probePoint))));
        vec2 edge=vec2(${BAY_WIDTH / 2}-abs(pos.x),min(pos.y,${depth}.-pos.y));
        float mask=smoothstep(-.01,1.25,min(edge.x,edge.y));
        float opacity=.19+.73*smoothstep(.0,.12,p/${loadScale.impact}.);
        gl_FragColor=vec4(c,max(mask*opacity,selected*.9*probeMark(point.xz-probePoint)));
      }`,
    });
    const panel = new T.Mesh(geo, basin);
    panel.position.set(x, 0, (impactSection[0] + impactSection[1]) / 2);
    panel.renderOrder = 2;
    group.add(panel);
    panels.push(panel);
    const face = new T.ShaderMaterial({
      name: 'Radial gate hydrostatic pressure',
      uniforms,
      vertexShader,
      side: T.DoubleSide,
      fragmentShader: `
      varying vec3 point;uniform vec2 probePoint;uniform float centre,level,selected;
      ${paint}
      void main(){
        float p=9.81*max(0.,level-point.y);
        vec3 c=pressureColor(p,${loadScale.pressure}.);
        if(point.y>level)c=vec3(.26,.34,.37)+.025*step(.77,fract((point.x+point.y)*1.45));
        float wl=1.-smoothstep(.025,.025+fwidth(point.y),abs(point.y-level));
        float rim=1.-smoothstep(.065,.065+fwidth(point.x),${BAY_WIDTH / 2}-.015-abs(point.x-centre));
        float hair=(1.-smoothstep(.022,.022+fwidth(point.x),abs(point.x-probePoint.x)))*step(.43,fract(point.y*1.35));
        c=mix(c,vec3(.94,.98,.96),max(wl*.82,selected*max(.36*hair,max(.85*rim,probeMark(point.xy-probePoint)))));
        gl_FragColor=vec4(c,1.);
      }`,
    });
    gateMaterials.push(face);
    materials.push(uniforms);
  }
  // Place the force vectors at their lines of action. The shafts use scene metres
  // proportional to MN, independent of the camera zoom.
  const vectors = new T.Group();
  const arrows = GATES.map(() => {
    const arrow = new T.ArrowHelper(new T.Vector3(0, -1, 0), new T.Vector3(), 1, 0xffdfa2);
    vectors.add(arrow);
    return arrow;
  });
  const vectorDir = new T.Vector3();
  vectors.visible = false;
  scene.add(vectors);
  group.visible = false;
  scene.add(group);
  let mode = null,
    selected = 0,
    fraction = null,
    offset = 0,
    rows = [];
  function setMode(next) {
    if (next === mode) return;
    mode = next;
    setDisplayed(true);
    rows = [];
  }
  function setDisplayed(enabled) {
    group.visible = enabled && mode === 'impact';
    vectors.visible = enabled && Boolean(mode);
    skins.forEach((skin, i) => {
      skin.material = enabled && mode === 'pressure' ? gateMaterials[i] : originals[i];
    });
  }
  function update(impacts, openings, level, tail) {
    if (!mode) return;
    group.position.y = tail + 0.06;
    rows = mode === 'impact' ? impacts.map(impactLoad) : openings.map((v) => gateLoad(v, level));
    rows.forEach((r, i) => {
      const u = materials[i];
      u.selected.value = Number(i === selected);
      const arrow = arrows[i],
        length = (r.force / 1000) * 2;
      arrow.visible = length > 0.015;
      const tip = Math.min(0.8, length * 0.3);
      arrow.setLength(Math.max(0.015, length), tip, tip * 0.52);
      arrow.setColor(i === selected ? 0xffdaa0 : 0xc7dfdb);
      if (mode === 'impact') {
        arrow.setDirection(vectorDir.set(0, -1, 0));
        arrow.position.set(r.x, group.position.y + length + 0.08, r.z);
        u.station.value.set(r.x, r.z, r.a, r.b);
        u.peak.value = r.peak;
        u.probePoint.value.set(
          r.x + offset,
          fraction === null ? r.z : impactSection[0] + fraction * depth,
        );
      } else {
        const z =
          GATE_PIVOT_Z - Math.sqrt(GATE_RADIUS ** 2 - (r.pressureHeight - GATE_PIVOT_Y) ** 2);
        arrow.setDirection(vectorDir.set(0, 0, 1));
        arrow.position.set(GATES[i], r.pressureHeight, z - length - 0.08);
        u.level.value = level;
        u.probePoint.value.set(GATES[i] + offset, r.bottom + (r.top - r.bottom) * (fraction ?? 0));
      }
    });
  }
  return {
    setMode,
    setDisplayed,
    update,
    get rows() {
      return rows;
    },
    pick(ray, obstacles) {
      if (!mode || !rows.length) return;
      const surfaces = mode === 'impact' ? panels : skins;
      const hit = ray.intersectObjects(
        [...obstacles.filter((m) => m.visible), ...surfaces],
        true,
      )[0];
      if (!hit) return;
      const i = surfaces.indexOf(hit.object);
      if (i < 0) return;
      const { x, y, z } = hit.point,
        row = rows[i];
      const t =
        mode === 'impact'
          ? (z - impactSection[0]) / depth
          : (y - row.bottom) / (row.top - row.bottom);
      return [i, T.MathUtils.clamp(t, 0, 1), x - GATES[i]];
    },
    select(bay, t, xOffset = 0) {
      offset = xOffset;
      selected = bay;
      fraction = t;
    },
    dispose() {
      setMode(null);
      scene.remove(group, vectors);
      // ArrowHelper shares its internal geometries between instances.
      const parts = new Set(arrows.flatMap((a) => [a.line.geometry, a.cone.geometry]));
      parts.forEach((g) => g.dispose());
      arrows.forEach((a) => {
        a.line.material.dispose();
        a.cone.material.dispose();
      });
      geo.dispose();
      panels.forEach((p) => p.material.dispose());
      gateMaterials.forEach((m) => m.dispose());
    },
  };
}

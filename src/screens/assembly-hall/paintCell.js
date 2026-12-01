import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PAINT_LINE_Z = 8.8;
const BODY_LEVEL = 0.82,
  RUN = 2.67,
  STANDOFF = 0.38;
const passes = [
  [1.3, 5.74],
  [6.16, 10.75],
  [11.19, 16.24],
];
const smooth = (lo, hi, x) => THREE.MathUtils.smoothstep(x, lo, hi);
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const up = v(0, 1, 0),
  forward = v(0, 0, 1),
  unitX = v(1, 0, 0);

function stroke(time, start, stop) {
  const t = clamp((time - start) / (stop - start), 0, 1),
    accel = 0.12;
  if (t < accel) return (t * t) / (2 * accel * (1 - accel));
  if (t > 1 - accel) return 1 - (1 - t) ** 2 / (2 * accel * (1 - accel));
  return (t - accel * 0.5) / (1 - accel);
}

function program(time, state) {
  for (let i = 0; i < 3; i++) state.progress.setComponent(i, stroke(time, ...passes[i]));
  const i = time < passes[1][0] ? 0 : time < passes[2][0] ? 1 : 2;
  state.x = lerp(-RUN, RUN, i === 1 ? 1 - state.progress.y : state.progress.getComponent(i));
  state.pass = smooth(5.74, 6.16, time) + smooth(10.75, 11.19, time);
  state.flow = 0;
  for (const [start, stop] of passes)
    state.flow += smooth(start, start + 0.12, time) * (1 - smooth(stop - 0.12, stop, time));
  state.retract = 1 - smooth(0.28, 1.3, time) + smooth(16.24, 17.25, time);
  if (time > 17.25) {
    const reset = smooth(18.05, 23.3, time);
    state.x = lerp(RUN, -RUN, reset);
    state.pass = 2 * (1 - reset);
  }
  return state;
}

function isExterior(material) {
  return (
    !!material &&
    (material.userData.vehiclePaint === true || /^(?:Bodycoat|Ceramic silver)/i.test(material.name))
  );
}

// Resolve a body-space guide directly from the formed panels. The lower fan follows
// wheel arch cut-outs and the upper fan follows the varying bonnet/roof height.
function surfaceGuide(body) {
  const count = 100,
    range = 2.55,
    points = [...Array(count)].map(() => []);
  const contours = Array.from({ length: count }, () => []);
  const bins = 160;
  const area = [new Float64Array(bins), new Float64Array(bins), new Float64Array(bins)];
  let totalArea = 0;
  const local = new THREE.Matrix4(),
    worldToBody = new THREE.Matrix4(),
    point = new THREE.Vector3();
  const p0 = new THREE.Vector3(),
    p1 = new THREE.Vector3(),
    p2 = new THREE.Vector3(),
    centroid = new THREE.Vector3();
  body.updateWorldMatrix(true, true);
  worldToBody.copy(body.matrixWorld).invert();
  body.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (!mats.some(isExterior)) return;
    local.multiplyMatrices(worldToBody, mesh.matrixWorld);
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i).applyMatrix4(local);
      const index = clamp(Math.floor(((point.x + range) / (2 * range)) * count), 0, count - 1);
      points[index].push([point.y, Math.abs(point.z)]);
    }
    // Integrate panel area into longitudinal bands once. Weighting by physical
    // triangle area prevents densely tessellated fillets from biasing the readout.
    const indexArray = mesh.geometry.index,
      groupList = Array.isArray(mesh.material)
        ? mesh.geometry.groups
        : [{ start: 0, count: indexArray?.count ?? pos.count, materialIndex: 0 }];
    for (const group of groupList) {
      if (!isExterior(mats[group.materialIndex])) continue;
      const end = Math.min(group.start + group.count, indexArray?.count ?? pos.count);
      for (let j = group.start; j + 2 < end; j += 3) {
        p0.fromBufferAttribute(pos, indexArray ? indexArray.getX(j) : j).applyMatrix4(local);
        p1.fromBufferAttribute(pos, indexArray ? indexArray.getX(j + 1) : j + 1).applyMatrix4(
          local,
        );
        p2.fromBufferAttribute(pos, indexArray ? indexArray.getX(j + 2) : j + 2).applyMatrix4(
          local,
        );
        centroid
          .copy(p0)
          .add(p1)
          .add(p2)
          .multiplyScalar(1 / 3);
        const first = clamp(
          Math.ceil(((Math.min(p0.x, p1.x, p2.x) + range) * count) / (2 * range) - 0.5),
          0,
          count,
        );
        const last = clamp(
          Math.floor(((Math.max(p0.x, p1.x, p2.x) + range) * count) / (2 * range) - 0.5),
          -1,
          count - 1,
        );
        // Intersect each triangle with the sampled transverse planes. This avoids
        // steering a bell into a window aperture just because a roof rail is tall.
        for (let k = first; k <= last; k++) {
          const x = ((k + 0.5) * 2 * range) / count - range,
            edge = [];
          for (let e = 0; e < 3; e++) {
            const a = e === 0 ? p0 : e === 1 ? p1 : p2,
              b = e === 0 ? p1 : e === 1 ? p2 : p0;
            if (a.x <= x === b.x <= x) continue;
            const t = (x - a.x) / (b.x - a.x);
            edge.push(lerp(a.y, b.y, t), Math.abs(lerp(a.z, b.z, t)));
          }
          if (edge.length === 4) contours[k].push(...edge);
        }
        const weight = p1.sub(p0).cross(p2.sub(p0)).length() / 2;
        const u = clamp(Math.floor(((centroid.x + RUN) / (2 * RUN)) * bins), 0, bins - 1);
        const arc = Math.abs(centroid.z) + 0.54 * (1.11 - centroid.y);
        const top = 1 - smooth(0.77, 1.05, arc),
          low = smooth(1.08, 1.28, arc);
        area[0][u] += weight * top;
        area[1][u] += weight * (1 - top - low);
        area[2][u] += weight * low;
        totalArea += weight;
      }
    }
  });
  const stations = points.map((_, index) => {
    const faces = points.slice(Math.max(0, index - 2), index + 3).flat();
    if (!faces.length) return null;
    let high = -Infinity,
      wide = 0,
      low = Infinity;
    for (const [y, z] of faces) {
      high = Math.max(y, high);
      wide = Math.max(wide, z);
    }
    for (const [y, z] of faces) if (z >= wide * 0.85) low = Math.min(y, low);
    if (!Number.isFinite(low)) low = 0.26;
    const targets = [
      [high - 0.029, wide * 0.53],
      [Math.min(high - 0.075, Math.max(low + 0.15, 0.795)), wide * 0.974],
      [Math.min(high - 0.067, low + 0.095), wide * 0.985],
    ];
    const profile = [];
    const segments = contours[index];
    for (const [y, z] of targets) {
      let bestY = y,
        bestZ = z,
        distance = Infinity;
      for (let j = 0; j < segments.length; j += 4) {
        const ay = segments[j],
          az = segments[j + 1],
          dy = segments[j + 2] - ay,
          dz = segments[j + 3] - az;
        const t = clamp(((y - ay) * dy + (z - az) * dz) / (dy * dy + dz * dz + 1e-12), 0, 1);
        const sy = ay + t * dy,
          sz = az + t * dz,
          d = (sy - y) ** 2 + (sz - z) ** 2;
        if (d < distance) {
          distance = d;
          bestY = sy;
          bestZ = sz;
        }
      }
      profile.push(bestY, bestZ);
    }
    return profile;
  });
  for (let i = 0; i < count; i++)
    if (!stations[i]) {
      let dist = 1;
      while (dist < count && !(stations[i - dist] || stations[i + dist])) dist++;
      stations[i] = stations[i - dist] || stations[i + dist] || [1, 0.5, 0.79, 0.91, 0.36, 0.92];
    }
  const sample = (x, out) => {
    const u = clamp(((x + range) / (2 * range)) * count - 0.5, 0, count - 1),
      a = Math.floor(u);
    const b = Math.min(count - 1, a + 1);
    for (let i = 0; i < 6; i++) out[i] = lerp(stations[a][i], stations[b][i], u - a);
  };
  const curves = area.map((hist, band) => {
    const values = new Float32Array(129);
    for (let i = 0; i < values.length; i++) {
      const edge = lerp(-RUN, RUN, i / (values.length - 1));
      for (let j = 0; j < bins; j++) {
        const x = lerp(-RUN, RUN, (j + 0.5) / bins);
        values[i] +=
          (hist[j] * (1 - smooth(-0.19, 0.19, (band === 1 ? -x : x) - edge))) /
          Math.max(totalArea, 1e-8);
      }
    }
    return values;
  });
  function deposited(progress) {
    let fraction = 0;
    for (let i = 0; i < 3; i++) {
      const t = 128 * clamp(progress.getComponent(i), 0, 1),
        j = Math.floor(t);
      fraction += lerp(curves[i][j], curves[i][Math.min(128, j + 1)], t - j);
    }
    if (progress.x === 0 && progress.y === 0 && progress.z === 0) return 0;
    if (progress.x === 1 && progress.y === 1 && progress.z === 1) return 1;
    return clamp(fraction, 0, 1);
  }
  return { sample, deposited };
}

function processMaterial(original, coating, id) {
  const material = new THREE.MeshPhysicalMaterial({
    name: 'Bodycoat process ' + id,
    color: 0xa6afb2,
    roughness: 0.36,
    metalness: 0.72,
    clearcoat: 1,
    clearcoatRoughness: 0.105,
    ior: 1.49,
    side: original.side,
    envMap: original.envMap,
    envMapIntensity: original.envMapIntensity ?? 1,
  });
  material.userData.paintLayer = true;
  material.userData.paintColor = coating.finish.value.getHexString();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.coatOrigin = coating.origin;
    shader.uniforms.coatPass = coating.passes;
    shader.uniforms.coatFinish = coating.finish;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 coatOrigin; varying vec3 coatPosition;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\ncoatPosition=(modelMatrix*vec4(transformed,1.)).xyz-coatOrigin;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      uniform vec3 coatPass;uniform vec3 coatFinish;varying vec3 coatPosition;
      float coatingCoverage(){
        // Both facing atomizers run the upper, waist and sill courses in alternating directions.
        float arc=abs(coatPosition.z)+.54*(1.11-coatPosition.y);
        float top=1.-smoothstep(.77,1.05,arc);
        float sill=smoothstep(1.08,1.28,arc);
        vec3 endX=mix(vec3(-2.67),vec3(2.67),coatPass);
        vec3 dx=vec3(coatPosition.x,-coatPosition.x,coatPosition.x)-endX;
        vec3 deposited=(1.-smoothstep(vec3(-.19),vec3(.19),dx))*step(vec3(.00001),coatPass);
        deposited=max(deposited,step(vec3(.99999),coatPass));
        return dot(vec3(top,1.-top-sill,sill),deposited);
      }`,
      )
      .replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float wetCoat=coatingCoverage();
        diffuseColor.rgb=mix(diffuseColor.rgb,coatFinish,wetCoat);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.225,wetCoat);',
      )
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nmaterial.clearcoat*=mix(.045,.94,wetCoat);',
      );
  };
  material.customProgramCacheKey = () => 'coating-swath-physical-v1';
  return material;
}

export function fitCoating(body, id) {
  const { sample: guide, deposited } = surfaceGuide(body);
  const color = body.userData.paintColor || '#176a70';
  const datum = new THREE.Group();
  datum.name = 'Paint datum ' + id;
  datum.position.y = BODY_LEVEL;
  datum.userData.paintColor = color;
  const animation = new THREE.Object3D();
  animation.name = 'Paint passes ' + id;
  datum.add(body, animation);
  const coating = {
    origin: { value: v(0, BODY_LEVEL, PAINT_LINE_Z) },
    passes: { value: animation.position },
    finish: { value: new THREE.Color(color) },
  };
  const materialBySource = new Map();
  function apply(material) {
    if (!isExterior(material)) return material;
    if (!materialBySource.has(material))
      materialBySource.set(material, processMaterial(material, coating, id));
    return materialBySource.get(material);
  }
  body.traverseVisible((mesh) => {
    if (mesh.isMesh)
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(apply)
        : apply(mesh.material);
  });
  return {
    datum,
    body,
    guide,
    color,
    deposited,
    progress: animation.position,
    origin: coating.origin.value,
  };
}

function finish(name, color, roughness, metalness) {
  return new THREE.MeshStandardMaterial({ name, color, roughness, metalness });
}
function solid(parent, geometry, material, at, orientation) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  if (orientation) mesh.rotation.set(...orientation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function rounded(parent, mat, at, size, r = 0.035) {
  return solid(
    parent,
    new RoundedBoxGeometry(...size, 2, Math.min(r, ...size.map((x) => x * 0.46))),
    mat,
    at,
  );
}
function disk(parent, mat, at, radius, thickness, axis = 'y', r2 = radius) {
  return solid(
    parent,
    new THREE.CylinderGeometry(radius, r2, thickness, 24),
    mat,
    at,
    axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : null,
  );
}
function fixed(parent) {
  const groups = new Map();
  for (const child of [...parent.children]) {
    if (!child.isMesh) continue;
    child.updateMatrix();
    if (!groups.has(child.material)) groups.set(child.material, []);
    const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    groups.get(child.material).push(geometry.applyMatrix4(child.matrix));
    parent.remove(child);
    child.geometry.dispose();
  }
  for (const [material, geometries] of groups) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.name = material.name;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
}

function plume() {
  const quads = new THREE.InstancedBufferGeometry(),
    count = 440;
  quads.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3),
  );
  quads.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  quads.setIndex([0, 1, 2, 0, 2, 3]);
  const seed = new Float32Array(count * 3);
  let sequence = 35119;
  function random() {
    sequence = (sequence * 1664525 + 1013904223) >>> 0;
    return sequence / 4294967296;
  }
  for (let i = 0; i < count; i++) seed.set([random(), random(), random()], 3 * i);
  quads.setAttribute('distribution', new THREE.InstancedBufferAttribute(seed, 3));
  quads.instanceCount = count;
  const uniforms = { uTime: { value: 0 }, uFlow: { value: 0 }, uLength: { value: STANDOFF } };
  const mat = new THREE.ShaderMaterial({
    name: 'Electrostatic atomization plume',
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec3 distribution;uniform float uTime,uFlow,uLength;
      varying vec2 st;varying float alpha;
      void main(){
        float t=fract(distribution.x+uTime*(2.73+distribution.y*.63));
        float a=6.28318*(distribution.y+.10*t);
        vec2 ellipse=vec2(.127,.201)*sqrt(distribution.z);
        vec3 p=vec3(t*(.88+.12*t)*ellipse*vec2(cos(a),sin(a)),t*uLength);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float radius=mix(.019,.103,t)*(.80+.35*distribution.x);
        mv.xy+=position.xy*radius;
        gl_Position=projectionMatrix*mv;st=uv*2.-1.;
        alpha=uFlow*(.072+.073*t)*smoothstep(.0,.08,t)*(1.-smoothstep(.73,1.,t));
      }`,
    fragmentShader: `varying vec2 st;varying float alpha;
      void main(){float d=dot(st,st);if(d>=1.)discard;
      gl_FragColor=vec4(.36,.64,.66,alpha*(1.-d)*(1.-d));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const object = new THREE.Mesh(quads, mat);
  object.name = 'Atomized coating mist';
  object.frustumCulled = false;
  object.renderOrder = 3;
  return { object, uniforms };
}

function buildArm(scene, side, m) {
  const suffix = side > 0 ? 'L' : 'R';
  const root = new THREE.Group();
  root.name = 'P01 rotary track arm ' + suffix;
  root.position.z = PAINT_LINE_Z;
  scene.add(root);
  const sled = new THREE.Group();
  sled.name = 'Coating servo slide ' + suffix;
  root.add(sled);
  const anchor = v(0, 3.08, side * 1.84);
  rounded(sled, m.white, [0, 3.18, side * 1.84], [0.65, 0.22, 0.39]);
  rounded(sled, m.dark, [0, 3.065, side * 1.84], [0.36, 0.095, 0.31]);
  disk(sled, m.white, [0, 3.005, side * 1.84], 0.148, 0.15);
  disk(sled, m.gold, [0, 2.948, side * 1.84], 0.139, 0.025);
  rounded(sled, m.teal, [0.17, 3.12, side * 2.035], [0.116, 0.06, 0.012], 0.004);
  fixed(sled);
  const l1 = 1.14,
    l2 = 1.03;
  const link = (length, fore) => {
    const g = new THREE.Group();
    g.name = (fore ? 'Paint forearm ' : 'Paint upper arm ') + suffix;
    sled.add(g);
    const radius = fore ? 0.094 : 0.12;
    disk(g, m.white, [0, length * 0.5, 0], radius * 0.78, length * 0.84, 'y', radius * 1.06);
    for (const [pos, r, w] of [
      [0.085, radius * 1.15, 0.13],
      [0.905, radius * 0.91, 0.105],
    ]) {
      disk(g, m.white, [0, length * pos, 0], r, w);
      disk(g, m.dark, [0, length * (pos - 0.041), 0], r * 0.985, 0.023);
    }
    rounded(g, m.white, [0, length * 0.49, 0.059], [radius * 1.37, length * 0.6, 0.129], 0.046);
    rounded(g, m.teal, [0, length * 0.53, 0.124], [0.037, length * 0.33, 0.018], 0.008);
    disk(g, m.silver, [0, 0, 0], radius * 1.22, 0.205, 'x');
    disk(g, m.white, [-0.105, 0, 0], radius * 1.17, 0.032, 'x');
    disk(g, m.white, [0.105, 0, 0], radius * 1.17, 0.032, 'x');
    fixed(g);
    return g;
  };
  const upper = link(l1, false),
    fore = link(l2, true);
  const bell = new THREE.Group();
  bell.name = 'Paint bell ' + suffix;
  bell.userData.paintJetAxis = '+Z';
  sled.add(bell);
  disk(bell, m.white, [0, 0, -0.252], 0.091, 0.257, 'z', 0.112);
  disk(bell, m.teal, [0, 0, -0.177], 0.096, 0.032, 'z');
  disk(bell, m.dark, [0, 0, -0.1], 0.076, 0.097, 'z', 0.091);
  disk(bell, m.silver, [0, 0, -0.048], 0.049, 0.065, 'z', 0.067);
  disk(bell, m.silver, [0, 0, -0.014], 0.061, 0.027, 'z', 0.036);
  disk(bell, m.graphite, [0, 0, 0.001], 0.044, 0.005, 'z');
  fixed(bell);
  const jet = plume();
  bell.add(jet.object);
  const flow = new THREE.Object3D();
  flow.name = 'Paint flow ' + suffix;
  bell.add(flow);
  return {
    side,
    root,
    sled,
    upper,
    fore,
    bell,
    flow,
    jet,
    anchor,
    l1,
    l2,
    aim: v(0, 0, 0),
    tip: v(0, 0, 0),
  };
}

const surface = new Float32Array(6),
  target = new THREE.Vector3(),
  normal = new THREE.Vector3(),
  tip = new THREE.Vector3();
const wrist = new THREE.Vector3(),
  back = new THREE.Vector3(),
  axis = new THREE.Vector3(),
  bend = new THREE.Vector3(),
  elbow = new THREE.Vector3();
const direction = new THREE.Vector3(),
  spanVector = new THREE.Vector3();
function moveArm(arm, guide, state, time) {
  const { side, sled, anchor, l1, l2 } = arm;
  guide(state.x, surface);
  const [yTop, zTop, yMid, zMid, yLow, zLow] = surface;
  const mid = clamp(state.pass, 0, 1),
    low = clamp(state.pass - 1, 0, 1);
  const rz = lerp(lerp(zTop, zMid, mid), zLow, low);
  target.set(state.x, BODY_LEVEL + lerp(lerp(yTop, yMid, mid), yLow, low), side * rz);
  normal
    .set(
      Math.sign(state.x) * smooth(1.89, 2.56, Math.abs(state.x)) * 0.75,
      lerp(lerp(0.9, 0.28, mid), 0.045, low),
      side * lerp(0.44, 1, mid),
    )
    .normalize();
  // Retract above and outside the next body's envelope before the conveyor indexes.
  tip.copy(target).addScaledVector(normal, STANDOFF + 0.17 * state.retract);
  tip.z += side * 0.24 * state.retract;
  tip.y += 0.34 * state.retract;
  const slideX = state.x + side * 0.095;
  sled.position.x = slideX;
  tip.x -= slideX;
  target.x -= slideX;
  direction.copy(target).sub(tip).normalize();
  wrist.copy(tip).addScaledVector(direction, -0.382);
  axis.copy(wrist).sub(anchor);
  const dist = axis.length();
  axis.multiplyScalar(1 / dist);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  bend.copy(unitX).addScaledVector(axis, -axis.x).normalize().multiplyScalar(side);
  elbow
    .copy(anchor)
    .addScaledVector(axis, a)
    .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
  function poseLink(link, start, end) {
    link.position.copy(start);
    spanVector.copy(end).sub(start).normalize();
    link.quaternion.setFromUnitVectors(up, spanVector);
  }
  poseLink(arm.upper, anchor, elbow);
  poseLink(arm.fore, elbow, wrist);
  arm.bell.position.copy(tip);
  arm.bell.quaternion.setFromUnitVectors(forward, direction);
  arm.flow.scale.x = state.flow;
  arm.jet.object.visible = state.flow > 0.002;
  arm.jet.uniforms.uTime.value = time;
  arm.jet.uniforms.uFlow.value = state.flow;
  arm.jet.uniforms.uLength.value = tip.distanceTo(target);
  arm.aim.copy(target);
  arm.aim.x += slideX;
  arm.aim.z += PAINT_LINE_Z;
  arm.tip.copy(tip);
  arm.tip.x += slideX;
  arm.tip.z += PAINT_LINE_Z;
}

export function buildPaintCell(scene) {
  const materials = {
    white: finish('Sealed pearl robot enamel', 0xe2e6dc, 0.34, 0.26),
    dark: finish('Servo bellows', 0x28343b, 0.57, 0.16),
    teal: finish('Paint circulation fittings', 0x1c656a, 0.4, 0.56),
    gold: finish('Brass manifold collar', 0x947647, 0.36, 0.69),
    silver: finish('Machined atomizer bell', 0xc1c9ca, 0.22, 0.87),
    graphite: finish('Atomizing air annulus', 0x29383e, 0.35, 0.68),
  };
  const sprayers = [buildArm(scene, -1, materials), buildArm(scene, +1, materials)];
  const state = {
    progress: new THREE.Vector3(),
    pass: 0,
    flow: 0,
    x: -RUN,
    retract: 1,
    coverage: 0,
  };
  function update(t, coating) {
    const time = THREE.MathUtils.euclideanModulo(t, 24);
    program(time, state);
    state.coverage = coating.deposited(state.progress);
    for (const spray of sprayers) moveArm(spray, coating.guide, state, time);
  }
  return {
    sprayers,
    state,
    update,
    period: 24,
    passes,
    get coverage() {
      return state.coverage;
    },
  };
}

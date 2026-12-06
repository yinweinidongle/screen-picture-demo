import * as T from 'three';

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const mix = T.MathUtils.lerp;
function noise(x, z) {
  const hash = (i, j) => {
    let n = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const i = Math.floor(x),
    j = Math.floor(z);
  const u = smooth(0, 1, x - i),
    v = smooth(0, 1, z - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x, z) =>
  noise(x, z) * 0.56 +
  noise(x * 2.03 + 17, z * 2.03 - 13) * 0.27 +
  noise(x * 4.13 - 23, z * 4.13) * 0.12 +
  noise(x * 8.4, z * 8.4 + 9) * 0.05;
function center(z) {
  return (
    88 * Math.sin(z * 0.005) * smooth(42, 420, Math.abs(z)) +
    42 * Math.sin(z * 0.014) * smooth(60, 490, Math.abs(z))
  );
}
export function elevation(x, z) {
  const upstream = smooth(0, 255, -z),
    downstream = smooth(60, 400, z);
  const width = 39 + upstream * (75 + 45 * Math.sin(z * 0.011)) + downstream * 57;
  const bankDistance = Math.abs(x - center(z)) - width;
  const mound = fbm(x * 0.007, z * 0.007);
  const terraces = smooth(-12, 74, bankDistance);
  const steep = 0.98 + 0.5 * (noise(x * 0.007 + 7, z * 0.007) - 0.35);
  const relief = terraces * (44 * (mound - 0.45) + 10 * (fbm(x * 0.033 + 5, z * 0.033) - 0.5));
  const ridge = Math.max(0, bankDistance) * steep;
  // An interlocking pair of rock headlands folds the reservoir into the valley.
  const spur = (cx, cz, wx, wz, tilt) =>
    Math.exp(-(((x - cx) / wx) ** 2) - ((z - cz + x * tilt) / wz) ** 2);
  const headlands =
    (113 + 41 * mound) * spur(61, -412, 137, 97, 0.4) +
    (99 + 38 * mound) * spur(-75, -606, 165, 117, -0.36);
  const natural =
    -10 +
    headlands +
    215 * (1 - Math.exp(-ridge / 190)) +
    relief +
    smooth(100, 410, bankDistance) * (mound * 105 + 52 * Math.cos(z * 0.011 + Math.sin(x * 0.012)));
  const crest = -8 + 0.00122 * x * x;
  const tailrace =
    smooth(13, 24, x) *
    (1 - smooth(97, 120, x)) *
    smooth(crest + 0.5, crest + 11, z) *
    (1 - smooth(76, 146, z));
  return mix(natural, Math.min(natural, -3.7), tailrace);
}
function treeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d'),
    rng = random(4935);
  g.fillStyle = '#50493a';
  g.fillRect(126, 34, 4, 278);
  for (let layer = 0; layer < 48; layer++) {
    const t = (layer + 1) / 49,
      baseY = 15 + t * 275;
    const width = t ** 0.8 * 98 * (0.86 + 0.14 * Math.sin(layer * 0.98));
    for (const side of [-1, 1]) {
      const extent = width * (0.74 + 0.26 * rng()),
        bend = 9 + 21 * t;
      const shade = 60 + Math.round(52 * rng());
      g.strokeStyle =
        'rgb(' + Math.round(shade * 0.75) + ',' + shade + ',' + Math.round(shade * 0.66) + ')';
      g.lineWidth = 1.5 + 2 * t;
      g.beginPath();
      g.moveTo(128, baseY - 4);
      g.quadraticCurveTo(
        128 + side * extent * 0.62,
        baseY + bend,
        128 + side * extent,
        baseY + bend * 0.63,
      );
      g.stroke();
      for (let k = 0; k < 31; k++) {
        const f = rng(),
          x = 128 + side * extent * f,
          y = baseY + bend * Math.sin(f * 2);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + side * (3 + 10 * rng()), y + (5 + 14 * rng()) * (1.4 - f));
        g.stroke();
      }
    }
  }
  const atlas = document.createElement('canvas');
  atlas.width = c.width * 3;
  atlas.height = c.height;
  const ag = atlas.getContext('2d');
  for (let i = 0; i < 3; i++) ag.drawImage(c, i * c.width, 0);
  const tex = new T.CanvasTexture(atlas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function makeLandscape(scene, rock, treesUrl, waterline) {
  const land = new T.PlaneGeometry(1200, 1750, 190, 234);
  land.rotateX(-Math.PI / 2);
  land.translate(0, 0, -345);
  const pos = land.attributes.position,
    col = [],
    uv = land.attributes.uv;
  const stone = new T.Color('#8f9387'),
    green = new T.Color('#4c634b'),
    scree = new T.Color('#b9b8a6'),
    c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = elevation(x, z),
      dx = (elevation(x + 2, z) - h) / 2,
      dz = (elevation(x, z + 2) - h) / 2;
    const exposure = Math.hypot(dx, dz) * 0.68 + 0.69 * fbm(x * 0.022, z * 0.022) - 0.28;
    const lakeEdge = z < -4 ? 56.5 : 1.5;
    const soil = smooth(0.54, 1.13, exposure);
    c.copy(green)
      .lerp(stone, soil)
      .lerp(scree, 0.4 * (1 - smooth(0, 6, Math.abs(h - lakeEdge + 1))))
      .multiplyScalar(0.8 + 0.35 * fbm(x * 0.041, z * 0.041));
    pos.setY(i, h);
    uv.setXY(i, (x * 0.8 + h * 0.72) / 23, (z * 0.74 + h * 0.44) / 23);
    col.push(c.r, c.g, c.b);
  }
  land.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  land.computeVertexNormals();
  // Place roots on the drawn triangles, including the excavated tailrace banks.
  function surfaceAt(x, z) {
    const gx = T.MathUtils.clamp(((x + 600) * 190) / 1200, 0, 189.9999);
    const gz = T.MathUtils.clamp(((z + 1220) * 234) / 1750, 0, 233.9999);
    const col = Math.floor(gx),
      row = Math.floor(gz),
      u = gx - col,
      v = gz - row;
    const i = row * 191 + col,
      a = pos.getY(i),
      b = pos.getY(i + 191),
      c = pos.getY(i + 192),
      d = pos.getY(i + 1);
    return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
  }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map: rock, roughness: 1 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.lakeLevel = waterline;
    shader.vertexShader =
      'varying vec3 landP;varying vec3 landN;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
      landP=transformed;landN=normal;`,
      );
    shader.fragmentShader =
      'varying vec3 landP;varying vec3 landN;\n' +
      'uniform float lakeLevel;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #ifdef USE_MAP
      vec3 weight=pow(abs(normalize(landN)),vec3(3.));weight/=max(.001,weight.x+weight.y+weight.z);
      vec3 p=landP*.077;
      vec3 stone=texture2D(map,p.zy).rgb*weight.x+texture2D(map,p.xz).rgb*weight.y+texture2D(map,p.xy).rgb*weight.z;
      vec3 detail=texture2D(map,p.xz*.245+p.y*.09).rgb;
      float luma=dot(stone,vec3(.31,.56,.13));
      diffuseColor.rgb*=clamp(.27+luma*3.4,.33,1.38)*(.84+detail.g*.95);
      if(landP.z<-9.){
        float height=landP.y-lakeLevel;
        float uneven=(detail.g-.24)*.9;
        float wet=1.-smoothstep(.02,.86,height+uneven);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.60,.56),wet);
      }
      #endif`,
      );
  };
  const ground = new T.Mesh(land, mat);
  ground.receiveShadow = true;
  ground.castShadow = true;
  scene.add(ground);
  // Shoreline talus is placed on the rendered terrain triangles. A rising pool
  // submerges the same rocks whose colour is sampled by the refraction pass.
  const stoneGeo = new T.IcosahedronGeometry(1, 1);
  const boulderMat = new T.MeshStandardMaterial({ color: 0xabb1a2, map: rock, roughness: 0.88 });
  boulderMat.onBeforeCompile = (shader) => {
    shader.uniforms.lakeLevel = waterline;
    shader.vertexShader =
      'varying vec3 rockP;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nrockP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 rockP;uniform float lakeLevel;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(.49,.57,.55),vec3(1.),smoothstep(lakeLevel+.03,lakeLevel+.63,rockP.y));',
      );
  };
  const capacity = 1200,
    rocks = new T.InstancedMesh(stoneGeo, boulderMat, capacity);
  const scatter = random(475191),
    pebble = new T.Object3D(),
    tint = new T.Color();
  let written = 0;
  for (let patch = 0; patch < 6500 && written < capacity; patch++) {
    const cx = scatter() * 435 - 247,
      cz = -20 - scatter() * 640;
    const y = surfaceAt(cx, cz);
    if (y < 46 || y > 59.2) continue;
    const count = 4 + Math.floor(13 * scatter());
    for (let j = 0; j < count && written < capacity; j++) {
      const x = cx + (scatter() - 0.5) * 12,
        z = cz + (scatter() - 0.5) * 17,
        h = surfaceAt(x, z);
      if (h < 44 || h > 61.3) continue;
      const size = 0.18 + 1.33 * Math.pow(scatter(), 2.5);
      pebble.scale.set(
        size * (1 + scatter() * 0.65),
        size * (0.36 + 0.25 * scatter()),
        size * (0.66 + 0.29 * scatter()),
      );
      pebble.rotation.set((scatter() - 0.5) * 0.71, scatter() * 6.28, (scatter() - 0.5) * 0.48);
      pebble.position.set(x, h + 0.09 * size, z);
      pebble.updateMatrix();
      rocks.setMatrixAt(written, pebble.matrix);
      rocks.setColorAt(written, tint.setScalar(0.68 + 0.3 * scatter()));
      written++;
    }
  }
  rocks.count = written;
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  scene.add(rocks);
  const rng = random(7347);
  const tex = treesUrl
    ? new T.TextureLoader().load(treesUrl, undefined, undefined, () => {})
    : treeTexture();
  tex.colorSpace = T.SRGBColorSpace;
  const treeMat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.38, side: T.DoubleSide });
  treeMat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float canopy;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
      vMapUv.x=(canopy+vMapUv.x)/3.;`,
      )
      .replace(
        '#include <project_vertex>',
        `
      vec4 trunk=instanceMatrix*vec4(0.,0.,0.,1.);
      vec3 cameraSide=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
      vec3 crown=trunk.xyz+cameraSide*position.x*length(instanceMatrix[0].xyz)
               +vec3(0.,position.y*length(instanceMatrix[1].xyz),0.);
      vec4 mvPosition=viewMatrix*vec4(crown,1.);
      gl_Position=projectionMatrix*mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      diffuseColor.rgb*=mix(.51,1.24,smoothstep(.0,.85,vMapUv.y));`,
    );
  };
  const gp = new T.PlaneGeometry(1, 1);
  gp.translate(0, 0.5, 0);
  const max = 17500,
    trees = new T.InstancedMesh(gp, treeMat, max),
    obj = new T.Object3D(),
    colour = new T.Color();
  const variants = new Float32Array(max);
  let count = 0;
  for (let i = 0; i < max * 2 && count < max; i++) {
    const near = i % 2 === 0;
    const x = (rng() - 0.5) * (near ? 540 : 1120),
      z = near ? rng() * 560 - 360 : rng() * 1460 - 1130;
    const y = surfaceAt(x, z),
      shore = z < -4 ? 53 : 4;
    if (
      y < shore + 2 ||
      (Math.abs(z) < 38 && Math.abs(x) < 153) ||
      (x > 15 && x < 111 && z > -16 && z < 124) ||
      Math.hypot((x - 76) / 54, (z - 28) / 32) < 1.25
    )
      continue;
    const slope = Math.hypot(surfaceAt(x + 1, z) - y, surfaceAt(x, z + 1) - y);
    if ((slope > 1.06 && rng() < 0.87) || fbm(x * 0.033, z * 0.033) < 0.33) continue;
    const h = 4.8 + 6.2 * rng();
    obj.position.set(x, y - 0.7, z);
    obj.rotation.y = rng() * Math.PI;
    obj.scale.set(h * (0.67 + 0.2 * rng()), h, h);
    obj.updateMatrix();
    trees.setMatrixAt(count, obj.matrix);
    colour.setRGB(0.68 + 0.18 * rng(), 0.72 + 0.18 * rng(), 0.64 + 0.18 * rng());
    variants[count] = Math.floor(rng() * 3);
    trees.setColorAt(count, colour);
    count++;
  }
  gp.setAttribute('canopy', new T.InstancedBufferAttribute(variants, 1));
  trees.count = count;
  trees.receiveShadow = true;
  scene.add(trees);
  const distant = new T.PlaneGeometry(4400, 1600, 112, 37);
  distant.rotateX(-Math.PI / 2);
  distant.translate(0, 0, -1700);
  const dp = distant.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i),
      z = dp.getZ(i);
    const mountain = 105 + 280 * fbm(x * 0.002, z * 0.003) + 55 * Math.sin(x * 0.006 + z * 0.008);
    // Extend the mountain skirt below the lake so the far valley closes naturally.
    const apron = smooth(900, 1310, -z);
    dp.setY(i, -25 + (mountain + 25) * apron);
  }
  distant.computeVertexNormals();
  scene.add(new T.Mesh(distant, new T.MeshLambertMaterial({ color: 0x789284 })));
}
export function makeSky(scene) {
  const geo = new T.SphereGeometry(3200, 42, 20);
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {},
    vertexShader:
      'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
 varying vec3 dir;
 float h(vec2 p){return fract(sin(dot(p,vec2(87.15,213.52)))*43758.313);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(dir);float height=clamp(d.y,0.,1.);
 vec3 sky=mix(vec3(.61,.73,.77),vec3(.18,.36,.59),pow(height,.48));
 vec2 p=d.xz/max(.055,d.y+.16)*2.1;
 float cloud=n(p)*.55+n(p*2.11)*.26+n(p*4.2)*.13+n(p*8.3)*.06;
 sky=mix(sky,vec3(.86,.86,.79),smoothstep(.48,.80,cloud)*smoothstep(0.,.22,height)*.55);
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const sky = new T.Mesh(geo, mat);
  sky.renderOrder = -10;
  scene.add(sky);
}

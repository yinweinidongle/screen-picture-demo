/* SPDX-License-Identifier: MIT */
import * as T from 'three';

export function plantMargins(scene, texture) {
  let seed = 17371;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  texture.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0);
  const material = new T.MeshBasicMaterial({
    map: texture,
    side: T.DoubleSide,
    alphaTest: 0.32,
    color: 0xd2caa4,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float species;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvMapUv.x=(species+vMapUv.x)/3.;',
      );
  };
  const poses = [],
    object = new T.Object3D();
  for (let i = 0; i < 385; i++) {
    const x = (rnd() - 0.5) * 208,
      z = -66 - rnd() * 37 + 4 * Math.sin(x * 0.073);
    const h = 1.6 + rnd() ** 1.6 * 7;
    poses.push([x, z, h]);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 105; i++)
      poses.push([side * (69 + rnd() * 23), -62 + rnd() * 95, 1.6 + rnd() * 4]);
  const trees = new T.InstancedMesh(geo, material, poses.length),
    species = [];
  poses.forEach(([x, z, h], i) => {
    object.position.set(x, -0.15, z);
    object.scale.set(h * (0.53 + rnd() * 0.18), h, 1);
    object.rotation.y = 0.24 + rnd() * 0.6;
    object.updateMatrix();
    trees.setMatrixAt(i, object.matrix);
    species.push(Math.floor(rnd() * 3));
  });
  geo.setAttribute('species', new T.InstancedBufferAttribute(new Float32Array(species), 1));
  scene.add(trees);
  const verts = [],
    colors = [],
    shade = new T.Color();
  // Bunch grass growing in joints between gravel service lanes.
  for (let i = 0; i < 4300; i++) {
    const x = (rnd() - 0.5) * 150,
      z = 12 - rnd() * 76;
    const outside = Math.abs(x) > 63 || z < -59 || z > 5;
    if (!outside && (Math.abs(Math.sin((z * Math.PI) / 4.7)) < 0.85 || rnd() > 0.42)) continue;
    const radius = (outside ? 0.17 : 0.072) * (0.35 + rnd()),
      height = radius * (1.5 + rnd() * 1.8);
    for (let j = 0; j < 12; j++) {
      const a = rnd() * Math.PI * 2,
        s = Math.sin(a),
        c = Math.cos(a),
        r = radius * rnd(),
        w = 0.009 + r * 0.12;
      const px = x + s * r,
        pz = z + c * r;
      verts.push(
        px - c * w,
        0,
        pz + s * w,
        px + c * w,
        0,
        pz - s * w,
        px + s * r * 0.7,
        height * (0.45 + rnd()),
        pz + c * r * 0.7,
      );
      shade.setHSL(0.126 + rnd() * 0.07, 0.17 + rnd() * 0.21, 0.17 + rnd() * 0.13);
      for (let k = 0; k < 3; k++)
        colors.push(shade.r * (k === 2 ? 1.5 : 0.74), shade.g * (k === 2 ? 1.48 : 0.75), shade.b);
    }
  }
  const grass = new T.BufferGeometry();
  grass.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  grass.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  grass.computeVertexNormals();
  const tussocks = new T.Mesh(
    grass,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  tussocks.receiveShadow = true;
  scene.add(tussocks);
}

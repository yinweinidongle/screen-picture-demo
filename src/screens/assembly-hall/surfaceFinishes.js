// Baked coating response: all textures are regular glTF-compatible PBR inputs.
import * as THREE from 'three';

function seeded(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function image(ctx, name, color, repeats) {
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.name = name;
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 4;
  if (repeats) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeats);
  }
  return texture;
}

// Differentiate a periodic height field into tangent-space normals. Baked normal
// values are linear data; the same encoding is consumed by Blender and Three.
function normalFromHeight(ctx, name, gain, repeats) {
  const { width, height } = ctx.canvas;
  const levels = ctx.getImageData(0, 0, width, height).data;
  const normals = surface(width, height);
  const bitmap = normals.createImageData(width, height);
  const z = (v) => v * 0.5 + 0.5;
  for (let y = 0; y < height; y++) {
    const above = (y + height - 1) % height;
    const below = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const destination = 4 * (width * y + x);
      const left = (x + width - 1) % width;
      const right = (x + 1) % width;
      const nx = (levels[4 * (y * width + left)] - levels[4 * (y * width + right)]) * gain;
      const ny = (levels[4 * (below * width + x)] - levels[4 * (above * width + x)]) * gain;
      const invLength = 1 / Math.sqrt(1 + nx * nx + ny * ny);
      bitmap.data[destination] = 255 * z(nx * invLength);
      bitmap.data[destination + 1] = 255 * z(ny * invLength);
      bitmap.data[destination + 2] = 255 * z(invLength);
      bitmap.data[destination + 3] = 255;
    }
  }
  normals.putImageData(bitmap, 0, 0);
  return image(normals, name, false, repeats);
}

function floorWear(ctx, roughness) {
  const { width, height } = ctx.canvas;
  const rand = seeded(84233);
  ctx.fillStyle = roughness ? '#cdcdcd' : '#c6c8c7';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  // The floor plane spans x [-36.5,36.5], z [-16.5,17.5].
  ctx.scale(width / 73, height / 34);
  ctx.translate(36.5, 16.5);
  for (let i = 0; i < 410; i++) {
    const x = rand() * 78 - 39,
      z = rand() * 38 - 18.5;
    const size = 0.24 + rand() ** 1.8 * 3.6;
    const g = ctx.createRadialGradient(x, z, 0, x, z, size);
    const raised = i % 3 === 0;
    g.addColorStop(
      0,
      raised
        ? roughness
          ? 'rgba(255,255,255,.40)'
          : 'rgba(238,237,228,.22)'
        : roughness
          ? 'rgba(60,60,60,.19)'
          : 'rgba(80,87,87,.14)',
    );
    g.addColorStop(1, raised ? 'rgba(255,255,255,0)' : 'rgba(70,76,75,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - size, z - size, size * 2, size * 2);
  }
  // Repeated wheel traffic polishes two narrow strips either side of the AGV centreline.
  // Strokes taper and wander independently, with short scrub arcs at transfer points.
  ctx.lineCap = 'round';
  for (const aisle of [-5.26, 4.92, 9.6]) {
    for (const side of [-1, 1]) {
      let x = -34;
      while (x < 31) {
        const z = aisle + side * 0.43 + (rand() - 0.5) * 0.16;
        const span = 1.4 + rand() * 5.1,
          bow = (rand() - 0.5) * 0.14;
        for (let pass = 0; pass < 3; pass++) {
          ctx.lineWidth = [0.19, 0.107, 0.037][pass];
          ctx.strokeStyle = roughness
            ? ['rgba(95,95,95,.29)', 'rgba(111,111,111,.27)', 'rgba(107,107,107,.20)'][pass]
            : ['rgba(71,73,70,.065)', 'rgba(76,78,75,.075)', 'rgba(71,75,72,.045)'][pass];
          const dz = (pass - 1) * 0.024;
          const inset = pass * 0.12;
          ctx.beginPath();
          ctx.moveTo(x + inset, z + dz);
          ctx.bezierCurveTo(
            x + span * 0.3,
            z + bow + dz,
            x + span * 0.73,
            z - bow + dz,
            x + span - inset,
            z + dz,
          );
          ctx.stroke();
        }
        x += span + rand() * 0.54;
      }
    }
  }
  for (const x of [-21.8, -13.5, -4.6, 4.5, 13.6, 22.5]) {
    for (let i = 0; i < 13; i++) {
      const cx = x + (rand() - 0.5) * 2.0;
      const z = (i % 2 ? 4.81 : -5.15) + (rand() - 0.5) * 0.67;
      const r = 0.46 + rand() * 0.96,
        theta = rand() * Math.PI * 2;
      ctx.strokeStyle = roughness ? 'rgba(77,77,77,.25)' : 'rgba(69,72,68,.12)';
      ctx.lineWidth = 0.024 + rand() * 0.068;
      ctx.beginPath();
      ctx.arc(cx, z, r, theta, theta + 0.23 + rand() * 0.7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function groundFinish(material) {
  const diffuse = surface(1536, 720);
  const rough = surface(1024, 480);
  floorWear(diffuse, false);
  floorWear(rough, true);
  material.map = image(diffuse, 'Epoxy pigment and tyre scuffing', true);
  material.roughnessMap = image(rough, 'Epoxy traffic polish', false);
  material.roughness = 0.575;
  const rollerMarks = surface(192, 192);
  const data = rollerMarks.createImageData(192, 192);
  const tau = Math.PI * 2;
  for (let y = 0; y < 192; y++)
    for (let x = 0; x < 192; x++) {
      const u = (tau * x) / 192,
        v = (tau * y) / 192;
      const waviness = 14 * Math.sin(4 * v + 2.1 * Math.sin(2 * u + v));
      const stipple =
        6.5 * Math.sin(17 * u + 1.8 * Math.sin(2 * v)) * Math.sin(12 * v + 2 * Math.cos(3 * u));
      const grain = 3.2 * Math.sin(27 * v - u + 3.7 * Math.sin(4 * u));
      const value = 125 + waviness + stipple + grain;
      data.data.set([value, value, value, 255], (y * 192 + x) * 4);
    }
  rollerMarks.putImageData(data, 0, 0);
  material.normalMap = normalFromHeight(rollerMarks, 'Low-relief epoxy resin', 0.012, [96, 45]);
  material.normalScale.set(0.43, 0.43);
}

function toolMarks() {
  const width = 384,
    height = 256;
  const blank = surface(width, height);
  const rough = surface(width, height);
  const blankData = blank.createImageData(width, height);
  const roughData = rough.createImageData(width, height);
  const tau = Math.PI * 2;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = (tau * x) / width,
        v = (tau * y) / height;
      const brush =
        Math.sin(64 * v + 0.22 * Math.sin(u)) * 0.58 +
        Math.sin(31 * v + 0.4 * Math.sin(2 * u)) * 0.31 +
        Math.sin(17 * v - u) * 0.11;
      const pressure =
        0.58 + 0.19 * Math.sin(2 * u + Math.cos(3 * v)) + 0.23 * Math.cos(v - 0.45 * Math.sin(u));
      const polish =
        18 * Math.sin(4 * v + 0.48 * Math.sin(u)) * pressure + 13 * Math.cos(2 * u - v);
      const line = 128 + 12 * brush * pressure;
      const gloss = 202 + polish + 23 * brush * pressure;
      const n = (y * width + x) * 4;
      blankData.data.set([line, line, line, 255], n);
      roughData.data.set([gloss, gloss, gloss, 255], n);
    }
  blank.putImageData(blankData, 0, 0);
  rough.putImageData(roughData, 0, 0);
  // A very small number of hairline scoring marks, principally visible in reflections.
  const rand = seeded(18923);
  for (let i = 0; i < 92; i++) {
    const x = rand() * width,
      y = rand() * height;
    const length = 3 + rand() ** 2 * 49,
      rise = (rand() - 0.5) * 5;
    for (const [ctx, stroke] of [
      [blank, 'rgba(61,61,61,.24)'],
      [rough, 'rgba(243,243,243,.56)'],
    ]) {
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = stroke;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + length * 0.42, y + rise * 0.3, x + length, y + rise);
      ctx.stroke();
    }
  }
  return {
    normal: normalFromHeight(blank, 'Rolled and turned microgrooves', 0.008, [1, 1]),
    roughness: image(rough, 'Longitudinal polishing variation', false, [1, 1]),
  };
}

export function applyWorkshopFinishes(materials) {
  if (typeof document === 'undefined') return;
  groundFinish(materials.epoxy);
  const marks = toolMarks();
  // Periods are metres in the local tangent frame of each physical part.
  for (const [material, period, normalScale, roughness] of [
    [materials.bright, 0.32, 0.63, 0.34],
    [materials.zinc, 0.52, 0.38, 0.52],
    [materials.bed, 0.42, 0.41, 0.58],
    [materials.plate, 0.62, 0.22, 0.66],
    [materials.iron, 0.56, 0.23, 0.65],
  ]) {
    material.userData.finishPeriod = period;
    material.normalMap = marks.normal;
    material.roughnessMap = marks.roughness;
    material.normalScale.setScalar(normalScale);
    material.roughness = roughness;
  }
}

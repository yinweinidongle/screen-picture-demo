/* SPDX-License-Identifier: MIT */
import * as T from 'three';

// Tileable height and roughness maps in linear space. Mipmaps filter the fine
// finish into a broader highlight when a surface occupies just a few pixels.
function finish(width, height, sample) {
  const heights = new Float32Array(width * height),
    film = new Uint8Array(width * height * 4);
  const normals = new Uint8Array(film.length);
  let seed = 1979;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const [elevation, rough] = sample(x / width, y / height, seed / 4294967296);
      const i = y * width + x;
      heights[i] = elevation;
      film.fill(Math.round(255 * Math.max(0, Math.min(1, rough))), i * 4, i * 4 + 3);
      film[i * 4 + 3] = 255;
    }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx =
        heights[y * width + ((x + width - 1) % width)] - heights[y * width + ((x + 1) % width)];
      const dy =
        heights[((y + height - 1) % height) * width + x] - heights[((y + 1) % height) * width + x];
      const l = Math.hypot(dx, dy, 1),
        i = (y * width + x) * 4;
      normals.set([127.5 * (1 + dx / l), 127.5 * (1 + dy / l), 127.5 * (1 + 1 / l), 255], i);
    }
  function texture(data) {
    const tex = new T.DataTexture(data, width, height);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }
  return { roughness: texture(film), normal: texture(normals) };
}

const tau = 2 * Math.PI;
export function glassFinish() {
  const { roughness, normal } = finish(192, 256, (u, v, grain) => {
    const roll = Math.sin(tau * (3 * u + v) + 0.39 * Math.sin(tau * 2 * v));
    const wash = Math.sin(tau * (u - 4 * v) + 0.72 * Math.cos(tau * (2 * u + v)));
    const streak = Math.pow(0.5 + 0.5 * Math.cos(tau * (14 * u + 2 * v) + 0.55 * wash), 18);
    return [
      1.7 * roll + 0.55 * wash + 0.018 * grain,
      0.4 + 0.15 * wash + 0.07 * roll + 0.1 * streak + 0.08 * grain,
    ];
  });
  return { glassFilm: roughness, glassNormals: normal };
}

export function airframeFinishes() {
  const paint = finish(96, 96, (u, v, grain) => [
    0.1 * grain,
    0.68 + 0.16 * grain + 0.03 * Math.cos(tau * (3 * u - v)),
  ]);
  const carbon = finish(128, 128, (u, v, grain) => {
    const a = 8 * (u + v),
      b = 8 * (u - v);
    const over = (Math.floor(a) + Math.floor(b)) & 1;
    const tow = 0.5 - 0.5 * Math.cos(tau * (over ? a : b));
    const thread = Math.sin(tau * 4 * (over ? b : a));
    return [0.16 * tow + 0.018 * thread, 0.49 + 0.27 * tow + 0.045 * thread + 0.04 * grain];
  });
  return { paint, carbon };
}

/* SPDX-License-Identifier: MIT */
import { T } from '../frontier/world.js';
// Synchronous reader for the three uncompressed mesh libraries emitted by
// prepare_dimensions.py. No external buffers, transforms, or interleaving.
export function parts(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + size)));
  const buffer = (index, n = 3) => {
    const { bufferView, count } = doc.accessors[index];
    const Type = n === 3 ? Float32Array : Uint16Array;
    return new T.BufferAttribute(
      new Type(
        bytes.buffer,
        bytes.byteOffset + size + 28 + doc.bufferViews[bufferView].byteOffset,
        count * n,
      ),
      n,
    );
  };
  return Object.fromEntries(
    doc.meshes.map(({ name, primitives: [{ attributes: a, indices }] }) => [
      name,
      new T.BufferGeometry()
        .setAttribute('position', buffer(a.POSITION))
        .setAttribute('normal', buffer(a.NORMAL))
        .setIndex(buffer(indices, 1)),
    ]),
  );
}

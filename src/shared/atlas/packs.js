/* SPDX-License-Identifier: MIT */
export function reader(bytes, magic) {
  if (bytes.length < 8 || !Array.from(magic).every((c, i) => c.charCodeAt(0) === bytes[i]))
    throw new Error('Unknown map pack');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 4;
  return {
    short() {
      const v = view.getUint16(offset, true);
      offset += 2;
      return v;
    },
    coordinate() {
      const v = view.getInt16(offset, true);
      offset += 2;
      return v / 400;
    },
    id() {
      const v = view.getUint32(offset, true);
      offset += 4;
      return v;
    },
    finish() {
      if (offset !== bytes.length) throw new Error('Unexpected map payload');
    },
  };
}

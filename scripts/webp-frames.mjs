// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';

function chunk(type, bytes) {
  const header = Buffer.alloc(8);
  header.write(type);
  header.writeUInt32LE(bytes.length, 4);
  return Buffer.concat([header, bytes, Buffer.alloc(bytes.length % 2)]);
}

// Canvas.toDataURL('image/webp', quality) writes lossy VP8 with optional
// transparency and colour profile. ANMF accepts only image and alpha chunks.
function unpack(frame) {
  assert.equal(frame.toString('ascii', 0, 4), 'RIFF');
  assert.equal(frame.toString('ascii', 8, 12), 'WEBP');
  let alpha;
  for (let at = 12; at + 8 <= frame.length;) {
    const type = frame.toString('ascii', at, at + 4);
    const size = frame.readUInt32LE(at + 4);
    const end = at + 8 + size + (size % 2);
    assert.ok(end <= frame.length, 'Truncated WebP frame');
    if (type === 'ALPH') alpha = frame.subarray(at, end);
    if (type === 'VP8 ') {
      assert.ok(size >= 10, 'Incomplete VP8 key frame');
      const width = frame.readUInt16LE(at + 14) & 0x3fff;
      const height = frame.readUInt16LE(at + 16) & 0x3fff;
      const image = frame.subarray(at, end);
      return {
        width,
        height,
        transparent: !!alpha,
        bytes: alpha ? Buffer.concat([alpha, image]) : image,
      };
    }
    at = end;
  }
  assert.fail('Missing VP8 frame');
}

// Optional top-aligned updates keep a static caption from being encoded on
// every frame. Frame zero still defines the full canvas and rounded mask.
export function animatedWebP(frames, fps, updateHeight) {
  const images = frames.map(unpack);
  const { width, height } = images[0];
  if (updateHeight !== undefined) assert.ok(updateHeight > 0 && updateHeight <= height);
  const flags = Buffer.alloc(10);
  flags[0] = images.some((f) => f.transparent) ? 0x12 : 2;
  flags.writeUIntLE(width - 1, 4, 3);
  flags.writeUIntLE(height - 1, 7, 3);
  const chunks = [Buffer.from('WEBP'), chunk('VP8X', flags), chunk('ANIM', Buffer.alloc(6))];
  const ms = (i) => Math.round((i * 1000) / fps);
  for (const [i, image] of images.entries()) {
    assert.equal(image.width, width, 'Mixed frame widths');
    assert.equal(image.height, i && updateHeight ? updateHeight : height, 'Mixed frame heights');
    const head = Buffer.alloc(16);
    head.writeUIntLE(width - 1, 6, 3);
    head.writeUIntLE(image.height - 1, 9, 3);
    head.writeUIntLE(ms(i + 1) - ms(i), 12, 3);
    head[15] = 2; // replace this region including alpha, retain the rest of the canvas
    chunks.push(chunk('ANMF', Buffer.concat([head, image.bytes])));
  }
  return chunk('RIFF', Buffer.concat(chunks));
}

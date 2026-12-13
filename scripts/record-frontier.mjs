/* SPDX-License-Identifier: MIT */
// Replays the built, offline pages with their real cameras, charts and controls.
// Each shot is [controls, pre-roll (s), frames, playback speed, optional range sweep].
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const dimensions = process.argv[2] === '--dimensions';
const shots = dimensions
  ? {
      calibre: [
        ['', 0, 16, 1.5],
        ['view:2', 0.24, 18, 1.4],
        ['view:3', 0.28, 22, 1.56],
        ['', 0, 24, 1, ['split', 85, 0]],
      ],
      'drone-ballet': [
        ['', 0, 16, 2],
        ['', 1.9, 27, 2.1],
        ['', 4, 26, 2.1],
        ['', 4, 23, 2.6],
      ],
      cenote: [
        ['', 0, 14, 1],
        ['view:1', 1.15, 28, 1.6, ['chain', 18, 57]],
        ['view:2', 0.9, 17, 1.6],
        ['view:4', 1.13, 22, 1.45, ['chain', 0, 100]],
      ],
      tomogram: [
        ['', 0, 19, 1, ['density', 25, 89]],
        ['mode:2', 0, 26, 1, ['depth', 21, -9]],
        ['view:4', 0.16, 22, 1.3],
        ['flaw:1', 0, 16, 1, ['az', 0, 57]],
      ],
      murmuration: [
        ['', 0, 30, 1.18],
        ['view:1', 0.26, 24, 1.29],
        ['view:3', 1, 22, 1.35],
        ['view:4', 1.5, 20, 1],
      ],
      anamorph: [
        ['', 0, 9, 1],
        ['view:2', 0, 24, 1.1],
        ['view:1 work:1', 0.1, 21, 1.2],
        ['align', 0, 27, 1.05],
      ],
      kinetic: [
        ['', 0, 27, 1, ['frame', 0, 120]],
        ['view:1', 2.04, 24, 1, ['frame', 0, 120]],
        ['view:3', 2.04, 23, 1, ['frame', 0, 120]],
        ['view:4', 2.06, 17, 1, ['frame', 0, 66]],
      ],
      photogram: [
        ['', 0, 16, 1.1],
        ['photo:3', 0.12, 24, 1.25],
        ['view:2', 0.24, 18, 1.2, ['stride', 12, 1]],
        ['view:3', 0.18, 24, 1.24],
      ],
      crease: [
        ['', 0, 27, 1, ['theta', 5, 59]],
        ['view:4', 0.22, 27, 1.3, ['theta', 59, 15]],
        ['view:2', 0.9, 23, 1, ['theta', 15, 48]],
      ],
      dougong: [
        ['', 0, 14, 1],
        ['view:3', 0, 21, 1.3],
        ['', 0, 24, 1.3, ['gap', 84, 0]],
        ['view:1 stress', 0.3, 26, 1.34],
      ],
      parallax: [
        ['', 0, 14, 1],
        ['view:1', 0, 25, 1.11],
        ['view:0 sky:1', 0.1, 23, 1.18],
        ['', 0, 21, 1.4, ['epoch', 0, 10]],
      ],
      hyperspace: [
        ['', 0, 30, 1.6],
        ['view:3', 0.39, 25, 1.32, ['cut', -1.15, 1.15]],
        ['view:4', 0.1, 31, 1.2],
      ],
    }
  : {
      'ice-array': [
        ['replay', 2.1, 24, 3.85],
        ['view:1', 0, 20, 1.28],
        ['event:1 view:2', 2.07, 18, 4.2],
        ['event:2 view:3', 2.26, 19, 4.1],
        ['view:4', 1.66, 17, 0.88],
      ],
      moire: [
        ['', 0, 17, 1, ['gap', 64, 3]],
        ['view:1', 0.08, 21, 1.33],
        ['', 0, 22, 0.92, ['theta', 2.3, 1.1]],
        ['view:2', 2.06, 16, 1.24],
        ['view:3', 2.16, 21, 1.43, ['theta', 1.1, 3.9]],
      ],
      transit: [
        ['', 0, 18, 0.39],
        ['mid', 2.88, 27, 1, ['phase', 190, 810]],
        ['view:2 play', 2.91, 24, 0.97, ['lambda', 3730, 4300]],
        ['view:3', 3.02, 16, 4.1],
        ['view:4', 2.93, 16, 1.2],
      ],
      connectome: [
        ['', 0, 18, 1.5],
        ['focus:3 view:1', 0.15, 21, 1.33],
        ['view:2 focus:6 isolate step:1', 2.13, 9, 1.32],
        ['step:2', 0, 8, 1.04],
        ['step:4', 0, 10, 1],
        ['isolate view:3', 2.36, 16, 1.5],
        ['view:4', 2.38, 15, 2.2],
      ],
      attosecond: [
        ['', 0, 16, 0.52],
        ['view:1', 6.89, 17, 2.58],
        ['view:2', 1.62, 25, 0.92, ['delay', 745, 0]],
        ['view:3 width:0 delay=1000', 1.83, 17, 1.16],
        ['view:4 scan', 2.26, 20, 2.13],
      ],
      heliostat: [
        ['', 0, 21, 0.91, ['hour', 1055, 1142]],
        ['timepoint:0 view:1', 3.42, 17, 1.61],
        ['view:2 timepoint:1', 3.53, 17, 1.2],
        ['view:3 timepoint:3', 3.51, 21, 1.88],
        ['view:4', 3.51, 21, 1.38, ['hour', 1194, 987]],
      ],
      electrolyzer: [
        ['', 0, 13, 1],
        ['view:1', 0.04, 20, 1.56],
        ['view:0', 0, 19, 1.8],
        ['view:2', 2.87, 16, 1.21],
        ['view:3', 2.82, 16, 1.35],
        ['view:4', 2.88, 16, 1.16],
      ],
      'carbon-vault': [
        ['', 0, 18, 1, ['lift', 0, 92]],
        ['view:1', 2.65, 14, 1.49],
        ['view:2', 2.36, 19, 1.4, ['year', 4, 20]],
        ['view:3', 2.37, 23, 1.23, ['year', 20, 40]],
        ['view:4', 2.52, 18, 1.32],
      ],
      refinery: [
        ['', 0, 16, 1.32],
        ['view:1', 0.13, 21, 1.54],
        ['cut:0 view:2', 2.36, 12, 1.22],
        ['cut:4', 0, 22, 1.39],
        ['feed:2 view:3', 2.65, 15, 1.25],
        ['view:4', 2.72, 15, 1.29],
      ],
      'ion-cell': [
        ['', 0, 16, 1.43],
        ['view:1', 0.15, 20, 1.42],
        ['view:2', 2.46, 18, 1.32],
        ['mode:1', 0, 15, 1.57],
        ['view:3', 2.52, 15, 1.52],
        ['view:4', 2.37, 16, 1.6],
      ],
      'research-engine': [
        ['run', 0, 33, 2.64],
        ['view:1', 2.32, 20, 1.26, ['weight', 54, 97]],
        ['view:2', 2.36, 16, 1.22],
        ['view:3', 2.66, 13, 1.64],
        ['view:4 choice:0', 2.52, 18, 1.71],
      ],
      'sky-city': [
        ['', 0, 18, 1.14],
        ['view:1', 1.22, 19, 1.44],
        ['view:2 period:2', 1.87, 16, 1.3],
        ['view:3 period:0', 0, 25, 1.8],
        ['view:4 period:1', 1.24, 24, 2.32],
      ],
    };

const root = new URL('../', import.meta.url);
const fps = 12,
  width = 736,
  height = 414;

// Canvas supplies one complete WebP bitstream per frame. Wrap these in
// independently encoded full-canvas animation frames with an infinite loop.
function chunk(type, bytes) {
  const header = Buffer.alloc(8);
  header.write(type);
  header.writeUInt32LE(bytes.length, 4);
  return Buffer.concat([header, bytes, Buffer.alloc(bytes.length % 2)]);
}
function animatedWebP(frames) {
  const flags = Buffer.alloc(10);
  flags[0] = 2;
  flags.writeUIntLE(width - 1, 4, 3);
  flags.writeUIntLE(height - 1, 7, 3);
  const chunks = [Buffer.from('WEBP'), chunk('VP8X', flags), chunk('ANIM', Buffer.alloc(6))];
  const ms = (i) => Math.round((i * 1000) / fps);
  for (const [i, frame] of frames.entries()) {
    assert.equal(frame.toString('ascii', 8, 12), 'WEBP');
    // Some Chromium builds add a VP8X header and an sRGB profile.
    // The frame payload needs only the opaque, lossy VP8 image chunk.
    let at = 12;
    while (at + 8 <= frame.length && frame.toString('ascii', at, at + 4) !== 'VP8 ') {
      const size = frame.readUInt32LE(at + 4);
      at += 8 + size + (size % 2);
    }
    assert.ok(at + 8 <= frame.length, 'Missing VP8 frame');
    const size = frame.readUInt32LE(at + 4);
    const head = Buffer.alloc(16);
    head.writeUIntLE(width - 1, 6, 3);
    head.writeUIntLE(height - 1, 9, 3);
    head.writeUIntLE(ms(i + 1) - ms(i), 12, 3);
    head[15] = 2;
    chunks.push(
      chunk('ANMF', Buffer.concat([head, frame.subarray(at, at + 8 + size + (size % 2))])),
    );
  }
  return chunk('RIFF', Buffer.concat(chunks));
}

function installClock() {
  let now = 1000,
    handle = 0;
  const callbacks = new Map();
  window.requestAnimationFrame = (f) => {
    callbacks.set(++handle, f);
    return handle;
  };
  window.cancelAnimationFrame = (id) => callbacks.delete(id);
  window.replay = ({ action, seconds }) => {
    for (const token of action.split(' ').filter(Boolean)) {
      if (token.includes('=')) {
        const [id, value] = token.split('=');
        const el = document.getElementById(id);
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else
        document
          .querySelector('[data-act="' + token + '"]')
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    const n = Math.max(1, Math.ceil(seconds / 0.1));
    for (let i = 0; i < n; i++) {
      now += (1000 * seconds) / n;
      const next = Array.from(callbacks.values());
      callbacks.clear();
      for (const callback of next) callback(now);
    }
    for (const a of document.getAnimations()) {
      if (a.effect.getTiming().iterations !== Infinity) a.finish();
      else if (a.playState !== 'paused' || a.manualTime) {
        a.pause();
        a.manualTime = true;
        a.currentTime = now - 1000;
      }
    }
  };
}

async function record(browser, id) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    offline: true,
    reducedMotion: 'no-preference',
  });
  try {
    const issues = [];
    page.on('pageerror', (e) => issues.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text().slice(0, 320));
    });
    await page.addInitScript(installClock);
    await page.goto(new URL('dist/standalone/' + id + '.html', root).href);
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.replay({ action: '', seconds: 0.04 });
    });
    const main = page.locator('main');
    assert.equal(await main.getAttribute('data-renderer'), 'webgl', issues.join('\n'));
    const encoder = await page.evaluateHandle(
      ({ width, height }) => {
        const cv = document.createElement('canvas');
        cv.width = width;
        cv.height = height;
        const g = cv.getContext('2d', { alpha: false });
        g.imageSmoothingQuality = 'high';
        return async (src) => {
          const img = new Image();
          img.src = 'data:image/jpeg;base64,' + src;
          await img.decode();
          g.drawImage(img, 0, 0, width, height);
          return cv.toDataURL('image/webp', 0.72).split(',')[1];
        };
      },
      { width, height },
    );
    const frames = [];
    const tick = (action, seconds) => page.evaluate((x) => window.replay(x), { action, seconds });
    for (const [action, lead, count, speed, slider] of shots[id]) {
      await tick(action, lead || 0.034);
      for (let j = 0; j < count; j++) {
        const t = j / (count - 1);
        const command = slider
          ? slider[0] + '=' + (slider[1] + (slider[2] - slider[1]) * t * t * (3 - 2 * t))
          : '';
        if (j || slider) await tick(command, speed / fps);
        const src = await page.screenshot({ type: 'jpeg', quality: 97 });
        const frame = await encoder.evaluate((encode, src) => encode(src), src.toString('base64'));
        frames.push(Buffer.from(frame, 'base64'));
        assert.deepEqual(issues, []);
      }
    }
    const result = animatedWebP(frames);
    const count = await page.evaluate(async (base64) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const decoder = new ImageDecoder({ data: bytes, type: 'image/webp' });
      await decoder.tracks.ready;
      const n = decoder.tracks.selectedTrack.frameCount;
      for (let i = 0; i < n; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        image.close();
      }
      decoder.close();
      return n;
    }, result.toString('base64'));
    assert.equal(count, frames.length);
    return result;
  } finally {
    await page.close();
  }
}
const selected = process.argv.slice(dimensions ? 3 : 2);
if (!selected.length) selected.push(...Object.keys(shots));
for (const id of selected) assert.ok(Object.hasOwn(shots, id), 'Unknown scene ' + id);
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
try {
  for (const id of selected) {
    const bytes = await record(browser, id);
    const path = (dimensions ? 'dimensions/' : 'frontier/') + id + '-demo.webp';
    const index = new URL('docs/media/capture-manifest.json', root);
    const manifest = JSON.parse(await readFile(index, 'utf8'));
    manifest.files[path] = createHash('sha256').update(bytes).digest('hex');
    await writeFile(new URL('docs/media/' + path, root), bytes);
    await writeFile(index, JSON.stringify(manifest, null, 2) + '\n');
    console.log(id, bytes.length);
  }
} finally {
  await browser.close();
}

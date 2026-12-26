/* SPDX-License-Identifier: MIT */
// Replays the built, offline pages with their real cameras, charts and controls.
// Each shot is [controls, pre-roll (s), frames, playback speed, optional range sweep].
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { animatedWebP } from './webp-frames.mjs';
import { installClock } from './replay-clock.mjs';

const maps = process.argv[2] === '--atlas';
const atelier = process.argv[2] === '--atelier';
const dimensions = process.argv[2] === '--dimensions';
const otherShots = atelier
  ? {
      medusa: [
        ['', 0, 23, 1.32],
        ['view:1', 0.24, 19, 1.56],
        ['view:2', 0.38, 19, 1.63],
        ['view:4 palette:1', 0.26, 23, 1.58],
      ],
      turbofan: [
        ['', 0, 17, 0.56],
        ['', 0, 21, 0.72, ['spread', 0, 88]],
        ['layout:1 view:3', 0.48, 22, 1.41],
        ['view:1', 0.63, 22, 0.963],
      ],
      saturn: [
        ['', 0, 24, 1.35, ['sun', 21, 3]],
        ['view:2', 0.34, 20, 1.38, ['sun', 3, 24]],
        ['view:3', 0.47, 18, 1.54],
        ['view:4', 0.211, 22, 1.131],
      ],
      foiling: [
        ['', 0, 18, 0.7],
        ['view:1', 0.33, 20, 1.35],
        ['view:4', 0.42, 20, 0.883],
        ['view:0', 0.41, 24, 1.061],
      ],
      dahlia: [
        ['', 0, 36, 1.2, ['bloom', 13, 98]],
        ['view:1', 0.54, 16, 1.52],
        ['view:2', 0.41, 18, 1.52],
        ['spiral', 0, 9, 1.02],
      ],
      coaster: [
        ['', 0, 21, 1.19],
        ['again view:1', 0.71, 20, 1.42],
        ['again view:2', 0.93, 29, 1.453],
        ['night view:4', 0.22, 19, 1.11],
      ],
    }
  : dimensions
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

const shots = maps
  ? {
      manhattan: [
        ['', 0, 15, 1.26],
        ['view:2', 0.14, 22, 1.27],
        ['view:4', 0.38, 17, 1.28],
        ['layer:1', 0, 9, 1],
        ['layer:0 view:0', 0.28, 20, 1.38],
      ],
      rainier: [
        ['', 0, 17, 1.16],
        ['view:3', 0.25, 24, 1.21],
        ['view:4', 0.41, 16, 1.32],
        ['mode:1 contours', 0, 11, 1],
        ['view:0 mode:0 contours', 0.11, 21, 1.32],
      ],
    }
  : otherShots;

const root = new URL('../', import.meta.url);
const fps = 12,
  width = 736,
  height = 414;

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
    const result = animatedWebP(frames, fps);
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
const selected = process.argv.slice(maps || atelier || dimensions ? 3 : 2);
if (!selected.length) selected.push(...Object.keys(shots));
for (const id of selected) assert.ok(Object.hasOwn(shots, id), 'Unknown scene ' + id);
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
try {
  for (const id of selected) {
    const bytes = await record(browser, id);
    const path =
      (maps ? 'atlas/' : atelier ? 'atelier/' : dimensions ? 'dimensions/' : 'frontier/') +
      id +
      '-demo.webp';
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

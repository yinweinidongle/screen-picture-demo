/* SPDX-License-Identifier: MIT */
// After npm run build, pass zero or more screen ids. Everything is captured from
// the standalone output, including the local font and scene textures.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const root = new URL('../', import.meta.url);
const voyagePresets = {
  tideport: {
    1: 'night',
    2: 'night+progress=16',
    3: 'progress=57',
    4: 'heat',
  },
  'flux-core': {
    4: 'flow=95+load=78',
  },
  'blue-abyss': {},
  skyport: {
    1: 'night',
    2: 'night',
    3: 'flight:1+view:3+progress=24.6+night',
    4: 'progress=20',
  },
  strata: {
    4: 'load=96',
  },
  cyclone: {
    1: 'route+view:1',
    2: 'night',
    3: 'night',
    4: 'night',
  },
  'wafer-fab': {
    4: 'fault',
  },
  'orbital-lab': {
    1: 'sunlight+sunlight',
    2: 'sunlight',
    3: 'phase:2',
    4: 'exp:-1',
  },
  subterra: {
    2: 'system:1',
    4: 'rain=90',
  },
  'wind-shelf': {
    1: 'night',
    2: 'night',
    3: '',
    4: 'night',
  },
  'cargo-grid': {
    1: 'progress=10',
  },
  stadium: {},
};
const args = process.argv.slice(2);
const prism = args[0] === '--prism';
const maps = args[0] === '--atlas';
const atelier = args[0] === '--atelier';
const dimensions = args[0] === '--dimensions';
const frontier = args[0] === '--frontier';
if (prism || frontier || dimensions || atelier || maps) args.shift();
const series = maps
  ? 'atlas'
  : atelier
    ? 'atelier'
    : dimensions
      ? 'dimensions'
      : frontier
        ? 'frontier'
        : prism
          ? 'prism'
          : 'voyage';
const presets = atelier
  ? {
      medusa: {},
      turbofan: {},
      saturn: {},
      foiling: {},
      dahlia: {},
      coaster: {},
    }
  : dimensions
    ? {
        calibre: {},
        'drone-ballet': {},
        cenote: {},
        tomogram: {},
        murmuration: {},
        anamorph: {},
        kinetic: {},
        photogram: {},
        crease: {},
        dougong: {},
        parallax: {},
        hyperspace: {},
      }
    : prism
      ? {
          pulse: {},
          caldera: {},
          singularity: {},
          floe: { 2: 'phase=11.7', 3: 'day:1' },
          resonance: {},
          optica: {},
          descent: { 1: 'timepoint=14.2', 2: 'timepoint=17.8', 3: 'ghost', 4: 'timepoint=23.1' },
          span: { 2: 'night', 3: 'night' },
          relic: {},
          canopy: {},
          selvedge: {},
          orderflow: {},
        }
      : frontier
        ? {
            'ice-array': {},
            moire: {},
            transit: { 1: 'mid' },
            connectome: {},
            attosecond: {},
            heliostat: {},
            electrolyzer: {},
            'carbon-vault': {},
            refinery: {},
            'ion-cell': {},
            'research-engine': {},
            'sky-city': {},
          }
        : maps
          ? { manhattan: {}, rainier: {} }
          : voyagePresets;
const galleryOnly = args.length === 1 && args[0] === '--gallery';
const selected = galleryOnly ? [] : args.length ? [...new Set(args)] : Object.keys(presets);
for (const id of selected) assert.ok(Object.hasOwn(presets, id), 'Unknown scene ' + id);
const hash = (b) => createHash('sha256').update(b).digest('hex');
const readJSON = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const storeJSON = async (path, data) =>
  writeFile(new URL(path, root), JSON.stringify(data, null, 2) + '\n');
const inventory = await readJSON('assets/manifest.json');
const captures = await readJSON('docs/media/capture-manifest.json');
async function settle(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}
async function action(page, list) {
  await page.evaluate((commands) => {
    for (const cmd of commands) {
      if (cmd.includes('=')) {
        const [id, v] = cmd.split('=');
        const el = document.getElementById(id);
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else document.querySelector('[data-act="' + cmd + '"]').click();
    }
    document.activeElement.blur();
  }, list.split('+'));
  await settle(page);
}
// Use the browser's own WebP encoder, without a separate imaging toolchain.
async function encode(page, images, layout, quality) {
  const pngs = images.map((buf) => buf.toString('base64'));
  const result = await page.evaluate(
    async ({ pngs, layout, quality }) => {
      const wide = layout === 'dual';
      const canvas = document.createElement('canvas');
      const w = wide ? 960 : 1920,
        h = wide ? 540 : 1080;
      canvas.width = wide ? 1284 : w;
      canvas.height = wide ? (h * pngs.length) / 2 : h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      for (const [index, file] of pngs.entries()) {
        const portrait = index >= pngs.length * 0.5;
        const img = new Image();
        img.src = 'data:image/png;base64,' + file;
        await img.decode();
        const row = wide ? index % (pngs.length * 0.5) : 0;
        ctx.drawImage(img, portrait ? w : 0, h * row, portrait ? 324 : w, h);
      }
      return canvas.toDataURL('image/webp', quality);
    },
    { pngs, layout, quality },
  );
  assert.ok(result.startsWith('data:image/webp;base64,'));
  return Buffer.from(result.split(',')[1], 'base64');
}
async function render(browser, id) {
  const options = presets[id];
  const frames = [],
    issues = [];
  let cover;
  for (const [width, height] of [
    [1920, 1080],
    [486, 810],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
      offline: true,
    });
    try {
      page.on('pageerror', (error) => issues.push(error.message));
      page.on('console', (m) => {
        if (m.type() === 'error') issues.push(m.text().slice(0, 520));
      });
      await page.goto(new URL('dist/standalone/' + id + '.html', root).href);
      await page.waitForSelector('main[data-renderer]', { timeout: 45000 });
      await page.evaluate(() => document.fonts.ready);
      await settle(page);
      const main = page.locator('main');
      assert.equal(await main.getAttribute('data-renderer'), 'webgl', issues.join('\n'));
      assert.equal(await main.getAttribute('data-failed'), null);
      if (width === 1920) cover = await encode(page, [await page.screenshot()], 'single', 0.902);
      await page.addStyleTag({ content: '[data-hide=true] .exit{display:none}' });
      // Keep the asymmetric camera projection used by the visible dashboard.
      if (prism || frontier || dimensions || atelier || maps)
        await page.addStyleTag({ content: 'main>:not(.world){visibility:hidden!important}' });
      else await action(page, 'hide');
      const count = await page.locator('nav .view').count();
      assert.equal(count, 5);
      for (let v = 0; v < count; v++) {
        await action(page, 'view:' + v + (options[v] ? '+' + options[v] : ''));
        assert.equal(await main.getAttribute('data-view'), String(v));
        frames.push(await page.screenshot());
      }
      assert.deepEqual(issues, []);
      if (width === 486) return [cover, await encode(page, frames, 'dual', 0.827)];
    } finally {
      await page.close();
    }
  }
}
// Include the live controls on phone captures in both orientations.
async function phoneSheet(browser, ids, width, height, cols) {
  const gap = 12;
  const output = await browser.newPage({ offline: true });
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    deviceScaleFactor: 1,
    offline: true,
    reducedMotion: 'reduce',
  });
  const issues = [];
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 320));
  });
  try {
    const canvas = await output.evaluateHandle(
      ({ width, height, gap, cols, rows }) => {
        const el = document.createElement('canvas');
        el.width = (width + gap) * cols + gap;
        el.height = (height + gap) * rows + gap;
        const ctx = el.getContext('2d');
        ctx.fillStyle = '#060e16';
        ctx.fillRect(0, 0, el.width, el.height);
        return el;
      },
      { width, height, gap, cols, rows: Math.ceil(ids.length / cols) },
    );
    for (const [i, id] of ids.entries()) {
      await page.goto(new URL('dist/standalone/' + id + '.html', root).href);
      await page.waitForSelector('main[data-renderer]', { timeout: 45000 });
      await page.evaluate(() => document.fonts.ready);
      await settle(page);
      assert.equal(await page.locator('main').getAttribute('data-renderer'), 'webgl', id);
      assert.equal(await page.locator('nav .view:visible').count(), 5);
      assert.deepEqual(issues, []);
      const frame = await page.screenshot();
      await canvas.evaluate(
        async (el, { src, x, y }) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + src;
          await img.decode();
          el.getContext('2d').drawImage(img, x, y);
        },
        {
          src: frame.toString('base64'),
          x: gap + (i % cols) * (width + gap),
          y: gap + Math.floor(i / cols) * (height + gap),
        },
      );
    }
    const sheet = await canvas.evaluate((el) => el.toDataURL('image/webp', 0.937));
    assert.ok(sheet.startsWith('data:image/webp;base64,'));
    return Buffer.from(sheet.split(',')[1], 'base64');
  } finally {
    await page.close();
    await output.close();
  }
}
// Chromium can silently repeat the first rows after a GPU surface boundary
// on very tall pages. Read one viewport at a time, at CSS pixel scale.
async function captureHome(page) {
  const { width, height } = page.viewportSize();
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  if (total <= 8192) return page.screenshot({ fullPage: true, animations: 'disabled' });
  const sheet = await page.evaluateHandle(
    ({ width, total }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = total;
      return canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    },
    { width, total },
  );
  try {
    for (let top = 0; top < total; top += height) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), top);
      await settle(page);
      // The last scroll is clamped. Only append the rows still missing.
      const start = top - (await page.evaluate(() => window.scrollY));
      const rows = Math.min(total - top, height);
      assert.ok(start >= 0 && start + rows <= height);
      const png = await page.screenshot({
        animations: 'disabled',
        scale: 'css',
        // Match a full-page screenshot. Paint the fixed grain layer once.
        style: '.grain { position: absolute !important; }',
      });
      await sheet.evaluate(
        async (ctx, { src, top, start, rows }) => {
          const image = new Image();
          image.src = 'data:image/png;base64,' + src;
          await image.decode();
          const w = ctx.canvas.width;
          ctx.drawImage(image, 0, start, w, rows, 0, top, w, rows);
        },
        { src: png.toString('base64'), top, start, rows },
      );
    }
    const data = await sheet.evaluate((ctx) => ctx.canvas.toDataURL('image/png'));
    assert.ok(data.startsWith('data:image/png;base64,'));
    return Buffer.from(data.split(',')[1], 'base64');
  } finally {
    await sheet.dispose();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
}
// The full-length PNGs also ship at the legacy URLs and in the source archive.
// Quantise these two documentation previews only. Screens, covers and fallback
// images retain the colours and resolution of the WebGL renderer.
function compactPreview(png) {
  const proc = spawnSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-i',
      'pipe:0',
      '-filter_complex',
      '[0:v]split[a][b];[a]palettegen=reserve_transparent=0[pal];[b][pal]paletteuse=dither=none',
      '-frames:v',
      '1',
      '-compression_level',
      '9',
      '-c:v',
      'png',
      '-f',
      'image2pipe',
      'pipe:1',
    ],
    { input: png, maxBuffer: 96 * 1024 * 1024 },
  );
  if (proc.error?.code === 'ENOENT') {
    console.warn('Install ffmpeg for compact full-length gallery screenshots.');
    return png;
  }
  if (proc.error) throw proc.error;
  assert.equal(proc.status, 0, proc.stderr.toString());
  assert.ok(proc.stdout.subarray(0, 24).equals(png.subarray(0, 24)), 'PNG dimensions changed');
  return proc.stdout.length < png.length ? proc.stdout : png;
}
// Run after the updated covers have been built into the offline Home page.
async function gallery(browser) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
    offline: true,
  });
  const output = new Map();
  try {
    await page.goto(new URL('dist/standalone/home.html', root).href);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images, (img) => {
          img.loading = 'eager';
          return img.decode();
        }),
      );
    });
    const cards = page.locator('.screen-card[data-series="' + series + '"]');
    const ids = await cards.evaluateAll((nodes) => nodes.map((n) => n.dataset.page.slice(0, -5)));
    assert.deepEqual(ids, Object.keys(presets), 'Rebuild Home and check the order of the presets');
    const embedded = await cards
      .locator('img')
      .evaluateAll((images) => images.map((img) => img.src.split(',')[1]));
    for (const [index, id] of ids.entries()) {
      const name = 'assets/previews/' + id + '.webp';
      const source = await readFile(new URL(name, root));
      assert.ok(
        source.equals(Buffer.from(embedded[index], 'base64')),
        'Rebuild Home to include ' + name,
      );
    }
    const sheet = await cards.locator('img').evaluateAll((images) => {
      const canvas = document.createElement('canvas');
      const w = 640,
        h = 360,
        gap = 10,
        cols = Math.min(images.length, 3),
        rows = Math.ceil(images.length / cols);
      canvas.width = cols * (w + gap) + gap;
      canvas.height = rows * (h + gap) + gap;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#060e16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';
      images.forEach((img, i) =>
        ctx.drawImage(
          img,
          gap + (i % cols) * (w + gap),
          gap + Math.floor(i / cols) * (h + gap),
          w,
          h,
        ),
      );
      return canvas.toDataURL('image/webp', 0.941);
    });
    assert.ok(sheet.startsWith('data:image/webp;base64,'));
    output.set(series + '/overview.webp', Buffer.from(sheet.split(',')[1], 'base64'));
    for (const [width, height, name] of [
      // Keep the long README previews readable at their actual display widths.
      [1024, 800, 'home-preview.png'],
      [360, 800, 'home-mobile-preview.png'],
    ]) {
      await page.setViewportSize({ width, height });
      await settle(page);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      output.set(name, compactPreview(await captureHome(page)));
    }
    if (prism || frontier || dimensions || atelier || maps) {
      output.set(
        series + '/portrait.webp',
        await phoneSheet(browser, ids, 390, 844, Math.min(ids.length, 6)),
      );
      output.set(
        series + '/landscape.webp',
        await phoneSheet(browser, ids, 844, 390, Math.min(ids.length, 3)),
      );
    }
    for (const [name, bytes] of output) {
      await writeFile(new URL('docs/media/' + name, root), bytes);
      captures.files[name] = hash(bytes);
      console.log(name, bytes.length);
    }
    await storeJSON('docs/media/capture-manifest.json', captures);
  } finally {
    await page.close();
  }
}
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
try {
  if (galleryOnly) await gallery(browser);
  for (const id of selected) {
    const [cover, stills] = await render(browser, id);
    const image = 'assets/previews/' + id + '.webp',
      atlas = 'assets/art/' + id + '-views.webp';
    for (const [name, bytes] of [
      [image, cover],
      [atlas, stills],
    ]) {
      const asset = inventory.assets.find((a) => a.path === name);
      assert.ok(asset, 'Missing inventory entry ' + name);
      await writeFile(new URL(name, root), bytes);
      asset.sha256 = hash(bytes);
      if (name === atlas)
        asset.source =
          'Landscape and portrait browser captures of the five ' +
          id +
          ' views for devices without WebGL.';
      else captures.previewFiles[name] = asset.sha256;
    }
    await storeJSON('assets/manifest.json', inventory);
    captures.assetInventorySha256 = hash(await readFile(new URL('assets/manifest.json', root)));
    await storeJSON('docs/media/capture-manifest.json', captures);
    console.log(id, cover.length, stills.length);
  }
} finally {
  await browser.close();
}

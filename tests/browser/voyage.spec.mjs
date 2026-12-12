/* SPDX-License-Identifier: MIT */
import { test, expect } from '@playwright/test';

// Use one domain action per scene in addition to the shared camera checks.
// The action table doubles as a completeness check for the Home filter.
const scenes = [
  ['tideport', 'step:4', 2, 'step', '无人运输'],
  ['flux-core', 'boost', 0, 'flow', '231'],
  ['blue-abyss', 'd:1', 0, 'depth', '220'],
  ['skyport', 'flight:1', 0, 'code', 'VA 214'],
  ['strata', 'probe:1', 4, 'mode', 'P02'],
  ['cyclone', 'hour:24', 0, 'hours', '24'],
  ['wafer-fab', 'fault', 4, 'status', '缺陷'],
  ['orbital-lab', 'phase:3', 3, 'stage', '已对接'],
  ['subterra', 'system:1', 2, 'kind', '集中供热'],
  ['wind-shelf', 'isolate', 0, 'state', '已停机'],
  ['cargo-grid', 'order:2', 1, 'job', 'Q–2104'],
  ['stadium', 'roof', 0, 'aperture', '0'],
];
const act = (page, cmd) => page.locator('[data-act="' + cmd + '"]').first();
async function noGL(page) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...args);
    };
  });
}
test('Home filters the tour collection by URL without losing the original categories', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 710 });
  await page.goto('/home.html?filter=voyage');
  const cards = page.locator('.screen-card:visible');
  expect(await cards.evaluateAll((nodes) => nodes.map((n) => n.dataset.page))).toEqual(
    scenes.map(([s]) => s + '.html'),
  );
  await expect(page.locator('#collection-count')).toContainText('12');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.locator('[data-filter="all"]').click();
  await expect(page).toHaveURL(/home\.html$/);
  await expect(page.locator('.screen-card[hidden]')).toHaveCount(0);
});
test('All portrait offline atlases provide five independent views and usable controls without WebGL', async ({
  page,
}) => {
  test.setTimeout(120000);
  const failures = [];
  page.on('pageerror', (e) => failures.push(e.message));
  await noGL(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [id] of scenes)
    await test.step(id, async () => {
      await page.goto('/standalone/' + id + '.html');
      const main = page.locator('main');
      await expect(main).toHaveAttribute('data-renderer', 'static');
      await expect(page.locator('.fallback-tag')).toBeVisible();
      const dimensions = await main.evaluate(async (m) => {
        const img = new Image();
        img.src = m.dataset.stills;
        await img.decode();
        return [
          img.naturalWidth,
          img.naturalHeight,
          m.dataset.stills.startsWith('data:image/webp;'),
        ];
      });
      expect(dimensions).toEqual([1284, 2700, true]);
      const rows = new Set();
      for (let i = 0; i < 5; i++) {
        await page.locator('nav .view').nth(i).click();
        await expect(main).toHaveAttribute('data-view', String(i));
        rows.add(await page.locator('.world').evaluate((e) => e.style.backgroundPosition));
      }
      expect(rows.size).toBe(5);
      for (const side of ['L', 'R']) {
        await act(page, 'drawer:' + side).click();
        await expect(main).toHaveAttribute('data-drawer', side);
        await expect(page.locator('aside:visible')).toHaveCount(1);
        const panel = page.getByRole('dialog');
        await expect(panel.locator('.dismiss')).toBeFocused();
        await expect(act(page, 'drawer:' + side)).toHaveAttribute('aria-expanded', 'true');
        if (side === 'L') await page.keyboard.press('Escape');
        else await panel.locator('.dismiss').click();
        await expect(main).toHaveAttribute('data-drawer', '');
        await expect(act(page, 'drawer:' + side)).toBeFocused();
      }
    });
  expect(failures).toEqual([]);
});
for (const [id, action, target, key, expected] of scenes) {
  test(id + ' renders the 3D view and synchronizes its domain controls', async ({ page }) => {
    test.setTimeout(105000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 640));
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1120, height: 654 });
    await page.goto('/' + id + '.html');
    const main = page.locator('main');
    await expect(main).toHaveAttribute('data-renderer', 'webgl', { timeout: 70000 });
    await expect(main).toHaveAttribute('data-paused', 'true');
    expect(Number(await main.getAttribute('data-draws'))).toBeGreaterThan(4);
    expect(Number(await main.getAttribute('data-triangles'))).toBeGreaterThan(100);
    await expect(page.locator('.world canvas')).toBeVisible();
    await act(page, action).click();
    await expect(main).toHaveAttribute('data-view', String(target));
    await expect(page.locator('[data-out="' + key + '"]').first()).toContainText(expected);
    await page.keyboard.press('ArrowRight');
    await expect(main).toHaveAttribute('data-view', String((target + 1) % 5));
    await page.keyboard.press('h');
    await expect(page.locator('.desk')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('.desk')).toBeVisible();
    await expect(main).not.toHaveAttribute('data-failed', /.+/);
    expect(errors).toEqual([]);
  });
}
test('Offline Home accepts a loaded card across local file origins and stops it on filter change', async ({
  page,
}) => {
  test.setTimeout(60000);
  await noGL(page);
  await page.context().setOffline(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(new URL('../../dist/standalone/home.html?filter=voyage', import.meta.url).href);
  const card = page.locator('[data-page="tideport.html"]');
  await card.locator('.live-toggle').click();
  await expect(card.frameLocator('iframe').locator('main')).toHaveAttribute(
    'data-renderer',
    'static',
  );
  await expect(card).not.toHaveClass(/loading/);
  await expect(card.locator('.live-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-filter="geo"]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
});
test('A slow WebGL display retains the scene across a camera change, rescaling and context loss', async ({
  page,
}) => {
  test.setTimeout(105000);
  const failures = [];
  page.on('pageerror', (err) => failures.push(err.message));
  await page.setViewportSize({ width: 476, height: 318 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Advance a real WebGL render loop with controlled timestamps. The read
  // must run inside the same task as the draw, before the buffer is cleared.
  await page.addInitScript(() => {
    let handle = 0,
      now = 1000;
    const frames = new Map();
    window.requestAnimationFrame = (fn) => {
      frames.set(++handle, fn);
      return handle;
    };
    window.cancelAnimationFrame = (id) => frames.delete(id);
    window.paint = () => {
      now += 80;
      const jobs = Array.from(frames.values());
      frames.clear();
      jobs.forEach((fn) => fn(now));
      return frames.size;
    };
  });
  await page.goto('/orbital-lab.html?view=3');
  const result = await page.evaluate(() => {
    const main = document.querySelector('main');
    const c = main.querySelector('.world canvas');
    const thumbnail = document.createElement('canvas');
    thumbnail.width = 24;
    thumbnail.height = 16;
    const g = thumbnail.getContext('2d', { willReadFrequently: true });
    const width = c.width;
    const views = new Set(),
      light = [];
    let queue = 0;
    for (let i = 0; i < 32; i++) {
      if (i === 16) document.querySelector('[data-act="view:4"]').click();
      queue = Math.max(queue, window.paint());
      g.drawImage(c, 0, 0, 24, 16);
      const rgb = g.getImageData(0, 0, 24, 16).data;
      let sum = 0;
      for (let j = 0; j < rgb.length; j += 4) sum += rgb[j] + rgb[j + 1] + rgb[j + 2];
      light.push(sum / (24 * 16 * 3));
      views.add(main.dataset.view);
    }
    return { width, reducedWidth: c.width, queue, views: [...views], min: Math.min(...light) };
  });
  expect(result.views).toEqual(['3', '4']);
  expect(result.queue).toBe(1);
  expect(result.reducedWidth).toBeLessThan(result.width);
  expect(result.min).toBeGreaterThan(9);
  await page.evaluate(() => {
    const canvas = document.querySelector('.world canvas');
    const loss = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    if (loss) loss.loseContext();
    else canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  });
  await expect(page.locator('main')).toHaveAttribute('data-renderer', 'static');
  await page.evaluate(() => {
    document.querySelector('nav .view').click();
    window.paint();
  });
  await expect(page.locator('main')).toHaveAttribute('data-view', '0');
  expect(failures).toEqual([]);
});

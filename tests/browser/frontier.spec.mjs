/* SPDX-License-Identifier: MIT */
import { test, expect } from '@playwright/test';

const cases = [
  ['ice-array', 'event:1', 'span', '2.58'],
  ['moire', 'preset:0', 'angle', '1.10'],
  ['transit', 'band:0', 'wave', '3.620'],
  ['connectome', 'focus:3', 'zone', '中央复合体'],
  ['attosecond', 'forward', 'delay', '750'],
  ['heliostat', 'hour=720', 'dni', '918'],
  ['electrolyzer', 'drive=41', 'h2', '82'],
  ['carbon-vault', 'year=0', 'area', '0.00'],
  ['refinery', 'feed:2', 'yield', '8'],
  ['ion-cell', 'soc=25', 'n', '60'],
  ['research-engine', 'weight=100', 'model', 'A07'],
  ['sky-city', 'hub:1', 'where', '潮汐 · BAY'],
];
const control = (page, key) => page.locator(`button[data-act="${key}"]:visible`).first();
const errors = new WeakMap();
test.use({ reducedMotion: 'reduce', viewport: { width: 1120, height: 640 } });
test.beforeEach(async ({ page }) => {
  const issues = [];
  errors.set(page, issues);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 400));
  });
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

for (const [id, command, meter, expected] of cases) {
  test(`Frontier / ${id} renders its own scene and updates its readouts`, async ({ page }) => {
    test.setTimeout(80000);
    await page.goto('/' + id + '.html');
    const root = page.locator('main');
    await expect(root).toHaveAttribute('data-renderer', 'webgl', { timeout: 45000 });
    await expect(root).toHaveAttribute('data-paused', 'true');
    await expect(page.locator('nav .view:visible')).toHaveCount(5);
    const readout = page.locator(`[data-out="${meter}"]`).first();
    await expect(readout).not.toHaveText(expected);
    if (command.includes('=')) {
      const [key, value] = command.split('=');
      await page.locator('#' + key).evaluate((el, value) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }, value);
    } else await control(page, command).click();
    await expect(readout).toHaveText(expected);
    await page.locator('nav .view').last().click();
    await expect(root).toHaveAttribute('data-view', '4');
    if (id === 'sky-city') {
      const follow = control(page, 'follow');
      await expect(follow).toHaveAttribute('aria-pressed', 'true');
      await control(page, 'hub:2').click();
      await expect(follow).toHaveAttribute('aria-pressed', 'false');
      await follow.click();
      await expect(follow).toHaveAttribute('aria-pressed', 'true');
      await expect(root).toHaveAttribute('data-view', '4');
    }
    await expect(root).not.toHaveAttribute('data-failed', /.+/);
    expect(Number(await root.getAttribute('data-draws'))).toBeGreaterThan(0);
    await expect(page.locator('main')).not.toContainText(/NaN|Infinity|undefined/);
    await expect(page.locator('.identity .emblem')).toHaveAttribute(
      'href',
      'home.html?filter=frontier',
    );
  });
}

test('Frontier filters survive direct entry, and a new preview releases the previous canvas', async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.goto('/home.html?filter=frontier');
  const cards = page.locator('.screen-card:visible');
  await expect(cards).toHaveCount(cases.length);
  expect(await cards.evaluateAll((els) => els.map((el) => el.dataset.page))).toEqual(
    cases.map(([id]) => id + '.html'),
  );
  for (const i of [0, 1]) {
    const card = cards.nth(i);
    const height = await card.evaluate((el) => el.offsetHeight);
    await card.locator('.live-toggle').click();
    await expect(page.locator('iframe')).toHaveCount(1);
    await expect(page.locator('iframe')).toHaveAttribute('src', cases[i][0] + '.html');
    await expect(page.frameLocator('iframe').locator('main')).toHaveAttribute(
      'data-renderer',
      'webgl',
      { timeout: 30000 },
    );
    // The gallery toolbar used to cover the upper-right play button on desktop
    // and the tour button on phones. Reuse the tag row without moving cards.
    expect(await card.evaluate((el) => el.offsetHeight)).toBe(height);
    for (const width of [1120, 390]) {
      await page.setViewportSize({ width, height: 720 });
      await card.scrollIntoViewIfNeeded();
      const clear = await card.evaluate((el) => {
        const box = el.querySelector('.preview-wrap').getBoundingClientRect();
        const bottom = el.getBoundingClientRect().bottom;
        return [...el.querySelectorAll('.live-toggle,.preview-enter')].every((action) => {
          const r = action.getBoundingClientRect();
          return r.top >= box.bottom && r.bottom <= bottom && r.width > 0;
        });
      });
      expect(clear).toBe(true);
    }
    await page.setViewportSize({ width: 1120, height: 640 });
  }
  await page.locator('[data-filter="all"]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await cards.count()).toBeGreaterThan(cases.length);
});

test('Frontier gallery filters and counters fit a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/home.html');
  await page.locator('[data-filter=frontier]').click();
  await expect(page.locator('#collection-count')).toHaveText('12 个作品');
  await expect(page).toHaveURL(/filter=frontier/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(
    await page.locator('[data-filter]').evaluateAll((els) =>
      els.every((el) => {
        const { left, right } = el.getBoundingClientRect();
        return left >= 0 && right <= innerWidth && el.scrollWidth <= el.clientWidth + 1;
      }),
    ),
  ).toBe(true);
});

test('Mobile instrument drawers, camera shortcuts and immersive mode work together', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/electrolyzer.html');
  const root = page.locator('main');
  await expect(root).toHaveAttribute('data-renderer', 'webgl');
  for (const name of ['L', 'R']) {
    const toggle = control(page, 'drawer:' + name);
    await toggle.click();
    await expect(root).toHaveAttribute('data-drawer', name);
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
  }
  await page.keyboard.press('3');
  await expect(root).toHaveAttribute('data-view', '2');
  await page.keyboard.press('h');
  await expect(root).toHaveAttribute('data-hide', 'true');
  await page.keyboard.press('Escape');
  await expect(root).toHaveAttribute('data-hide', 'false');
  await page.keyboard.press('ArrowLeft');
  await expect(root).toHaveAttribute('data-view', '1');
});

test('Without WebGL, all five captures remain selectable in both orientations', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return type.includes('webgl') ? null : original.call(this, type, ...options);
    };
  });
  await page.goto('/heliostat.html');
  const root = page.locator('main'),
    world = page.locator('.world');
  await expect(root).toHaveAttribute('data-renderer', 'static');
  await expect(world).toHaveCSS('background-image', /heliostat-views/);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const offsets = new Set();
    for (let view = 0; view < 5; view++) {
      await page.locator('nav .view').nth(view).click();
      await expect(root).toHaveAttribute('data-view', String(view));
      offsets.add(await world.evaluate((el) => el.style.backgroundPositionY));
    }
    expect(offsets.size).toBe(5);
  }
});

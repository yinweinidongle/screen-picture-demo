// SPDX-License-Identifier: MIT
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1140, height: 650 }, reducedMotion: 'reduce' });
const button = (page, key) => page.locator('[data-act="' + key + '"]:not(.pin)').first();
const read = (page, key) => page.locator('[data-out="' + key + '"]').first();
// Let the reduced-motion camera apply a requested change before probing its pixels.
const painted = (page) =>
  page.evaluate(
    () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))),
  );
async function boot(page, id) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 310));
  });
  const external = [];
  page.on('request', (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:'))
      external.push(r.url());
  });
  await page.goto('/' + id + '.html');
  await expect(page.locator('main')).toHaveAttribute('data-renderer', 'webgl', { timeout: 43000 });
  await expect(page.locator('.emblem')).toHaveAttribute('href', 'home.html?filter=atlas');
  await expect(page.locator('nav .view')).toHaveCount(5);
  return () => {
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  };
}

test('Manhattan links the 24-hour plot, bridge cameras, map layers and building selection', async ({
  page,
}) => {
  test.setTimeout(120000);
  const done = await boot(page, 'manhattan');
  const plot = page.locator('#flowChart');
  await plot.press('Home');
  await expect(read(page, 'time')).toHaveText('00:00');
  await plot.press('ArrowRight');
  await expect(plot).toHaveAttribute('aria-valuetext', '00:15');
  const night = await read(page, 'total').textContent();
  const box = await plot.boundingBox();
  await page.mouse.click(box.x + box.width * 0.76, box.y + box.height * 0.52);
  await expect(read(page, 'total')).not.toHaveText(night);
  await button(page, 'crossing:1').click();
  await expect(page.locator('main')).toHaveAttribute('data-view', '3');
  await button(page, 'layer:1').click();
  await expect(read(page, 'hi')).toHaveText('拥挤');
  await button(page, 'view:0').click();
  await button(page, 'labels').click();
  await expect(page.locator('.pin:visible')).toHaveCount(0);
  // Hit the actual merged mesh, not a fixed DOM hotspot.
  const tooltip = page.locator('.survey-tip');
  for (const [x, y] of [
    [565, 313],
    [524, 329],
    [612, 298],
    [487, 326],
    [603, 344],
  ]) {
    await page.mouse.move(x, y);
    await painted(page);
    if ((await tooltip.isVisible()) && (await tooltip.textContent()).startsWith('#')) break;
  }
  await expect(tooltip).toBeVisible();
  const id = (await tooltip.textContent()).split(/\s+/)[0];
  expect(id).toMatch(/^#\d+$/);
  await page.mouse.down();
  await page.mouse.up();
  await expect(read(page, 'code')).toHaveText(id);
  await button(page, 'focus').click();
  await expect(page.locator('main')).toHaveAttribute('data-view', '1');
  await expect(read(page, 'height')).toHaveText(/^\d+\.\d$/);
  await page.keyboard.press('h');
  await expect(page.locator('.focus-note')).toBeHidden();
  await expect(page.locator('nav')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('nav')).toBeVisible();
  done();
});

test('Rainier scrubs the elevation profile, measures terrain and changes relief mode', async ({
  page,
}) => {
  test.setTimeout(120000);
  const done = await boot(page, 'rainier');
  const plot = page.locator('#profile');
  await plot.press('Home');
  await expect(read(page, 'distance')).toHaveText('0.0');
  await plot.press('ArrowRight');
  await expect(plot).toHaveAttribute('aria-valuenow', '5');
  await button(page, 'view:4').click();
  await page.mouse.move(575, 322);
  await expect(page.locator('.survey-tip')).toContainText('坡度');
  await page.mouse.click(575, 322);
  await expect(read(page, 'reading')).toHaveText('地面采样');
  const initialLongitude = await read(page, 'longitude').textContent();
  await button(page, 'track').click();
  await expect(page.locator('main')).toHaveAttribute('data-view', '2');
  await button(page, 'stop:1').click();
  await expect(read(page, 'reading')).toHaveText('穆尔营地');
  await expect(read(page, 'elevation')).toHaveText(/3,0\d\d/);
  await button(page, 'mode:2').click();
  await expect(page.locator('.legend')).toBeVisible();
  await button(page, 'contours').click();
  await expect(button(page, 'contours')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#snow').press('End');
  await expect(read(page, 'snow')).toHaveText('3950');
  await button(page, 'view:3').click();
  await expect(page.locator('main')).toHaveAttribute('data-view', '3');
  await plot.press('End');
  await expect(plot).toHaveAttribute('aria-valuenow', '1000');
  await expect(page.locator('main')).toHaveAttribute('data-paused', 'true');
  await expect(page.locator('main')).not.toContainText(/NaN|Infinity|undefined/);
  await page.keyboard.press('h');
  await expect(page.locator('.profile')).toBeHidden();
  await expect(page.locator('.orientation')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.profile')).toBeVisible();
  await button(page, 'view:4').click();
  const compass = read(page, 'bearing');
  await expect(compass).toHaveText('359');
  const dragMap = async () => {
    await page.mouse.move(570, 315);
    await page.mouse.down();
    await page.mouse.move(658, 315, { steps: 3 });
    await page.mouse.up();
  };
  await dragMap();
  await expect(compass).toHaveText('024');
  await button(page, 'reset').click();
  await expect(compass).toHaveText('359');
  await button(page, 'pan').click();
  await dragMap();
  await expect(compass).toHaveText('359');
  await button(page, 'pan').click();
  await painted(page);
  await page.mouse.click(575, 322);
  await expect(read(page, 'reading')).toHaveText('地面采样');
  await expect(read(page, 'longitude')).not.toHaveText(initialLongitude);
  await button(page, 'reset').click();
  await painted(page);
  await page.mouse.click(575, 322);
  await expect(read(page, 'longitude')).toHaveText(initialLongitude);
  done();
});

test('Atlas filter lists both cards, starts a preview and releases the iframe', async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.goto('/home.html?filter=atlas');
  const cards = page.locator('.screen-card:visible');
  await expect(cards).toHaveCount(2);
  expect(await cards.evaluateAll((list) => list.map((x) => x.dataset.page))).toEqual([
    'manhattan.html',
    'rainier.html',
  ]);
  await cards.last().locator('.live-toggle').click();
  await expect(page.frameLocator('iframe').locator('main')).toHaveAttribute(
    'data-renderer',
    'webgl',
    { timeout: 36000 },
  );
  await page.locator('[data-filter="geo"]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.screen-card[data-series="atlas"]:visible')).toHaveCount(2);
  await page.locator('[data-filter="all"]').click();
  expect(await cards.count()).toBeGreaterThanOrEqual(74);
});

test('Atlas static fallback supports five views and touch drawers offline', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : original.call(this, kind, ...args);
    };
  });
  await page.setViewportSize({ width: 375, height: 812 });
  for (const id of ['manhattan', 'rainier']) {
    await page.goto('/standalone/' + id + '.html');
    await expect(page.locator('main')).toHaveAttribute('data-renderer', 'static');
    await expect(page.locator('.fallback-tag')).toBeVisible();
    await expect(button(page, 'pan')).toBeHidden();
    await expect(page.locator('.profile')).toHaveCount(id === 'rainier' ? 1 : 0);
    for (let i = 0; i < 5; i++) {
      await button(page, 'view:' + i).click();
      await expect(page.locator('main')).toHaveAttribute('data-view', String(i));
    }
    for (const side of ['L', 'R']) {
      const trigger = button(page, 'drawer:' + side);
      await trigger.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  }
});

test('A lost WebGL context clears the map probe before changing static views', async ({ page }) => {
  test.setTimeout(120000);
  for (const id of ['manhattan', 'rainier']) {
    const done = await boot(page, id);
    await button(page, 'labels').click();
    const tip = page.locator('.survey-tip');
    await page.mouse.move(575, 322);
    await expect(tip).toBeVisible();
    await page.locator('.world canvas').evaluate((canvas) => {
      const loss = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      if (loss) loss.loseContext();
      else canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    });
    await expect(page.locator('main')).toHaveAttribute('data-renderer', 'static');
    await expect(tip).toBeHidden();
    await expect(tip).toBeEmpty();
    await page.keyboard.press('2');
    await expect(page.locator('main')).toHaveAttribute('data-view', '1');
    await expect(tip).toBeHidden();
    done();
  }
});

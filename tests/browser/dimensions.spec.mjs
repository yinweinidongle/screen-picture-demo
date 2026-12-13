import { test, expect } from '@playwright/test';
const checks = [
  ['calibre', 'split=44', 'split', '44'],
  ['drone-ballet', 'cue:1', 'cue', '蝶翼绽放'],
  ['cenote', 'chain=66', 'path', '79.2'],
  ['tomogram', 'flaw:2', 'diam', '3'],
  ['murmuration', 'close=77', 'close', '77'],
  ['anamorph', 'view:2', 'lock', '0'],
  ['kinetic', 'frame=60', 'spin', '180'],
  ['photogram', 'photo:7', 'source', 'CAM 08'],
  ['crease', 'theta=0', 'percent', '100.0'],
  ['dougong', 'course:4', 'num', '04'],
  ['parallax', 'sky:1', 'distance', '548'],
  ['hyperspace', 'beta=32', 'beta', '32'],
];
test.use({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
for (const [id, action, key, expected] of checks) {
  test(
    'Dimensions / ' + id + ' renders all five views and links the control to its readout',
    async ({ page }) => {
      test.setTimeout(90000);
      const issues = [];
      page.on('pageerror', (e) => issues.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') issues.push(m.text().slice(0, 300));
      });
      await page.goto('/' + id + '.html');
      const root = page.locator('main');
      await expect(root).toHaveAttribute('data-renderer', 'webgl', { timeout: 40000 });
      const value = page.locator(`[data-out="${key}"]`).first();
      await expect(value).not.toHaveText(expected);
      if (action.includes('=')) {
        const [target, v] = action.split('=');
        await page.locator('#' + target).evaluate((el, x) => {
          el.value = x;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }, v);
      } else await page.locator(`button[data-act="${action}"]`).first().click();
      await expect(value).toHaveText(expected);
      for (let i = 0; i < 5; i++) {
        await page.locator('nav .view').nth(i).click();
        await expect(root).toHaveAttribute('data-view', String(i));
      }
      await expect(root).not.toContainText(/NaN|undefined|Infinity/);
      await expect(page.locator('.emblem')).toHaveAttribute('href', 'home.html?filter=dimensions');
      await page.setViewportSize({ width: 390, height: 844 });
      for (const side of ['L', 'R']) {
        await page.locator(`[data-act="drawer:${side}"]`).click();
        const panel = page.getByRole('dialog');
        await expect(panel).toBeVisible();
        if ((id === 'calibre' && side === 'L') || (id === 'cenote' && side === 'R')) {
          const slider = panel.locator(id === 'calibre' ? '#split' : '#chain');
          await slider.press('End');
          await expect(root).toHaveAttribute('data-view', id === 'calibre' ? '3' : '1');
          await expect(panel).toBeVisible();
          await slider.press('ArrowLeft');
          await expect(slider).toHaveValue('99');
        }
        await page.keyboard.press('Escape');
      }
      expect(issues).toEqual([]);
    },
  );
}
test('Dimensions opens as a standalone collection and also returns to the full gallery', async ({
  page,
}) => {
  await page.goto('/home.html?filter=dimensions');
  const cards = page.locator('.screen-card:visible');
  await expect(cards).toHaveCount(12);
  await expect(cards.first()).toHaveAttribute('data-page', 'calibre.html');
  await cards.first().locator('.live-toggle').click();
  await expect(page.frameLocator('iframe').locator('main')).toHaveAttribute(
    'data-renderer',
    'webgl',
  );
  await page.locator('[data-filter="all"]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await cards.count()).toBeGreaterThanOrEqual(66);
});

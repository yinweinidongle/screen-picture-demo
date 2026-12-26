// SPDX-License-Identifier: MIT
import { test, expect } from '@playwright/test';

const screens = [
  ['medusa', 'pulse=38', 'pulse', '38'],
  ['turbofan', 'throttle=100', 'thrust', '278.0'],
  ['saturn', 'band:3', 'zone', '卡西尼缝'],
  ['foiling', 'wind=4', 'ride', '0.00'],
  ['dahlia', 'palette:3', 'tone', '雾藤'],
  ['coaster', 'view:2', 'viewNo', '03'],
];
const plots = {
  medusa: ['cycle', 0, 1],
  turbofan: ['profile', 0, 1],
  saturn: ['form', 69100, 69200],
  foiling: ['rose', 28, 29],
  coaster: ['plan', 0, 1],
};
test.use({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
for (const [name, cmd, field, result] of screens) {
  test(
    'Atelier / ' + name + ' has five cameras, a linked instrument and accessible drawers',
    async ({ page }) => {
      test.setTimeout(105000);
      const errors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text().slice(0, 344));
      });
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto('/' + name + '.html');
      const main = page.locator('main');
      await expect(main).toHaveAttribute('data-renderer', 'webgl', { timeout: 44000 });
      await expect(main).toHaveAttribute('data-paused', 'true');
      await expect(page.locator('.emblem')).toHaveAttribute('href', 'home.html?filter=atelier');
      const reading = page.locator(`[data-out="${field}"]`).first();
      await expect(reading).not.toHaveText(result);
      if (cmd.includes('=')) {
        const [id, value] = cmd.split('=');
        await page.locator('#' + id).evaluate((n, v) => {
          n.value = v;
          n.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
      } else await page.locator(`button[data-act="${cmd}"]`).first().click();
      await expect(reading).toHaveText(result);
      await expect(page.locator('nav .view')).toHaveCount(5);
      for (let v = 0; v < 5; v++) {
        await page.locator('nav .view').nth(v).click();
        await expect(main).toHaveAttribute('data-view', String(v));
        await expect(main).not.toContainText(/NaN|undefined|Infinity/);
      }
      if (plots[name]) {
        const [id, zero, next] = plots[name];
        const slider = page.locator('#' + id);
        await expect(slider).toHaveRole('slider');
        await slider.press('Home');
        await expect(slider).toHaveAttribute('aria-valuenow', String(zero));
        await slider.press('ArrowRight');
        await expect(slider).toHaveAttribute('aria-valuenow', String(next));
        if (name === 'coaster')
          await expect(page.locator('#elevation')).toHaveAttribute('aria-valuenow', '1');
        await slider.press('End');
        await expect(slider).toHaveAttribute(
          'aria-valuenow',
          await slider.getAttribute('aria-valuemax'),
        );
        await expect(main).toHaveAttribute('data-view', '4');
      }
      await expect(main).toHaveAttribute('data-compact', 'false');
      await page.setViewportSize({ width: 375, height: 812 });
      await expect(main).toHaveAttribute('data-compact', 'true');
      for (const side of ['L', 'R']) {
        const trigger = page.locator(`[data-act="drawer:${side}"]`);
        await trigger.click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        if (side === 'R' && name === 'turbofan') {
          await dialog.locator('#spread').press('End');
          await expect(main).toHaveAttribute('data-split', 'true');
          await expect(main).toHaveAttribute('data-view', '0');
          await expect(dialog).toBeVisible();
        }
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
      }
      if (name === 'medusa') {
        // A drawer open at rotation must not leave the desktop controls inert.
        await page.locator('[data-act="drawer:L"]').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.setViewportSize({ width: 1280, height: 720 });
        await expect(main).toHaveAttribute('data-compact', 'false');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await page.locator('nav .view').first().click();
        await expect(main).toHaveAttribute('data-view', '0');
      }
      expect(errors).toEqual([]);
    },
  );
}
test('Atelier gallery preserves its filter and releases the live preview', async ({ page }) => {
  await page.goto('/home.html?filter=atelier');
  const cards = page.locator('.screen-card:visible');
  await expect(cards).toHaveCount(6);
  expect(await cards.evaluateAll((list) => list.map((x) => x.dataset.page))).toEqual(
    screens.map(([name]) => name + '.html'),
  );
  await cards.first().locator('.live-toggle').click();
  await expect(page.frameLocator('iframe').locator('main')).toHaveAttribute(
    'data-renderer',
    'webgl',
    { timeout: 35000 },
  );
  await page.locator('[data-filter=all]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await cards.count()).toBeGreaterThanOrEqual(72);
});

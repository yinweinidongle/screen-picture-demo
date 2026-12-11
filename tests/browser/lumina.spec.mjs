import { test, expect } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });
test('Lumina links the overview, floor plan, security feeds and landscape controls', async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300));
  });
  await page.goto('/lumina.html');
  const root = page.locator('#park');
  const action = (name) =>
    page
      .locator('[data-action="' + name + '"]:visible')
      .first()
      .click();
  const stage = page.locator('#stage');
  await expect(root).toHaveAttribute('data-renderer', 'webgl');
  await expect(stage).toHaveAttribute('data-draws', /^[1-9]/);
  expect(Number(await stage.getAttribute('data-draws'))).toBeLessThan(45);
  await expect(page.locator('#feed canvas')).toBeVisible();
  await expect(page.locator('#pins button')).toHaveCount(3);
  await action('period1');
  await expect(page.locator('.trend')).toContainText('本周');
  await action('building1');
  await expect(root).toHaveAttribute('data-tower', 'B');
  await expect(page.locator('.floor-grid button')).toHaveCount(14);
  await action('level14');
  await expect(page.locator('[data-action=higher]')).toBeDisabled();
  await action('tower2');
  await expect(root).toHaveAttribute('data-level', '8');
  await action('level1');
  await action('room2');
  await expect(page.locator('.room-title')).toContainText('C0103');
  await action('light');
  await expect(page.locator('.toggle .on')).toHaveCount(0);
  await page.keyboard.press('PageUp');
  await expect(root).toHaveAttribute('data-level', '2');
  await page.keyboard.press('PageDown');
  await action('room2');
  await expect(page.locator('.toggle .on')).toHaveCount(0);
  await action('mode0');
  await action('next');
  await action('mode2');
  await expect(page.locator('#caption')).toContainText('中央水庭');
  await action('feed3');
  await expect(page.locator('#caption')).toContainText('空中连廊');
  await action('mode3');
  await action('location2');
  await action('watering');
  await expect(page.locator('.choices .on')).toContainText('喷灌中');
  await action('mode4');
  await action('location1');
  await expect(page.locator('#caption')).toContainText('地面停车场');
  await action('day');
  await expect(root).toHaveAttribute('data-day', 'true');
  await action('hide');
  await expect(page.locator('nav')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('nav')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await action('mode0');
  await page.locator('.mobile [data-action=left]').click();
  await expect(page.locator('.overview')).toBeVisible();
  await action('mode1');
  await expect(page.locator('.left')).toBeHidden();
  await expect(page.locator('.compact-stats')).toBeVisible();
  expect(errors).toEqual([]);
});
test('Lumina switches between captured views without WebGL 2', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await page.goto('/lumina.html');
  const root = page.locator('#park');
  await expect(root).toHaveAttribute('data-renderer', 'static');
  await expect(page.locator('.fallback-info')).toBeVisible();
  const stage = page.locator('#stage');
  const start = await stage.evaluate((el) => el.style.backgroundPosition);
  await page.locator('nav [data-action=mode3]').click();
  await expect(root).toHaveAttribute('data-mode', '3');
  expect(await stage.evaluate((el) => el.style.backgroundPosition)).not.toEqual(start);
  await expect(page.locator('[data-action=watering]')).toBeDisabled();
});

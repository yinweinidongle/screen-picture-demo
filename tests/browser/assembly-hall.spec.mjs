import { test, expect } from '@playwright/test';

test('assembly telemetry and camera controls share the production time', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1080, height: 650 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/assembly-hall.html?t=7.2');
  const screen = page.locator('#assembly');
  await expect(screen).toHaveAttribute('data-renderer', 'webgl', { timeout: 90000 });
  await expect(screen).toHaveAttribute('data-playing', 'false');
  await expect(page.locator('#scene canvas')).toHaveCSS('width', '1080px');
  await expect(page.locator('#scene canvas')).toHaveCSS('height', '650px');
  const sides = await page.locator('.rail').evaluateAll((nodes) =>
    nodes.map((node) => {
      const { top, bottom } = node.getBoundingClientRect();
      return [top, bottom];
    }),
  );
  expect(sides[0]).toEqual(sides[1]);
  const seek = page.getByRole('slider');
  await seek.fill('21');
  await expect(page.locator('#travel')).toHaveText('5.22 m');
  await expect(page.locator('#coverage')).toHaveText('100.0');
  await seek.fill('0.3');
  await expect(page.locator('#coverage')).toHaveText('0.0');
  await expect(page.locator('#travel')).toHaveText('0.00 m');
  await page.locator('#arm').selectOption('5');
  await expect(screen).toHaveAttribute('data-view', 'inspection');
  await expect(page.locator('#clock')).toHaveText('0.3');
  await expect(page.locator('#joints > div')).toHaveCount(6);
  await expect(page.locator('#tcp')).toHaveText(/-?\d+\.\d+ \/ -?\d+\.\d+ \/ -?\d+\.\d+/);
  await page.locator('#orbit').click();
  await expect(page.locator('#orbit')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#orbit')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#tour').click();
  await expect(screen).toHaveAttribute('data-playing', 'true');
  await page.locator('#views button').nth(4).click();
  await expect(page.locator('#tour')).toHaveAttribute('aria-pressed', 'false');
  await expect(screen).toHaveAttribute('data-view', 'cabin');
  expect(errors).toEqual([]);
});

test('portrait fallback retains all seven camera images and both instrument groups', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args);
    };
  });
  await page.goto('/standalone/assembly-hall.html');
  const screen = page.locator('#assembly');
  await expect(screen).toHaveAttribute('data-renderer', 'fallback', { timeout: 30000 });
  await expect(page.locator('#status')).toHaveText('静帧预览');
  const images = new Set();
  for (const button of await page.locator('#views button').all()) {
    await button.click();
    const img = await page.locator('#poster').evaluate(async (el) => {
      await el.decode();
      return [el.src.slice(-100), el.naturalWidth];
    });
    expect(img[1]).toBeGreaterThan(900);
    images.add(img[0]);
  }
  expect(images.size).toBe(7);
  await page.getByRole('button', { name: '设备监测', exact: true }).click();
  await expect(page.getByRole('heading', { name: '机械臂遥测' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '漆膜覆盖' })).toBeHidden();
  await page.locator('#panels').click();
  await expect(page.locator('.rail.right')).toBeHidden();
  await expect(page.locator('#orbit')).toBeDisabled();
});

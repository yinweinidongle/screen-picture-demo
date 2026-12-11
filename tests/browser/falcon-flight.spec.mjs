import { test, expect } from '@playwright/test';

test('Falcon 9 replays a reversible WebGL flight and synchronizes the stage instruments', async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1120, height: 630 });
  await page.goto('/falcon-flight.html?debug=simulation');
  const root = page.locator('#flight'),
    sky = page.locator('#sky'),
    scrub = page.getByRole('slider');
  await expect(root).toHaveAttribute('data-renderer', 'webgl');
  await expect(root).toHaveAttribute('data-paused', 'true');
  await expect(sky.locator('canvas')).toBeVisible();
  await expect(sky).toHaveAttribute('data-draws', /^[1-9]\d*$/);
  expect(Number(await sky.getAttribute('data-draws'))).toBeLessThan(100);
  await expect(page.locator('#motors .lit')).toHaveCount(9);
  const jump = async (name) => page.getByRole('button', { name, exact: true }).click();
  await jump('级间分离');
  await expect(page.locator('#chapter')).toHaveText('级间分离');
  await expect(page.locator('#active')).toHaveText('0');
  const height = await page.locator('#height').innerText();
  await jump('再入点火');
  await expect(page.locator('#motors .lit')).toHaveCount(3);
  await expect(page.locator('#fins')).toHaveText('已展开');
  await scrub.fill('98');
  await expect(page.locator('#active')).toHaveText('1');
  await expect(page.locator('#legs')).toHaveText('展开中');
  await expect(page.locator('#height-unit')).toHaveText('m');
  await jump('箭载视角');
  await expect(root).toHaveAttribute('data-camera', 'onboard');
  await expect(page.locator('#cameras [aria-pressed=true]')).toHaveCount(1);
  await expect(scrub).toHaveValue('98');
  const box = await scrub.boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await expect(page.locator('#peek-title')).toHaveText('一级调姿');
  await expect(page.locator('#peek-data')).toContainText('km/h');
  await expect(scrub).toHaveValue('98');
  await jump('特写视角');
  await expect(page.locator('#peek')).toBeHidden();
  await expect(root).toHaveAttribute('data-camera', 'detail');
  await page.mouse.move(535, 313);
  await page.mouse.down();
  await page.mouse.move(602, 350, { steps: 3 });
  await page.mouse.up();
  await expect(root).toHaveAttribute('data-camera', 'orbit');
  await sky.dblclick({ position: { x: 555, y: 320 } });
  await expect(root).toHaveAttribute('data-camera', 'track');
  await page.keyboard.press('h');
  await expect(root).toHaveClass(/immersive/);
  await page.keyboard.press('Escape');
  await expect(root).not.toHaveClass(/immersive/);
  await jump('海上回收');
  await expect(page.locator('#speed')).toHaveText('0');
  await expect(page.locator('#active')).toHaveText('0');
  await expect(page.locator('#legs')).toHaveText('已展开');
  await scrub.fill('108');
  await expect(page.locator('#run-state')).toHaveText('回收完成');
  await jump('级间分离');
  await expect(page.locator('#height')).toHaveText(height);
  await expect(page.locator('#legs')).toHaveText('收拢');
  await page.locator('#speed-select').selectOption('4');
  await jump('从头播放');
  await expect(root).toHaveAttribute('data-paused', 'false');
  await expect(page.locator('#chapter')).toHaveText('点火升空');
  await jump('暂停');
  await expect(root).toHaveAttribute('data-paused', 'true');
  await expect(sky).not.toHaveAttribute('data-missing', 'true');
  expect(errors).toEqual([]);
});

test('Falcon 9 retains a mobile storyboard, timeline and readouts without WebGL', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...args);
    };
  });
  const loaded = page.waitForResponse((r) => r.url().includes('falcon-stills.') && r.ok());
  await page.goto('/falcon-flight.html?t=0');
  await loaded;
  await expect(page.locator('#flight')).toHaveAttribute('data-renderer', 'fallback');
  await expect(page.locator('#fallback')).toBeVisible();
  await expect(page.getByRole('button', { name: '自由环绕' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '箭载视角' })).toBeDisabled();
  const still = () =>
    page.locator('#sky').evaluate((el) => getComputedStyle(el, '::before').backgroundPosition);
  const first = await still();
  await page.getByRole('button', { name: '海上回收' }).click();
  await expect(page.locator('#chapter')).toHaveText('海上回收');
  expect(await still()).not.toBe(first);
  await expect(page.locator('#clock')).toHaveText('T+00:08:19');
  await page.getByRole('slider').fill('7.5');
  await expect(page.locator('#active')).toHaveText('9');
  expect(await still()).toBe(first);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
});

import { test, expect } from '@playwright/test';

test('solar patrol replays cone contacts, heat images and alerts on the same clock', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/solar-patrol.html');
  await expect(page.locator('#world')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#thermal-id')).toHaveText('PV / A-04');
  await expect(page.locator('#leg')).toHaveText('A 排');
  expect(Number(await page.locator('#altitude').innerText())).toBeGreaterThan(8);
  // A-02 stays selected during these samples. Count developed thermal pixels
  // before/after the same front and compare the whole image on a backward seek.
  const sample = async (time) => {
    await page.getByRole('slider').fill(String(time));
    return page.locator('#thermal').evaluate((canvas) => {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let count = 0,
        checksum = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 2] > 35) count++;
        checksum = (Math.imul(checksum, 31) + pixels[i] + 2 * pixels[i + 2]) >>> 0;
      }
      return { count, checksum };
    });
  };
  const first = await sample(2.5),
    later = await sample(2.85);
  expect(first.count).toBeGreaterThan(0);
  expect(later.count).toBeGreaterThan(first.count);
  expect(later.count).toBeLessThan(270 * 112);
  expect(await sample(2.5)).toEqual(first);
  await page.getByRole('button', { name: '场站俯瞰' }).click();
  await expect(page.getByRole('button', { name: '场站俯瞰' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: '从头巡检' }).click();
  await expect(page.locator('#count')).toHaveText('0 / 96');
  await expect(page.locator('#thermal-id')).toHaveText('等待扫描');
  await page.getByRole('button', { name: '切换播放倍速' }).click();
  await page.getByRole('button', { name: '继续巡检' }).click();
  await expect(page.locator('#count')).not.toHaveText('0 / 96');
  await page.getByRole('button', { name: '暂停巡检' }).click();
  await page.getByRole('slider').press('End');
  await expect(page.locator('#count')).toHaveText('96 / 96');
  await expect(page.locator('#state')).toHaveText('巡检已完成');
  await expect(page.locator('#leg')).toHaveText('F 排');
  await expect(page.locator('#log button')).toHaveCount(7);
  await page.locator('#log button').last().click();
  await expect(page.locator('#thermal-id')).toHaveText('PV / A-04');
  await expect(page.locator('#log button')).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#toggle')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
});

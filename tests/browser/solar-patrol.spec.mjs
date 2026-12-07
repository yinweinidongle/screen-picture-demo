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
  await expect(page.locator('#log button')).toHaveCount(7);
  await page.locator('#log button').last().click();
  await expect(page.locator('#thermal-id')).toHaveText('PV / A-04');
  await expect(page.locator('#log button')).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#toggle')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
});

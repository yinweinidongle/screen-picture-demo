import { gunzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

// Include creation of the next browser context in the software WebGL budget.
test.describe.configure({ timeout: 120000 });

test('the hoist inspection camera, automatic inspection and reference dialog work together', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/hydro-works.html');
  const dashboard = page.locator('#hydro');
  await expect(dashboard).toHaveAttribute('data-mode', 'three', { timeout: 45000 });
  await expect(dashboard).toHaveAttribute('data-view', 'overview');
  await page.getByRole('navigation').getByRole('button', { name: '启闭机' }).click();
  await expect(dashboard).toHaveAttribute('data-renderer', 'webgl', { timeout: 45000 });
  await expect(dashboard).toHaveAttribute('data-view', 'hoist');
  await page.getByRole('button', { name: '自动巡检', exact: true }).click();
  await expect(dashboard).toHaveAttribute('data-inspecting', 'true');
  await expect(page.locator('#image-status')).toContainText('启闭机');
  await page.getByRole('button', { name: '工程原型' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(dashboard).toHaveAttribute('data-inspecting', 'true');
  await page.getByRole('button', { name: '停止巡检' }).click();
  await expect(page.getByRole('button', { name: '自由观察' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('navigation').getByRole('button', { name: '枢纽全景' }).click();
  await expect(dashboard).toHaveAttribute('data-mode', 'three', { timeout: 45000 });
  await expect(dashboard).toHaveAttribute('data-view', 'overview');
  expect(errors).toEqual([]);
});

test('portrait fallback lets a paused operator set a target and resume the simulated hoist', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return String(type).includes('webgl') ? null : original.call(this, type, ...options);
    };
  });
  await page.goto('/hydro-works.html');
  const dashboard = page.locator('#hydro');
  await expect(dashboard).toHaveAttribute('data-renderer', 'fallback');
  await expect(dashboard).toHaveAttribute('data-paused', 'true');
  await expect(page.getByRole('button', { name: '自动巡检', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: '工程监测', exact: true }).click();
  await page.getByRole('button', { name: /选择 1 号闸/ }).click();
  const current = page.locator('#setting'),
    oldOpening = Number(await current.innerText());
  const discharge = page.locator('#spill'),
    oldDischarge = await discharge.innerText();
  await page.getByRole('slider', { name: '目标闸门开度' }).fill('0');
  await expect(page.locator('#target-label')).toHaveText('目标 0%');
  await expect(current).toHaveText(String(oldOpening));
  await expect(discharge).toHaveText(oldDischarge);
  await expect(page.locator('#gate-motion')).toContainText('待执行');
  await page.getByRole('button', { name: '继续推演' }).click();
  await expect.poll(async () => Number(await current.innerText())).toBeLessThan(oldOpening);
  await expect(discharge).not.toHaveText(oldDischarge);
  await expect(dashboard).toHaveAttribute('data-mode', 'fallback');
});

test('the flood plunge pool draws the two volume caches and switches to dry inflow offline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const faults = [];
  page.on('pageerror', (error) => faults.push(error.message));
  page.on('console', (msg) => {
    if (
      /shader error|validate_status false|invalid_operation|水跃体积缓存读取失败|消力池喷雾采样读取失败/i.test(
        msg.text(),
      )
    )
      faults.push(msg.text());
  });

  // Observe the public WebGL API so a silently substituted height map cannot
  // satisfy the test. Inspect each linked program once, then check blending
  // at an actual indexed draw of a program that samples a 3D texture.
  await page.addInitScript(() => {
    const decode = window.createImageBitmap;
    window.createImageBitmap = async function (...args) {
      const bitmap = await decode.apply(this, args);
      if (bitmap.width === 1920 && bitmap.height === 1280)
        console.debug('Test observed decoded spray density');
      return bitmap;
    };
    const gl = WebGL2RenderingContext.prototype;
    const bind = gl.useProgram,
      draw = gl.drawElements;
    const volumes = new WeakMap(),
      bound = new WeakMap();
    gl.useProgram = function (program) {
      bind.call(this, program);
      if (program && !volumes.has(program)) {
        const linked = this.getProgramParameter(program, this.LINK_STATUS);
        const count = linked ? this.getProgramParameter(program, this.ACTIVE_UNIFORMS) : 0;
        let volume = false;
        for (let i = 0; i < count; i++)
          if (this.getActiveUniform(program, i)?.type === this.SAMPLER_3D) volume = true;
        volumes.set(program, volume);
      }
      bound.set(this, program);
    };
    gl.drawElements = function (...args) {
      const result = draw.apply(this, args);
      if (volumes.get(bound.get(this)) && args[1] > 0 && this.isEnabled(this.BLEND)) {
        console.debug('Test observed a blended 3D-texture draw');
        gl.useProgram = bind;
        gl.drawElements = draw;
      }
      return result;
    };
  });
  function waitForVolume(prefix) {
    return page.waitForResponse(
      (response) => {
        const filename = new URL(response.url()).pathname.split('/').at(-1);
        return filename.startsWith(prefix) && filename.endsWith('.gz');
      },
      { timeout: 45000 },
    );
  }
  const [normal, flood, spray] = await Promise.all([
    waitForVolume('hydro-plunge-sdf.bin.'),
    waitForVolume('hydro-plunge-sdf-flood.bin.'),
    page.waitForResponse((r) =>
      /hydro-spray-density\.[a-f0-9]+\.png$/.test(new URL(r.url()).pathname),
    ),
    page.waitForEvent('console', {
      predicate: (msg) => msg.text() === 'Test observed a blended 3D-texture draw',
      timeout: 45000,
    }),
    page.waitForEvent('console', {
      predicate: (msg) => msg.text() === 'Test observed decoded spray density',
      timeout: 45000,
    }),
    page.goto('/hydro-works.html?view=stilling&case=flood'),
  ]);
  expect(spray.ok()).toBe(true);
  const voxels = 56 * 60 * 32;
  const clips = await Promise.all(
    [normal, flood].map(async (response) => {
      expect(response.ok()).toBe(true);
      const data = gunzipSync(await response.body());
      expect(data.length).toBe(64 * voxels);
      const first = data.subarray(0, voxels),
        last = data.subarray(63 * voxels);
      for (const frame of [first, last]) {
        expect(frame.some((v) => v < 128) && frame.some((v) => v > 128)).toBe(true);
      }
      expect(first.equals(last)).toBe(false);
      return data;
    }),
  );
  expect(clips[0].equals(clips[1])).toBe(false);

  const floodButton = page.getByRole('button', { name: '汛期来水', exact: true });
  const dryButton = page.getByRole('button', { name: '枯水来水', exact: true });
  const status = page.getByRole('status').filter({ hasText: '消力池' });
  await expect(status).toContainText('三维巡检');
  await expect(floodButton).toHaveAttribute('aria-pressed', 'true');
  const spill = page.locator('#spill');
  const discharge = async () => Number((await spill.innerText()).replaceAll(',', ''));
  const wet = await discharge();
  expect(wet).toBeGreaterThan(0);
  await context.setOffline(true);
  const minutes = async () => {
    const [hour, minute] = (await page.locator('#clock').innerText()).split(':').map(Number);
    return hour * 60 + minute;
  };
  // One simulated minute advances per second of water motion. Five ticks
  // cover the 64-frame, 18 FPS clip even when the starting minute is partial.
  const start = await minutes();
  await expect.poll(minutes, { timeout: 35000 }).toBeGreaterThanOrEqual(start + 5);
  await dryButton.click();
  await expect(dryButton).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(discharge).toBeLessThan(wet);
  const dryStart = await minutes();
  await expect.poll(minutes).toBeGreaterThan(dryStart);
  await expect(status).toContainText('三维巡检');
  expect(faults).toEqual([]);
});

test('load maps follow head, actual gate movement and paused probe selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 850 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/shader error|validate_status false|invalid_operation/i.test(m.text()))
      errors.push(m.text());
  });
  await page.goto('/hydro-works.html?view=impact&case=flood');
  const root = page.locator('#hydro');
  await expect(root).toHaveAttribute('data-analysis', 'impact', { timeout: 45000 });
  await expect(page.locator('[data-load-bay="0"]')).toHaveAttribute('aria-pressed', 'true');
  const peak = Number(await page.locator('[data-load-probe]').innerText());
  expect(peak).toBeGreaterThan(60);
  const canvas = page.locator('#workshop canvas');
  await canvas.click({ position: { x: 720, y: 446 } });
  await expect(page.locator('[data-load-bay="1"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('slider', { name: '沿测线取样' }).fill('1000');
  await expect(page.locator('[data-load-probe]')).toHaveText('0.0');
  await page.locator('[data-case=dry]').click();
  expect(Number(await page.locator('[data-load-bay="0"] b').innerText())).toBeLessThan(peak);
  await page.locator('[data-load-mode=pressure]').click();
  await expect(root).toHaveAttribute('data-analysis', 'pressure');
  await page.getByRole('button', { name: /选择 1 号闸/ }).click();
  const bottom = page.locator('[data-load-probe]');
  const initial = Number(await bottom.innerText());
  expect(initial).toBeGreaterThan(0);
  await page.getByRole('slider', { name: '目标闸门开度' }).fill('100');
  await expect(bottom).toHaveText(initial.toFixed(1));
  await page.getByRole('button', { name: '继续推演' }).click();
  await expect.poll(async () => Number(await bottom.innerText())).toBeLessThan(initial);
  await page.locator('#load-toggle').click();
  await expect(root).toHaveAttribute('data-analysis', 'off');
  await expect(root).toHaveAttribute('data-view', 'overview');
  expect(errors).toEqual([]);
});

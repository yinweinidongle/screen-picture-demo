/* SPDX-License-Identifier: MIT */
import { test, expect } from '@playwright/test';

const ids = [
  'pulse',
  'caldera',
  'singularity',
  'floe',
  'resonance',
  'optica',
  'descent',
  'span',
  'relic',
  'canopy',
  'selvedge',
  'orderflow',
];
const act = (p, cmd) => p.locator('[data-act="' + cmd + '"]:visible').first();
const value = (p, key) => p.locator('[data-out="' + key + '"]').first();
const issues = new WeakMap();
test.beforeEach(async ({ page }) => {
  const errors = [];
  issues.set(page, errors);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 560));
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
});
test.afterEach(async ({ page }) => expect(issues.get(page)).toEqual([]));
async function show(page, id) {
  await page.goto('/' + id + '.html');
  const root = page.locator('main');
  await expect(root).toHaveAttribute('data-renderer', 'webgl', { timeout: 65000 });
  await expect(root).not.toHaveAttribute('data-failed', /.+/);
  await expect(root).toHaveAttribute('data-paused', 'true');
  await expect(page.locator('nav .view')).toHaveCount(5);
  expect(Number(await root.getAttribute('data-draws'))).toBeGreaterThan(0);
  return root;
}
function sineWave() {
  // A short in-memory mono RIFF fixture, independent of codecs and external files.
  const rate = 16000,
    pcm = Buffer.alloc(rate * 2 + 44);
  pcm.write('RIFF');
  pcm.writeUInt32LE(pcm.length - 8, 4);
  pcm.write('WAVEfmt ', 8);
  pcm.writeUInt32LE(16, 16);
  pcm.writeUInt16LE(1, 20);
  pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(rate, 24);
  pcm.writeUInt32LE(2 * rate, 28);
  pcm.writeUInt16LE(2, 32);
  pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36);
  pcm.writeUInt32LE(2 * rate, 40);
  for (let i = 0; i < rate; i++)
    pcm.writeInt16LE(Math.round(3200 * Math.sin((i * Math.PI * 880) / rate)), 44 + i * 2);
  return pcm;
}
test('Resonance handles a local audio file, seat changes and the built-in score', async ({
  page,
}) => {
  test.setTimeout(105000);
  const root = await show(page, 'resonance');
  await checkPicture(page);
  const sent = [];
  page.on('request', (r) => {
    if (/^https?:/i.test(r.url())) sent.push(r.url());
  });
  await expect(value(page, 'sampling')).toHaveText('模拟频谱');
  const direct = value(page, 'direct'),
    before = await direct.textContent();
  await act(page, 'seat:0').click();
  await page.keyboard.press('ArrowRight');
  await expect(act(page, 'seat:1')).toBeFocused();
  await expect(direct).not.toHaveText(before);
  const file = '试音 A-440 Hz.wav';
  await page
    .locator('#file')
    .setInputFiles({ name: file, mimeType: 'audio/wav', buffer: sineWave() });
  await expect(value(page, 'music')).toHaveText(file);
  await expect(value(page, 'sampling')).toHaveText('实时频谱');
  await expect(root).toHaveAttribute('data-paused', 'false');
  const decay = value(page, 'tail'),
    dry = await decay.textContent();
  await act(page, 'finish:1').click();
  await expect(decay).not.toHaveText(dry);
  await act(page, 'audio').click();
  await expect(value(page, 'sampling')).toHaveText('模拟频谱');
  await act(page, 'piano').click();
  await expect(value(page, 'music')).toContainText('练习曲');
  await expect(value(page, 'sampling')).toHaveText('实时频谱');
  await act(page, 'play').click();
  await expect(value(page, 'sampling')).toHaveText('模拟频谱');
  expect(sent).toEqual([]);
});
// Several views are full-screen fragment shaders. A triangle count alone cannot
// distinguish a rendered star field from an empty quad. Inspect the centre crop.
async function checkPicture(page) {
  const pixels = await page.screenshot({ clip: { x: 292, y: 100, width: 696, height: 512 } });
  const range = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, 64, 48);
    const rgba = ctx.getImageData(0, 0, 64, 48).data;
    const values = [];
    for (let i = 0; i < rgba.length; i += 4) values.push((rgba[i] + rgba[i + 1] + rgba[i + 2]) / 3);
    values.sort((a, b) => a - b);
    return values.at(-32) - values[32];
  }, pixels.toString('base64'));
  expect(range).toBeGreaterThan(14);
}

async function setRange(page, key, v) {
  await page.locator('#' + key).evaluate((el, n) => {
    el.value = String(n);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
}
const pressed = (locator) => expect(locator).toHaveAttribute('aria-pressed', 'true');
const view = (root, i) => expect(root).toHaveAttribute('data-view', String(i));

test('Prism gallery URL, original filters and embedded preview work together', async ({ page }) => {
  test.setTimeout(105000);
  await page.setViewportSize({ width: 320, height: 710 });
  await page.goto('/home.html?filter=prism');
  const cards = page.locator('.screen-card:visible');
  expect(await cards.evaluateAll((nodes) => nodes.map((n) => n.dataset.page))).toEqual(
    ids.map((id) => id + '.html'),
  );
  await expect(page.locator('#collection-count')).toContainText('12');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 1440, height: 900 });
  await cards.first().locator('.live-toggle').click();
  await expect(cards.first().frameLocator('iframe').locator('main')).toHaveAttribute(
    'data-renderer',
    'webgl',
    { timeout: 65000 },
  );
  await page.locator('[data-filter="voyage"]').click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.locator('.screen-card[data-series=prism]:visible')).toHaveCount(0);
  await page.locator('[data-filter=all]').click();
  await expect(page).toHaveURL(/home\.html$/);
  await expect(page.locator('.screen-card[hidden]')).toHaveCount(0);
});

test('A slow preview stays open and an invalid response can be retried', async ({ page }) => {
  test.setTimeout(90000);
  await page.clock.install();
  const { promise: pending, resolve: resume } = Promise.withResolvers();
  await page.route(
    '**/descent.html',
    async (route) => {
      await pending;
      await route.fulfill({ contentType: 'text/html', body: '<p>Unavailable</p>' });
    },
    { times: 1 },
  );
  await page.goto('/home.html?filter=prism');
  const card = page.locator('[data-page="descent.html"]');
  const toggle = card.locator('.live-toggle');
  try {
    await toggle.click();
    await page.clock.fastForward(21000);
    await expect(card.locator('iframe')).toHaveCount(1);
    await expect(card.locator('[role=status]')).toContainText('加载较慢');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  } finally {
    resume();
  }
  await expect(toggle).toContainText('点击重试');
  await expect(card.locator('iframe')).toHaveCount(0);
  await toggle.click();
  await expect(card).not.toHaveClass(/loading/, { timeout: 65000 });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

test('A rendered preview is visible while a nonessential image is still loading', async ({
  page,
}) => {
  test.setTimeout(90000);
  const { promise: pending, resolve: resume } = Promise.withResolvers();
  await page.route('**/pending-thumbnail.png', async (route) => {
    await pending;
    await route.fulfill({ status: 204 });
  });
  await page.route('**/pulse.html', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      '</body>',
      '<img hidden alt="" src="pending-thumbnail.png"></body>',
    );
    await route.fulfill({ response, body });
  });
  await page.goto('/home.html?filter=prism');
  const card = page.locator('[data-page="pulse.html"]');
  const preview = card.frameLocator('iframe').locator('main');
  try {
    await card.locator('.live-toggle').click();
    await expect(preview).toHaveAttribute('data-renderer', 'webgl', { timeout: 65000 });
    await expect(card).not.toHaveClass(/loading/, { timeout: 3000 });
    expect(await preview.evaluate((el) => el.ownerDocument.readyState)).toBe('interactive');
  } finally {
    resume();
  }
  await expect.poll(() => preview.evaluate((el) => el.ownerDocument.readyState)).toBe('complete');
  await expect(card.locator('.live-toggle')).toHaveAttribute('aria-pressed', 'true');
});

test('Prism controls stay reachable across screen sizes with WebGL unavailable', async ({
  page,
}) => {
  test.setTimeout(155000);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...args);
    };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const layouts = new Set();
  for (const id of ids)
    await test.step(id, async () => {
      await page.goto('/standalone/' + id + '.html');
      const root = page.locator('main');
      await expect(root).toHaveAttribute('data-renderer', 'static');
      await expect(page.locator('.fallback-tag')).toBeVisible();
      if (id === 'singularity') {
        await expect(value(page, 'radius')).toHaveText('34.1');
        await expect(value(page, 'elev')).toHaveText('6.6');
      }
      await page.evaluate(() => document.fonts.ready);
      const nav = page.locator('nav .view'),
        positions = new Set();
      await expect(nav).toHaveCount(5);
      for (let i = 0; i < 5; i++) {
        await nav.nth(i).click();
        await view(root, i);
        await pressed(nav.nth(i));
        positions.add(await page.locator('.world').evaluate((e) => e.style.backgroundPosition));
      }
      expect(positions.size).toBe(5);
      for (const side of ['L', 'R']) {
        const trigger = act(page, 'drawer:' + side);
        await trigger.click();
        const panel = page.getByRole('dialog');
        await expect(panel).toHaveAttribute('aria-modal', 'true');
        await expect(panel.locator('.dismiss')).toBeFocused();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        if (side === 'L') await page.keyboard.press('Escape');
        else await panel.locator('.dismiss').click();
        await expect(trigger).toBeFocused();
        await expect(panel).toHaveCount(0);
      }
      await nav.first().click();
      for (const [width, height] of [
        [320, 568],
        [568, 320],
        [600, 800],
        [768, 1024],
        [800, 600],
        [844, 390],
        [1280, 720],
      ]) {
        await page.setViewportSize({ width, height });
        await expect(root).toHaveAttribute('data-compact', String(width < 1021));
        const misses = await page.evaluate(async () => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          return Array.from(
            document.querySelectorAll(
              'nav button,.float-tools button,.compact-only button,.compact-only:is(button)',
            ),
          )
            .filter((el) => {
              if (!el.offsetWidth || !el.offsetHeight || el.disabled) return false;
              const r = el.getBoundingClientRect();
              return (
                r.left < -0.5 ||
                r.top < -0.5 ||
                r.right > innerWidth + 0.5 ||
                r.bottom > innerHeight + 0.5 ||
                !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
              );
            })
            .map((el) => el.dataset.act);
        });
        expect(misses, id + ' ' + width).toEqual([]);
      }
      // Detect a regression to identical nav placement or a common stacked panel layout.
      const layout = await page.locator('nav .view,aside').evaluateAll((nodes) =>
        nodes.flatMap((el) => {
          const r = el.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height].map((n) => Math.round(n / 32));
        }),
      );
      layouts.add(layout.join(','));
      await page.setViewportSize({ width: 390, height: 844 });
    });
  expect(layouts.size).toBe(ids.length);
});

const scenarios = {
  async pulse(p, r) {
    await act(p, 'phase:1').click();
    await expect(value(p, 'phase')).toHaveText('等容收缩');
    await setRange(p, 'bpm', 90);
    await expect(value(p, 'output')).toHaveText('6.30');
    await expect(value(p, 'phase')).toHaveText('等容收缩');
    await act(p, 'phase:2').click();
    await expect(value(p, 'phase')).toHaveText('心室射血');
    await p.locator('nav .view').nth(1).click();
    await view(r, 1);
    await expect(value(p, 'focus')).toHaveText('四腔结构');
  },
  async caldera(p, r) {
    await act(p, 'chapter:0').click();
    await expect(value(p, 'period')).toHaveText('蓄积');
    await setRange(p, 'moment', 36);
    await expect(value(p, 'period')).toHaveText('强喷发');
    await p.locator('nav .view').nth(3).click();
    await expect(r).toHaveAttribute('data-heat', 'true');
  },
  async singularity(p, r) {
    await setRange(p, 'impact', 2);
    await view(r, 4);
    await expect(value(p, 'state')).toHaveText('被捕获');
    await setRange(p, 'impact', 4.2);
    await expect(value(p, 'state')).toHaveText('偏折后逃逸');
    await act(p, 'lens').click();
    await expect(value(p, 'state')).toHaveText('直线通过');
    await act(p, 'band:1').click();
    await view(r, 0);
  },
  async floe(p, r) {
    await act(p, 'next').click();
    await view(r, 1);
    await expect(value(p, 'station')).toHaveText('P08');
    await setRange(p, 'phase', 13);
    await view(r, 2);
    await expect(value(p, 'status')).toHaveText('触水涌浪');
    await setRange(p, 'probe', 18);
    await view(r, 1);
    await expect(value(p, 'thk')).toHaveText('9.1');
  },
  async optica(p, r) {
    await act(p, 'f:7').click();
    await expect(value(p, 'apertureStop')).toHaveText('ƒ / 16');
    await expect(value(p, 'accepted')).toHaveText('3');
    await setRange(p, 'split', 80);
    await view(r, 1);
    await setRange(p, 'tilt', -3);
    await view(r, 3);
    await expect(r).toHaveAttribute('data-ray', 'true');
  },
  async descent(p, r) {
    for (const [i, d] of [104, 208, 324, 440, 552].entries()) {
      const row = act(p, 'lap:' + i);
      await row.click();
      await pressed(row);
      await expect(value(p, 'meters')).toHaveText(String(d));
    }
    await expect(value(p, 'lap')).toHaveText('FINISH');
    await act(p, 'ghost').click();
    await expect(r).toHaveAttribute('data-ghost', 'true');
  },
  async span(p, r) {
    await act(p, 'mode:1').click();
    await view(r, 4);
    await expect(value(p, 'freq')).toHaveText('0.232');
    await setRange(p, 'sensor', 360);
    await expect(value(p, 'no')).toHaveText('11');
    const night = act(p, 'night');
    await night.click();
    await pressed(night);
  },
  async relic(p, r) {
    await p.locator('nav .view').nth(2).click();
    await act(p, 'mend').click();
    await expect(value(p, 'count')).toHaveText('31');
    await act(p, 'broken').click();
    await expect(value(p, 'count')).toHaveText('25');
    await act(p, 'piece:7').focus();
    await p.keyboard.press('Enter');
    await expect(value(p, 'count')).toHaveText('26');
    await act(p, 'micro').click();
    await view(r, 3);
  },
  async canopy(p, r) {
    await act(p, 'season:2').click();
    const lux = value(p, 'lux'),
      clear = Number(await lux.textContent());
    await act(p, 'weather:1').click();
    await expect.poll(async () => Number(await lux.textContent())).toBeLessThan(clear);
    await p.locator('nav .view').nth(4).click();
    await view(r, 4);
    await expect(value(p, 'hourly')).toHaveText('20:30');
    await pressed(act(p, 'season:1'));
  },
  async selvedge(p, r) {
    await p.mouse.move(650, 426);
    await p.mouse.down();
    await p.mouse.move(580, 335);
    await expect(value(p, 'grip')).toHaveText('拖动中');
    await p.mouse.up();
    await expect(value(p, 'grip')).toHaveText('拖动布面，松手回落');
    for (const cmd of ['fabric:1', 'pin:2', 'weave:1']) {
      const item = act(p, cmd);
      await item.click();
      await pressed(item);
    }
    await expect(value(p, 'texture')).toHaveText('斜纹');
    await p.locator('nav .view').nth(3).click();
    await view(r, 3);
    await expect(value(p, 'grip')).toContainText('交织微距');
  },
  async orderflow(p) {
    await act(p, 'rank:3').click();
    await expect(value(p, 'label')).toContainText('买 3');
    await act(p, 'skip:-1').click();
    await expect(value(p, 'label')).toContainText('逐笔撮合');
    await setRange(p, 'position', 0);
    await expect(value(p, 'vol')).toHaveText('0');
    await expect(act(p, 'print:0')).toBeDisabled();
    await expect(act(p, 'skip:-1')).toBeDisabled();
    await act(p, 'skip:1').click();
    await expect(act(p, 'print:0')).toBeEnabled();
    const first = await value(p, 'sequence').textContent();
    await act(p, 'skip:1').click();
    await expect(value(p, 'sequence')).not.toHaveText(first);
    await act(p, 'skip:-1').click();
    await expect(value(p, 'sequence')).toHaveText(first);
  },
};
for (const [id, exercise] of Object.entries(scenarios))
  test(id + ' synchronizes its panels, camera and scene controls', async ({ page }) => {
    test.setTimeout(115000);
    const root = await show(page, id);
    await exercise(page, root);
    await page.locator('.world').focus();
    await page.keyboard.press('2');
    await view(root, 1);
    await page.keyboard.press('h');
    await expect(root).toHaveAttribute('data-hide', 'true');
    await checkPicture(page);
    await page.keyboard.press('Escape');
    await expect(root).toHaveAttribute('data-hide', 'false');
    await expect(root).not.toHaveAttribute('data-failed', /.+/);
    expect(Number(await root.getAttribute('data-triangles'))).toBeGreaterThan(0);
    await expect(page.locator('main')).not.toContainText(/NaN|undefined|Infinity/);
  });
test.describe('Touch charts', () => {
  test.use({ hasTouch: true });
  test('Compact charts seek the scene without opening a panel or orbiting the camera', async ({
    page,
  }) => {
    test.setTimeout(150000);
    await page.setViewportSize({ width: 390, height: 844 });
    const root = await show(page, 'floe');
    const tap = async (selector, fraction) => {
      const el = page.locator(selector);
      await expect(el).toBeVisible();
      const box = await el.boundingBox();
      await page.touchscreen.tap(box.x + fraction * box.width, box.y + box.height * 0.5);
      await expect(root).toHaveAttribute('data-drawer', '');
    };
    await tap('#section-ice', 0.5);
    await expect(value(page, 'station')).toHaveText('P10');
    await expect(value(page, 'thk')).toHaveText('38.1');
    await view(root, 1);
    await page.setViewportSize({ width: 844, height: 390 });
    await tap('#section-ice', 0.99);
    await expect(value(page, 'station')).toHaveText('P19');
    await expect(page.locator('#probe')).toHaveValue('18');
    // The rightmost probe can reach the survey ruler in landscape.
    // Every remaining marker must be reachable, as well as the readout.
    const covered = await page.locator('.pin:visible').evaluateAll((pins) =>
      pins.some((el) => {
        const box = el.getBoundingClientRect();
        return !el.contains(
          document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
        );
      }),
    );
    expect(covered).toBe(false);
    await page.locator('.report [data-act="next"]').tap();
    await expect(value(page, 'station')).toHaveText('P01');
    await show(page, 'caldera');
    await tap('#quake', 0.18);
    await expect(value(page, 'period')).toHaveText('初喷');
    await expect(root).toHaveAttribute('data-paused', 'true');
    await show(page, 'orderflow');
    await tap('#quotes', 0.3);
    await expect
      .poll(async () => Number(await page.locator('#position').inputValue()))
      .toBeGreaterThan(410);
    await expect
      .poll(async () => Number(await page.locator('#position').inputValue()))
      .toBeLessThan(450);
    await expect(root).toHaveAttribute('data-paused', 'true');
  });
});

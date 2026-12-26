// SPDX-License-Identifier: MIT
// Real pointer gestures on the existing globe and province map. Capture the
// dashboards at desktop scale before the gallery adds its bilingual footer.
import assert from 'node:assert/strict';

export async function captureMap(browser, id, frames) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    offline: true,
  });
  const errors = [],
    recording = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 220));
  });
  const grab = async () => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    recording.push((await page.screenshot({ type: 'jpeg', quality: 95 })).toString('base64'));
  };
  try {
    await page.goto(new URL('../dist/standalone/' + id + '.html', import.meta.url).href);
    await page.evaluate(() => document.fonts.ready);
    if (id === 'earth-link') {
      await page.waitForSelector(
        '#earth-surface:is([data-renderer=webgl2],[data-renderer=webgpu])',
      );
      const box = await page.locator('#relay-earth').boundingBox();
      const x = box.x + box.width * 0.5,
        y = box.y + box.height * 0.5;
      const coords = new Set();
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 0; i < frames; i++) {
        const t = (2 * Math.PI * i) / frames;
        await page.mouse.move(
          x + Math.sin(t) * box.height * 0.49,
          y + (Math.cos(t) - 1) * box.height * 0.062,
        );
        await grab();
        coords.add(await page.locator('#view-center').textContent());
      }
      await page.mouse.up();
      assert.ok(coords.size > frames * 0.67, 'Globe did not rotate');
    } else {
      await page.waitForSelector('.province');
      const regions = [
        '四川省',
        '青海省',
        '新疆维吾尔自治区',
        '内蒙古自治区',
        '黑龙江省',
        '山东省',
        '湖北省',
        '贵州省',
      ];
      const route = await page.evaluate(
        (names) =>
          names.map((name) => {
            const shape = document.querySelector('[aria-label="查看' + name + '巡检数据"]');
            const r = shape.getBoundingClientRect();
            let best = null;
            for (let i = 1; i < 26; i++)
              for (let j = 1; j < 26; j++) {
                const dx = i / 26 - 0.5,
                  dy = j / 26 - 0.5;
                const d = dx * dx + dy * dy;
                if (best && d >= best.d) continue;
                const x = r.left + r.width * (0.5 + dx),
                  y = r.top + r.height * (0.5 + dy);
                if (document.elementFromPoint(x, y) === shape) best = { x, y, d };
              }
            if (!best) throw new Error('Unreachable map feature ' + name);
            return best;
          }),
        regions,
      );
      const visited = new Set();
      for (let frame = 0; frame < frames; frame++) {
        const at = (frame * route.length) / frames,
          i = Math.floor(at);
        const a = route[i],
          b = route[(i + 1) % route.length];
        const t = Math.max(0, (at - i - 0.43) / 0.57);
        const u = t * t * (3 - 2 * t);
        await page.mouse.move(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u);
        await grab();
        const tip = page.locator('#tooltip');
        if (await tip.isVisible()) visited.add(await tip.locator('strong').textContent());
      }
      assert.equal(await page.locator('#modal-backdrop.open').count(), 0);
      for (const region of regions) assert.ok(visited.has(region), 'Missing hover ' + region);
    }
    assert.deepEqual(errors, []);
    return recording;
  } finally {
    await page.close();
  }
}

// SPDX-License-Identifier: MIT
// The README and Pages link previews use the same camera captures at two crops.
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const manifest = new URL('docs/media/capture-manifest.json', root);
const captures = JSON.parse(await readFile(manifest, 'utf8'));
const screens = JSON.parse(await readFile(new URL('config/screens.json', root), 'utf8'));
const shots = [
  'wind',
  'calibre',
  'wangshu-station',
  'falcon-flight',
  'singularity',
  'earth-link',
  'drone-ballet',
  'tideport',
  'aero-lab',
  'lumina',
  'ion-cell',
  'solar-patrol',
  'assembly-hall',
  'hyperspace',
  'wafer-fab',
];
const imgs = {};
for (const id of shots) {
  const { preview } = screens.find((screen) => screen.id === id);
  imgs[id] =
    'data:image/webp;base64,' + (await readFile(new URL(preview, root))).toString('base64');
}
const browser = await chromium.launch({ channel: 'chromium' });
try {
  const page = await browser.newPage();
  const base = String.raw`
  *{box-sizing:border-box}body{margin:0;color:white;font-family:'Segoe UI',Arial,sans-serif;background:#080f1b;overflow:hidden}
  .art{position:absolute;inset:0;overflow:hidden}
  .intro{position:absolute;left:70px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:flex-start}
  .over{display:flex;gap:20px;align-items:center;color:#98ebe6;font:600 19px/1.2 Consolas,monospace;letter-spacing:.15em}
  .mark{display:flex;align-items:center;gap:5px;transform:skew(-17deg);height:36px;margin-left:5px}
  .mark i{display:block;background:#89e7de;width:7px;height:24px}
  .mark i:nth-child(2){height:36px}.mark i:nth-child(3){height:28px}
  h1{margin:25px 0 18px -4px;font:800 109px/.98 'Segoe UI',Arial,sans-serif;letter-spacing:.004em}
  h1 span{font-weight:300;color:#9df2e8;font-size:111px;display:inline-block;transform:translate(0,-4px);margin:0 19px}
  p{margin:0;padding-top:8px;color:#dee8fa;font-size:32px;font-weight:400;letter-spacing:-.02em}
  .fade{position:absolute;inset:0;background:linear-gradient(90deg,#07111d 4%,#08121eee 21%,#08121ef5 32%,#08121e00 58%)}
  .tiles{position:absolute;top:-200px;left:590px;display:grid;grid-template-columns:repeat(3,420px);gap:20px;transform:perspective(2300px) rotateY(-19deg) rotateZ(-10deg) rotateX(7deg);transform-origin:40% 49%}
  .tiles img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid #e9eeff48;
     border-radius:12px;box-shadow:0 20px 34px #000b,0 2px 0px 1px #3a4657}
`;
  const title =
    '<section class="intro"><div class="over"><div class="mark"><i></i><i></i><i></i></div>THREE.JS　/　WEBGL　/　D3</div><h1>VIZ<span>/</span>LAB</h1><p>' +
    screens.length +
    ' interactive 3D dashboards</p></section>';
  const art =
    '<div class="tiles">' +
    shots.map((n) => '<img src="' + imgs[n] + '">').join('') +
    '</div><div class="fade"></div>';
  for (const [id, width, height, css] of [
    ['cover', 1440, 520, ''],
    [
      'social',
      1280,
      640,
      '.tiles{left:540px;top:-127px;grid-template-columns:repeat(3,380px)}.intro{left:60px;transform:translateY(-50%) scale(.92);transform-origin:left}',
    ],
  ]) {
    await page.setViewportSize({ width, height });
    await page.setContent(
      '<style>' + base + css + '</style><div class="art">' + art + title + '</div>',
    );
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    const name = 'gallery/' + id + '.jpg';
    const image = await page.screenshot({
      path: fileURLToPath(new URL('docs/media/' + name, root)),
      quality: 93,
    });
    captures.files[name] = createHash('sha256').update(image).digest('hex');
  }
} finally {
  await browser.close();
}

await writeFile(manifest, JSON.stringify(captures, null, 2) + '\n');

// SPDX-License-Identifier: MIT
// Render the README reel from offline scenes and the cards from recorded interactions.
import { chromium } from 'playwright';
import { animatedWebP } from './webp-frames.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { captureMap } from './replay-maps.mjs';
import { installClock } from './replay-clock.mjs';

const root = new URL('../', import.meta.url);
const media = new URL('docs/media/', root);
const manifest = new URL('capture-manifest.json', media);
const captures = JSON.parse(await readFile(manifest, 'utf8'));
const count = JSON.parse(await readFile(new URL('config/screens.json', root), 'utf8')).length;

// Source, caption and fraction of the original recording to play.
const cardUpdateHeight = 272; // next 16-pixel block below the 261px scene
const cards = [
  ['falcon-flight', '火箭发射与回收', 'FALCON FLIGHT', 1],
  ['singularity', '黑洞引力透镜', 'BLACK HOLE', 0.76],
  ['aero-lab', '超跑风洞', 'WIND TUNNEL', 0.56],
  ['calibre', '机械腕表拆解', 'WATCH MOVEMENT', 1],
  ['lumina', '智慧楼宇', 'SMART BUILDING', 1],
  ['assembly-hall', '汽车总装线', 'ASSEMBLY LINE', 0.58],
  ['wind', '风机爆炸图', 'WIND TURBINE', 1],
  ['solar-patrol', '光伏无人机巡检', 'SOLAR PATROL', 1],
  ['cyclone', '台风追踪', 'STORM ATLAS', 1],
  ['tideport', '自动化码头', 'CONTAINER PORT', 1],
  ['blue-abyss', '深海科考', 'DEEP OCEAN', 0.86],
  ['sky-city', '立体城市交通', 'SKY CITY', 1],
  ['manhattan', '曼哈顿交通孪生', 'MANHATTAN', 1, 'M1'],
  ['rainier', '雷尼尔山地巡护', 'RAINIER', 1, 'M2'],
  ['earth-link', '全球链路监测', 'EARTH LINK', 1, 'M3'],
  ['inspection', '智能巡检调度', 'AI OPERATIONS', 1, 'M4'],
  ['medusa', '水母观测舱', 'MEDUSA', 1, 'A1'],
  ['turbofan', '涡扇发动机', 'TURBOFAN', 1, 'A2'],
  ['saturn', '土星环观测', 'SATURN', 1, 'A3'],
  ['foiling', '水翼帆船', 'HYDROFOIL', 1, 'A4'],
  ['dahlia', '大丽花图谱', 'DAHLIA', 1, 'A5'],
  ['coaster', '过山车动力学', 'ROLLER COASTER', 1, 'A6'],
];
const scenes = [
  ['drone-ballet', 'DRONE BALLET', 3.3, 0.22],
  ['singularity', 'BLACK HOLE', 0.6, 0.1],
  ['calibre', 'WATCH MOVEMENT', 0.6, 0.1],
];

async function film(browser, [id, , lead, step]) {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    offline: true,
    reducedMotion: 'no-preference',
  });
  try {
    await page.addInitScript(installClock);
    await page.goto(new URL('dist/standalone/' + id + '.html', root).href);
    const tick = (action, seconds) =>
      page.evaluate((arg) => window.replay(arg), { action, seconds });
    await tick('', 0.06);
    assert.equal(await page.locator('main').getAttribute('data-renderer'), 'webgl');
    await tick('hide', lead);
    await page.addStyleTag({ content: '.exit { display: none !important; }' });
    const frames = [];
    for (let i = 0; i < 36; i++) {
      const action =
        id === 'calibre' && i === 7 ? 'view:3' : id === 'singularity' && i === 14 ? 'view:1' : '';
      await tick(action, step);
      frames.push((await page.screenshot({ type: 'jpeg', quality: 97 })).toString('base64'));
    }
    return frames;
  } finally {
    await page.close();
  }
}

// Canvas is used as a title compositor. Frame data comes only from the real renders.
function makeCover({ shots, count }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1120;
  canvas.height = 432;
  const ctx = canvas.getContext('2d');
  const frame = new Image();
  const next = new Image();
  const draw = async (image, source, alpha) => {
    image.src = 'data:image/jpeg;base64,' + source;
    await image.decode();
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, 300, -26, 860, 484);
    ctx.globalAlpha = 1;
  };
  function label(x, y, text, font, color, tracking = 0) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.letterSpacing = tracking + 'px';
    ctx.fillText(text, x, y);
  }
  return async (index, quality) => {
    const i = Math.floor(index / 32);
    const t = index % 32;
    const [name, frames] = shots[i];
    ctx.fillStyle = '#080f1e';
    ctx.fillRect(0, 0, 1120, 432);
    await draw(frame, frames[t + 4], 1);
    if (t >= 28) await draw(next, shots[(i + 1) % shots.length][1][t - 28], (t - 27) / 5);
    const fade = ctx.createLinearGradient(0, 0, 622, 0);
    for (const [at, tone] of [
      [0, '#080f1e'],
      [0.5, '#080f1e'],
      [0.61, '#080f1ef7'],
      [0.75, '#080f1ec4'],
      [1, '#080f1e00'],
    ])
      fade.addColorStop(at, tone);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 1120, 432);
    const mint = '#96f3e3';
    ctx.save();
    ctx.translate(57, 84);
    ctx.transform(1, 0, -0.3, 1, 0, 0);
    ctx.fillStyle = mint;
    [20, 30, 24].forEach((height, j) => ctx.fillRect(j * 10, -height / 2, 6, height));
    ctx.restore();
    label(100, 90, 'THREE.JS   /   WEBGL   /   D3', 'bold 17px Consolas,monospace', mint, 1.4);
    label(49, 202, 'VIZ', '900 90px "Segoe UI",sans-serif', '#f7fbff');
    label(216, 201, '/', '300 90px "Segoe UI",sans-serif', mint);
    label(267, 202, 'LAB', '900 90px "Segoe UI",sans-serif', '#f7fbff');
    label(54, 256, count + ' interactive 3D dashboards', '26px "Segoe UI",sans-serif', '#d5e5f5');
    label(54, 356, '0' + (i + 1), 'bold 16px Consolas,monospace', mint);
    for (let j = 0; j < shots.length; j++) {
      ctx.fillStyle = j === i ? mint : '#36485b';
      ctx.fillRect(87 + j * 42, 350, 35, 3);
    }
    label(230, 356, name, 'bold 16px Consolas,monospace', '#d6e9f3', 1.5);
    return (quality ? canvas.toDataURL('image/webp', quality) : canvas.toDataURL()).split(',')[1];
  };
}

async function makeCard({ data, type, caption, english, fraction, number, frames, code }) {
  const live = Array.isArray(data);
  const decoder = live
    ? null
    : new ImageDecoder({
        type,
        data: Uint8Array.from(atob(data), (x) => x.charCodeAt(0)),
      });
  if (decoder) await decoder.tracks.ready;
  const length = live ? data.length : decoder.tracks.selectedTrack.frameCount;
  const canvas = document.createElement('canvas');
  canvas.width = 464;
  canvas.height = 316;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const color = code
    ? code[0] === 'M'
      ? '#81eddf'
      : '#ffb899'
    : ['#c2aeff', '#8ceadb', '#8acdff'][Math.floor((number - 1) / 4)];
  ctx.fillStyle = '#101c2a';
  ctx.beginPath();
  ctx.roundRect(0, 0, 464, 316, 12);
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = color;
  ctx.font = 'bold 16px Consolas,monospace';
  ctx.fillText(code ?? String(number).padStart(2, '0'), 16, 295);
  ctx.fillRect(47, 282, 2, 14);
  ctx.fillStyle = '#ecf6fc';
  ctx.font = 'bold 18px "Microsoft YaHei",sans-serif';
  ctx.fillText(caption, 63, 296);
  ctx.fillStyle = '#a2b7cb';
  ctx.font = 'bold 13px Consolas,monospace';
  ctx.textAlign = 'right';
  ctx.letterSpacing = '1px';
  ctx.fillText(english, 401, 294);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(428, 295);
  ctx.lineTo(440, 283);
  ctx.moveTo(429, 283);
  ctx.lineTo(440, 283);
  ctx.lineTo(440, 294);
  ctx.stroke();
  // After the first frame Chromium only needs the moving part of the card.
  // FFmpeg gets complete PNGs and chooses its own frame rectangles.
  const patch = document.createElement('canvas');
  patch.width = canvas.width;
  const copy = patch.getContext('2d');
  copy.globalCompositeOperation = 'copy';
  return async (index, quality, updateHeight) => {
    const frameIndex = Math.round((index * (length - 1) * fraction) / (frames - 1));
    if (live) {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + data[frameIndex];
      await image.decode();
      ctx.drawImage(image, 0, 0, 464, 261);
    } else {
      const { image } = await decoder.decode({ frameIndex });
      ctx.drawImage(image, 0, 0, 464, 261);
      image.close();
      if (index === frames - 1) decoder.close();
    }
    if (index > 0 && updateHeight) {
      if (patch.height !== updateHeight) {
        patch.height = updateHeight;
        copy.globalCompositeOperation = 'copy';
      }
      copy.drawImage(canvas, 0, 0);
      return patch.toDataURL('image/webp', quality).split(',')[1];
    }
    return (quality ? canvas.toDataURL('image/webp', quality) : canvas.toDataURL()).split(',')[1];
  };
}

const hasWebPEncoder = /\blibwebp_anim\b/.test(
  spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || '',
);
async function encodeFFmpeg(render, frames, fps, quality) {
  const ff = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-framerate',
      String(fps),
      '-f',
      'image2pipe',
      '-c:v',
      'png',
      '-i',
      'pipe:0',
      '-c:v',
      'libwebp_anim',
      '-quality',
      String(quality),
      '-compression_level',
      '5',
      '-loop',
      '0',
      '-f',
      'webp',
      'pipe:1',
    ],
    { stdio: ['pipe', 'pipe', 'inherit'] },
  );
  const chunks = [];
  ff.stdout.on('data', (b) => chunks.push(b));
  const done = once(ff, 'close');
  try {
    for (let i = 0; i < frames; i++) {
      const bytes = Buffer.from(await render.evaluate((fn, n) => fn(n), i), 'base64');
      if (!ff.stdin.write(bytes)) await once(ff.stdin, 'drain');
    }
  } finally {
    ff.stdin.end();
    await render.dispose();
  }
  assert.equal((await done)[0], 0, 'WebP encoding failed');
  return Buffer.concat(chunks);
}

async function encodeChromium(render, frames, fps, quality, updateHeight) {
  const shots = [];
  try {
    for (let i = 0; i < frames; i++) {
      const data = await render.evaluate(
        (fn, args) => fn(...args),
        [i, quality / 100, updateHeight],
      );
      shots.push(Buffer.from(data, 'base64'));
    }
    return animatedWebP(shots, fps, updateHeight);
  } finally {
    await render.dispose();
  }
}

async function encode(page, render, id, frames, fps, quality) {
  const bytes = await (hasWebPEncoder ? encodeFFmpeg : encodeChromium)(
    render,
    frames,
    fps,
    quality,
    id === 'showreel' ? undefined : cardUpdateHeight,
  );
  const length = await page.evaluate(async (b) => {
    const d = new ImageDecoder({
      type: 'image/webp',
      data: Uint8Array.from(atob(b), (x) => x.charCodeAt(0)),
    });
    await d.tracks.ready;
    const size = d.tracks.selectedTrack.frameCount;
    d.close();
    return size;
  }, bytes.toString('base64'));
  assert.ok(length > 1, 'Animation expected');
  const path = 'gallery/' + id + '.webp';
  await writeFile(new URL(path, media), bytes);
  captures.files[path] = createHash('sha256').update(bytes).digest('hex');
  console.log(path, length, bytes.length);
}

const selected = process.argv.slice(2);
const requested = (id) => !selected.length || selected.includes(id);
for (const id of selected)
  assert.ok(id === 'showreel' || cards.some((row) => row[0] === id), 'Unknown scene ' + id);
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ offline: true });
  await page.goto(new URL('src/home/card.html', root).href);
  if (requested('showreel')) {
    const shots = [];
    for (const scene of scenes) shots.push([scene[1], await film(browser, scene)]);
    await encode(
      page,
      await page.evaluateHandle(makeCover, { shots, count }),
      'showreel',
      96,
      11,
      68,
    );
  }
  for (const [i, [id, caption, english, fraction, code]] of cards.entries()) {
    if (!requested(id)) continue;
    const source =
      Object.keys(captures.files).find((path) => path.endsWith(id + '-demo.gif')) ??
      Object.keys(captures.files).find((path) => path.endsWith(id + '-demo.webp'));
    const live = id === 'earth-link' || id === 'inspection';
    assert.ok(live || source, 'Missing recording for ' + id + ' in the capture manifest');
    const type = source?.endsWith('.gif') ? 'image/gif' : 'image/webp';
    const frames = 40;
    const data = live
      ? await captureMap(browser, id, frames)
      : (await readFile(new URL(source, media))).toString('base64');
    const render = await page.evaluateHandle(makeCard, {
      data,
      type,
      caption,
      english,
      fraction,
      number: i + 1,
      code,
      frames,
    });
    await encode(page, render, id, frames, 8, 59);
  }
  await writeFile(manifest, JSON.stringify(captures, null, 2) + '\n');
} finally {
  await browser.close();
}

/* SPDX-License-Identifier: MIT */
import {
  bench,
  command,
  button,
  scope,
  scopeBox,
  num,
  field,
  out,
  seq,
  segments,
  icon,
} from '../../shared/prism/ui.js';
import { create } from './scene.js';
import { sample, colCount, rowCount, surfaces } from './acoustics.js';
import { player } from './player.js';
const audio = player();
const seats = seq(
  rowCount,
  (r) =>
    `<div>${seq(colCount, (c) => `<button aria-label="${r + 1} 排 ${c + 1} 座" title="${r + 1} 排 ${c + 1} 座" data-act="seat:${r * colCount + c}"></button>`).join('')}</div>`,
).join('');
const logo =
  'M10 17V5l10-2v12M10 8l10-2M10 17a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0m10-2a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0';
const left = `<section class="boxoffice"><div class="stub"><h2>听音席位</h2><span>${out('row')} 排</span><b>${out('column')} 座</b>${command('listen', '入座', 'next')}</div>
 <div class="map"><label>舞 台</label><div id="seats">${seats}</div></div></section>
 <section class="console">
  <h2>声音素材 <small>AUDIO</small></h2>
  <div class="audio-controls">${button('audio', 'play', '播放试听', '', 'start')}<div>${out('music')}<small>${out('status')}</small></div></div>
  <input hidden id="file" type="file" accept="audio/*"/>
  <div class="file-buttons">${command('import', '本地音乐', 'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6')}${command('piano', '练习曲', logo)}</div>
 </section>`;
const right = `<section class="fft"><h2>频率响应 <small>${out('sampling')}</small></h2>
 ${scopeBox('bands', '音频频谱')}
 <div class="hz">${['60', '250', '1k', '4k', '16k Hz'].map((k) => `<small>${k}</small>`).join('')}</div></section>
 <section class="timbre"><h2>声学材料 <small>ABSORPTION</small></h2>
 ${segments('finish', surfaces)}
 <div class="prop"><label>预估混响</label>${num('tail', 's')}</div>
 <div class="prop"><label>首反射时差</label>${num('delay', 'ms')}</div></section>
 <section class="channel">${field('wet', '反射量', '%', 0, 100)}${field('volume', '主音量', '%', 0, 100)}</section>`;
const move = (s, n) => {
  s.row = Math.floor(n / colCount);
  s.column = n % colCount;
};
bench({
  title: '音乐厅声学实验室',
  name: 'RESONANCE  ／  01',
  icon: logo,
  leftName: '选座试听',
  rightName: '调音台',
  left,
  right,
  heading: '<b>回 响</b>',
  views: [
    ['全厅', 'layers', 'A'],
    ['听众席', 'focus', 'B'],
    ['钢琴', 'camera', 'C'],
    ['反射声', 'route', 'D'],
    ['舞台', 'orbit', 'E'],
  ],
  initial: {
    sound: false,
    track: '穹顶 · 练习曲',
    status: '',
    row: 8,
    column: 8,
    finish: 0,
    wet: 62,
    volume: 46,
  },
  center: (s) => [0, s.immersive ? 0 : 0.113],
  create,
  sample,
  overlay: `<div class="compact-only recital">${button('audition', 'play', '播放试听', '', 'start')}<div><b>${out('music')}</b><span>${out('status')}</span></div>${scopeBox('equalizer', '音频频谱')}<span>${out('row')} 排<br>${out('column')} 座</span></div><div class="echo wide-only"><span>${out('row')} 排 ${out('column')} 座</span><span>直达声 ${num('direct', 'ms')}</span></div>`,
  init(u) {
    const s = u.s,
      f = u.$('#file');
    u.listen(f, 'change', () => {
      if (f.files[0]) {
        const file = f.files[0];
        s.status = '正在读取本地音频';
        u.refresh();
        audio.play(s, u, file);
      }
      f.value = '';
    });
    u.listen(document, 'visibilitychange', () => {
      if (document.hidden && s.sound) audio.play(s, u);
    });
    const node = u.$('#seats');
    u.listen(node, 'keydown', (e) => {
      const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -colCount, ArrowDown: colCount }[
        e.key
      ];
      if (!shift) return;
      e.preventDefault();
      e.stopPropagation();
      move(s, Math.min(rowCount * colCount - 1, Math.max(0, s.row * colCount + s.column + shift)));
      node.querySelector('[data-act="seat:' + (s.row * colCount + s.column) + '"]').focus();
      u.refresh();
    });
  },
  input(s, k, v) {
    if (k === 'volume' || k === 'wet') s[k] = v;
  },
  act(s, k, v, u) {
    if (k === 'seat') move(s, Number(v));
    if (k === 'listen') u.go(1);
    if (k === 'finish') s.finish = +v;
    if (k === 'audio' || k === 'audition') audio.play(s, u);
    if (k === 'import') u.$('#file').click();
    if (k === 'piano') audio.play(s, u, 'demo');
  },
  dispose: audio.dispose,
  update(s, m, u) {
    if (s.paused && s.sound) audio.play(s, u);
    audio.patch(s, m);
    u.set({
      direct: (m.delay * 1e3).toFixed(1),
      row: s.row + 1,
      column: s.column + 1,
      wet: s.wet,
      volume: s.volume,
      tail: m.tail.toFixed(2),
      delay: (m.first * 1e3).toFixed(1),
      music: s.track,
      status: s.status || (s.sound ? '正在试听' : '点播放试听'),
      sampling: s.sound ? '实时频谱' : '模拟频谱',
    });
    for (const id of ['audio', 'audition'])
      u.button(id, s.sound ? '暂停试听' : '播放试听', s.sound ? 'pause' : 'play');
    for (const k of ['volume', 'wet']) u.range(k, s[k]);
    u.choices('finish', s.finish);
    const idx = s.row * colCount + s.column;
    const node = u.$('#seats');
    if (node.dataset.n !== String(idx)) {
      node.dataset.n = idx;
      u.choices('seat', idx);
      node.querySelectorAll('button').forEach((btn, i) => (btn.tabIndex = idx === i ? 0 : -1));
    }
  },
  animate(s, m, u) {
    for (const id of ['bands', 'equalizer'])
      scope(u, id, (g, w, h) => {
        const values = s.sound ? audio.read() : null;
        const total = 58,
          unit = w / total;
        for (let i = 0; i < total; i++) {
          const x = i / total;
          const source = values
            ? values[Math.round(2.5 * Math.pow(299, x))] / 255
            : 0.19 +
              0.38 * Math.sin(x * 11.32 + s.t * 2.7) ** 2 +
              0.27 * Math.cos(48 * x + s.t * 4.9) ** 2 +
              0.15 * Math.sin(72 * x + s.t * 1.31);
          const gain = values
            ? source
            : ((0.64 + 0.26 * Math.cos(x * 3.25)) * source * (1 - m.absorption * 0.42) * s.volume) /
              46;
          for (let k = 0; k < 20; k++) {
            g.fillStyle =
              gain * 20 < k ? '#fae8cd12' : k < 12 ? '#e9b969' : k < 16 ? '#ffa744' : '#ef7558';
            g.fillRect(unit * i, h - ((k + 1) * h) / 20, unit * 0.69, h * 0.034);
          }
        }
      });
  },
});

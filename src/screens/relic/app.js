/* SPDX-License-Identifier: MIT */
import { bench, command, out, field, svg, segments, seek, icon } from '../../shared/prism/ui.js';
import { cells, name, sample, size } from './ceramic.js';
import { create } from './scene.js';
const glyph = 'M8 2h8l-2 5a6 6 0 0 0 3 5c4 3 1 7-2 10H9C6 19 3 15 7 12a6 6 0 0 0 3-5ZM7 15h10';
const tabs = ['观器', '分片', '补配', '察釉', '扫描'];
const pages = [
  ['莲纹青釉瓶', '转动器身，观察釉色和金线随展灯变化。点选瓶身可察看单片。'],
  ['残片编目', '移动分片间距，对照断口与展开图上的位置。'],
  ['缺片补配', '点选图中缺口放回残片。再次点选即可取下。'],
  ['微距察釉', '从展开图选择残片，近看釉面开片、缠枝纹和修复接缝。'],
  ['分层扫描', '扫描带从底足移向口沿，依次显示釉层与各片边界。'],
];
const patches = cells
  .map((poly, i) => {
    const points = poly.map(([x, y]) => [x * 27, 151 - y * 27].join(',')).join(' ');
    return `<g role="button" tabindex="0" data-act="piece:${i}" aria-label="选择碎片 ${name(i)}">${[-1, 0, 1].map((k) => `<polygon points="${points}" transform="translate(${k * size[0] * 27},0)"/>`).join('')}</g>`;
  })
  .join('');
const left = `<section class="index">
 <div class="seal"><b>器</b> <span>虚拟藏品　〇一</span></div>
 <h2>${out('part')}</h2>
 <p>${out('notes')}</p>
 <div class="details"><span>残片　${out('id')}</span><small>${out('count')} / 31</small></div>
 </section>
 <section class="remnants">
 ${svg('0 0 256.5 151', patches, 'fragments')}
 <div class="turns">${command('prev', '上片')}${command('micro', '放大察看', 'focus')}${command('next', '下片')}</div></section>`;
const right = `<section class="paper">
 <h2>${out('title')}</h2>
 <div class="option" id="join">${command('broken', '复原缺损', 'reset')}${command('mend', '一键补齐', 'layers')}</div>
 <div class="option" id="dist">${field('spread', '分片间距', '%', 0, 100)}</div>
 <div class="option" id="colors">${segments('hue', ['青釉', '霁蓝', '牙白'])}</div>
 ${field('keyLight', '展灯方位', '°', -140, 140)}
 ${field('polish', '釉面光泽', '%', 0, 100)}
 <div class="gild">${command('gold', '描金接缝', 'M5 18 18 5l2 2L7 20H4ZM5 3v5M2 5h6M18 14v6m-3-3h6')}</div>
 </section>`;
const missing = [7, 8, 14, 19, 21, 27];
bench({
  title: '遗珍',
  name: '数字文物修复',
  icon: glyph,
  heading: '<span>器 物 修 复 录</span><small>CONSERVATION</small>',
  views: tabs.map((a, i) => [a, glyph, ['壹', '贰', '叁', '肆', '伍'][i]]),
  leftName: '残片编目',
  rightName: '展灯与补配',
  left,
  right,
  create,
  sample,
  overlay: `<div class="compact-only tag"><i>器</i><div><h2>${out('part')}</h2><span>残片　${out('count')} / 31</span></div>${command('folio', '编目', 'layers')}</div>`,
  portrait: (s, a) => (a < 0.81 && !s.immersive ? [-0.064, 0.01] : [0, 0]),
  initial: {
    spread: 81,
    keyLight: -38,
    hue: 0,
    polish: 82,
    index: 7,
    gold: true,
    gaps: [...missing],
  },
  center: (s) => [0, s.immersive ? 0 : 0.006],
  init(u) {
    u.listen(u.$('.fragments'), 'keydown', (e) => {
      if (['Enter', ' '].includes(e.key) && e.target.dataset.act) {
        e.preventDefault();
        e.stopPropagation();
        u.act(e.target.dataset.act);
      }
    });
    u.root
      .querySelectorAll('.fragments [data-act]')
      .forEach((node, i) =>
        node.insertAdjacentHTML('afterbegin', `<title>残片 ${name(i)}</title>`),
      );
  },
  act(s, k, v, u) {
    if (k === 'folio') s.drawer = 'L';
    if (k === 'piece') {
      s.index = +v;
      if (s.view === 2)
        s.gaps = s.gaps.includes(+v) ? s.gaps.filter((i) => i !== +v) : [...s.gaps, +v];
      else if (s.view !== 3) seek(u, 1);
    }
    if (k === 'next' || k === 'prev') {
      s.index = (s.index + (k === 'next' ? 1 : 30)) % 31;
      if (s.view !== 3 && s.view !== 2) seek(u, 1);
    }
    if (k === 'micro') u.go(3);
    if (k === 'broken') s.gaps = [...missing];
    if (k === 'mend') s.gaps = [];
    if (k === 'gold') s.gold = !s.gold;
    if (k === 'hue') s.hue = +v;
  },
  input(s, k, v) {
    s[k] = v;
  },
  update(s, m, u) {
    u.set({
      part: pages[s.view][0],
      notes: pages[s.view][1],
      count: s.view === 2 ? m.shown : 31,
      id: name(s.index),
      title: ['釉色与光', '残片分离', '模拟补配', '釉面调校', '层次对照'][s.view],
      keyLight: s.keyLight,
      polish: s.polish,
      spread: s.spread,
    });
    u.pressed('gold', s.gold);
    u.choices('hue', s.hue);
    u.choices('piece', s.index);
    for (const k of ['keyLight', 'spread', 'polish']) u.range(k, s[k]);
    u.$('#join').hidden = s.view !== 2;
    u.$('#dist').hidden = s.view !== 1;
    u.$('#colors').hidden = s.view === 2 || s.view === 1;
    u.root
      .querySelectorAll('.fragments [data-act]')
      .forEach((el, i) => el.classList.toggle('missing', s.view === 2 && s.gaps.includes(i)));
  },
});

/* SPDX-License-Identifier: MIT */
import {
  room,
  panel,
  metric,
  field,
  toggler,
  choice,
  title,
  command,
  scopeBox,
  scope,
  crest,
  num,
  out,
  seq,
  tau,
  seek,
} from '../../shared/atelier/control.js';
import { create } from './scene.js';
import { golden, flower, rays, florets } from './garden.js';

room({
  title: '绽形 · 大丽花图谱',
  name: 'BOTANICAL STUDIES　 /　 V',
  icon: 'sun',
  logo: crest(
    `<circle cx="24" cy="24" r="4"/>${seq(12, (i) => `<ellipse transform="rotate(${i * 30} 24 24)" cx="24" cy="12" rx="4.2" ry="8.59"/>`).join('')}`,
  ),
  heading: `<span>DAHLIA</span>　 /　 菊科　大丽花属`,
  leftName: '花序图',
  rightName: '生长',
  views: [
    ['侧影', 'sun', 'Habit'],
    ['花序', 'focus', 'Capitulum'],
    ['花心', 'orbit', 'Disc'],
    ['花瓣', 'layers', 'Ray'],
    ['总苞', 'drop', 'Involucre'],
  ],
  initial: {
    palette: 0,
    bloom: 96,
    dissection: 0,
    spiral: false,
    notes: false,
    growing: false,
    pass: 0,
  },
  controls: ['bloom', 'dissection'],
  selectors: ['palette'],
  switches: ['spiral', 'notes', 'growing'],
  left: panel(
    `<div class="plate"><em>PL. 05</em><span></span>菊 科</div>
 <div class="latin">Dahlia</div><p class="botanical">头状花序　·　${out('phase')}</p>
 <div class="iteration">${scopeBox('cap', '示意花序图，筒状花按黄金角排列')}<div>${num('gold', '°')}<label>相邻小花夹角</label></div></div>
 ${metric('舌状花', 'rays', '片')}${metric('筒状花', 'florets', '朵')}${toggler('spiral', '螺旋引导线', 'orbit')}${toggler('notes', '结构标注', 'info')}`,
    'illustration',
  ),
  right: panel(
    `${title('花色', 'PALETTE')}${choice('palette', ['珊瑚', '绛紫', '琥珀', '雾藤'], 'swatches')}
 <div class="phases">${field('bloom', '花期', '%', 0, 100)}${field('dissection', '花序分层', '%', 0, 100)}</div>
 ${command('growing', '播放开花过程', 'play', 'flower-play')}`,
    'growth',
  ),
  actions: `<div class="footnote"><i>${out('phase')}</i>　Dahlia  /  <span>${out('tone')}</span></div>`,
  sample: flower,
  create,
  center: (s) => [0.015, 0.038],
  portrait: () => [0, 0.025],
  act(s, k, v, u) {
    if (k === 'spiral' && s.spiral) {
      s.bloom = Math.max(91, s.bloom);
      seek(u, 2);
    }
    if (k === 'growing' && s.growing) {
      s.pass = 0;
      s.bloom = 0;
      s.dissection = 0;
      s.tour = false;
      s.paused = false;
      seek(u, 0);
    }
  },
  input(s, k, v, u) {
    s.growing = false;
    if (k === 'dissection' && v > 0 && ![0, 3].includes(s.view)) seek(u, 3);
  },
  animate(s, m, u, dt) {
    if (!s.paused && s.growing) {
      s.pass += dt / 10;
      s.bloom = Math.round(100 * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, s.pass))));
      if (s.pass >= 1) s.growing = false;
    }
  },
  update(s, m, u) {
    u.set({
      phase: m.phase,
      rays,
      florets,
      gold: m.angle.toFixed(1),
      tone: ['珊瑚', '绛紫', '琥珀', '雾藤'][s.palette],
    });
    const play = u.$('.flower-play');
    const label = s.growing ? '结束开花演示' : '播放开花过程';
    if (play.title !== label) {
      play.title = label;
      play.setAttribute('aria-label', label);
      play.querySelector('span').textContent = label;
    }
    scope(u, 'cap', (g, w, h) => {
      g.translate(w / 2, h / 2);
      const r = w * 0.466;
      g.strokeStyle = '#4f643f94';
      g.lineWidth = 0.93;
      for (let i = 0; i < 34; i++) {
        g.save();
        g.rotate(golden * i);
        const t = r * (0.36 + m.bloom * 0.31) * (1 - i * 0.014);
        g.beginPath();
        g.ellipse(0, -r * 0.316 - t * 0.5, t * 0.16, t * 0.5, 0, 0, tau);
        g.stroke();
        g.restore();
      }
      g.fillStyle = '#a64828';
      for (let i = 0; i < 122; i++) {
        const a = golden * i;
        const v = r * 0.305 * Math.sqrt(i / 122);
        g.beginPath();
        g.arc(v * Math.cos(a), v * Math.sin(a), r * 0.019, 0, tau);
        g.fill();
      }
    });
  },
});

/* SPDX-License-Identifier: MIT */
import { bench, seq, svg, out, num, command, scope, listenPlot } from '../prism/ui.js';
import { clamp, mix, angle } from '../voyage/math.js';
export * from '../prism/ui.js';
export { clamp, mix, mod, tau, deg, seed, smooth, pad } from '../voyage/math.js';
export const mono = (k, unit = '') =>
  `<strong class="mono">${out(k)}<small>${unit}</small></strong>`;
export const tabs = (key, rows, cls = '') =>
  `<div class="switches ${cls}">${rows.map((it, i) => (typeof it === 'string' ? command(key + ':' + i, it) : command(key + ':' + i, ...it))).join('')}</div>`;
export const ticks = (arr, cls = '') =>
  `<div class="ticks ${cls}">${arr.map((a) => `<span>${a}</span>`).join('')}</div>`;
export const labels = (pairs, cls = '') =>
  `<div class="kv ${cls}">${pairs.map(([l, k, u]) => `<p><label>${l}</label>${num(k, u)}</p>`).join('')}</div>`;
export const tag = (k, c) => `<span class="tag" style="--c:${c}">${k}</span>`;
export const lines = (n, f) => seq(n, f).join('');
export const mark = (body) => svg('0 0 48 48', body, 'crest');
export const guide = (...entries) =>
  `<div class="legends">${entries.map((a) => tag(...a)).join('')}</div>`;
export const readout = (key, unit = '') => `<div class="readout">${num(key, unit)}</div>`;
export const iconButton = (key, text, art) => command(key, text, art, 'opt');
export function bit(ui, k, v) {
  const x = ui.root.dataset;
  if (x[k] !== String(v)) x[k] = v + '';
}
export function css(ui, k, v) {
  if (ui.root.style.getPropertyValue('--' + k) !== String(v))
    ui.root.style.setProperty('--' + k, v);
}
export function atlas(config) {
  const {
    init,
    update,
    create,
    initial = {},
    inputs = [],
    groups = [],
    center,
    portrait,
    act,
    input,
    views,
  } = config;
  bench({
    ...config,
    init(ui) {
      const link = ui.$('.emblem');
      link.href = 'home.html?filter=frontier';
      link.setAttribute('aria-label', '返回科学前沿展厅');
      for (const q of ui.root.querySelectorAll('.key.view'))
        q.style.setProperty('--index', +q.dataset.index - 1);
      const stamp = ui.$('.stamp');
      stamp.title = '本地模拟数据';
      init?.(ui);
    },
    center: (s, ...a) => (s.immersive ? [0, 0] : (center?.(s, ...a) ?? [0, 0])),
    portrait: (s, ...a) => (s.immersive ? [0, 0] : (portrait?.(s, ...a) ?? [0, 0])),
    act(s, k, v, u) {
      if (groups.includes(k)) s[k] = +v;
      act?.(s, k, v, u);
    },
    input(s, k, v, u) {
      if (inputs.includes(k)) s[k] = v;
      input?.(s, k, v, u);
    },
    update(s, m, u) {
      for (const k of inputs) {
        u.range(k, s[k]);
        u.text(k, s[k]);
      }
      for (const k of groups) u.choices(k, s[k]);
      u.set({ viewNo: String(s.view + 1).padStart(2, '0'), viewTitle: views[s.view][0] });
      update(s, m, u);
    },
    initial,
    create(ctx, s) {
      const stage = create(ctx, s);
      // Resolve angular wraps before interpolating. Pull back slightly on
      // long moves so a path around a specimen clears its outer surface.
      stage.transition ??= 1.95;
      stage.blend ??= (a, b, t) => {
        const yaw = angle(a[3], b[3]);
        const sweep = Math.min(
          1,
          Math.abs(a[3] - yaw) * 0.56 +
            Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / Math.max(a[5], b[5]),
        );
        const pull = Math.sin(t * Math.PI) * sweep;
        const p = a.map((v, i) => mix(v, i === 3 ? yaw : b[i], t));
        p[5] *= 1 + pull * 0.13;
        p[6] += pull * 1.6;
        return p;
      };
      return stage;
    },
  });
}
export function pointer(ui, id, fn) {
  listenPlot(ui, id, (x, y, e) => fn(x, y, ui.s, ui, e));
}
export function graph(ui, id, draw) {
  scope(ui, id, (g, w, h) => {
    const stroke = (pts, c, line = 1, fill = null) => {
      if (!pts.length) return;
      g.lineWidth = line;
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.beginPath();
      for (const [x, y] of pts) g.lineTo(x * w, y * h);
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (c) {
        g.strokeStyle = c;
        g.stroke();
      }
    };
    const dot = (x, y, r, c, ring) => {
      g.beginPath();
      g.arc(x * w, y * h, r, 0, Math.PI * 2);
      if (c) {
        g.fillStyle = c;
        g.fill();
      }
      if (ring) {
        g.strokeStyle = ring;
        g.lineWidth = 1.5;
        g.stroke();
      }
    };
    const bar = (x, y, b, d, c) => {
      g.fillStyle = c;
      g.fillRect(x * w, y * h, b * w, d * h);
    };
    const fade = (colors, horizontal = false) => {
      const f = g.createLinearGradient(0, 0, horizontal ? w : 0, horizontal ? 0 : h);
      colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
      return f;
    };
    const label = (txt, x, y, c, align = 'left', size = 10) => {
      g.font = `${size * Math.max(0.95, Math.min(1.9, w / 250))}px Monitor,system-ui,sans-serif`;
      g.textAlign = align;
      g.textBaseline = 'middle';
      g.fillStyle = c;
      g.fillText(txt, x * w, y * h);
    };
    draw({ g, w, h, stroke, bar, dot, fade, label });
  });
}

import { impactSection, loadColors, loadScale, sectionSample } from './loads.js';

export function createLoadReadout(panel, onSelect, onMode) {
  const el = (key) => panel.querySelector('[data-load-' + key + ']');
  const bays = [...panel.querySelectorAll('button[data-load-bay]')];
  const modes = [...panel.querySelectorAll('button[data-load-mode]')];
  const range = el('station');
  let mode,
    rows = [],
    selected = 0,
    offset = 0,
    fraction = null;
  el('ramp').style.background = 'linear-gradient(90deg,' + loadColors.join(',') + ')';
  modes.forEach((b) => (b.onclick = () => onMode(b.dataset.loadMode)));
  function select(i, t, xOffset = 0) {
    offset = xOffset;
    selected = i;
    fraction = t;
    onSelect(i, t, offset);
    paint();
  }
  bays.forEach((b, i) => (b.onclick = () => select(i, null)));
  range.oninput = () => select(selected, Number(range.value) / 1000, offset);
  function paint() {
    const row = rows[selected];
    if (!mode || !row) return;
    const impact = mode === 'impact',
      limit = loadScale[mode];
    const t =
      fraction ?? (impact ? (row.z - impactSection[0]) / (impactSection[1] - impactSection[0]) : 0);
    const reading = sectionSample(mode, row, t, offset);
    range.value = String(Math.round(1000 * t));
    const axis = impact ? '距挑流唇' : '距闸唇';
    const label = axis + ' ' + reading.position.toFixed(1) + ' m';
    el('station-value').textContent = label;
    el('probe').textContent = reading.pressure.toFixed(1);
    range.setAttribute('aria-valuetext', label + '，' + reading.pressure.toFixed(1) + ' 千帕');
    el('sum').textContent = (row.force / 1000).toFixed(2);
    el('sum-label').textContent = impact ? '竖向冲击力 ↓' : '水平水推力 →';
    el('caption').textContent = impact ? '消力池 · 入水平面' : '弧形闸门 · 迎水面';
    el('note').textContent = impact ? '按入水动量估算附加压力' : '按上游水深估算静水表压';
    el('limit').textContent = limit + '+ kPa';
    el('mid').textContent = String(limit / 2);
    const name = 'G0' + (selected + 1);
    el('station-name').textContent =
      name +
      (Math.abs(offset) < 0.05
        ? ' 中心测线'
        : ' 横移 ' + (offset > 0 ? '+' : '') + offset.toFixed(1) + ' m');
    bays.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === selected));
      b.querySelector('b').textContent = rows[i].peak.toFixed(1);
    });
    modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.loadMode === mode)));
    const y = (p) => 39 - 36 * Math.min(1, p / limit);
    let points = '';
    for (let j = 0; j <= 60; j++) {
      const v = sectionSample(mode, row, j / 60, offset);
      points += (j ? ' L' : 'M') + (2 + j * 4) + ' ' + y(v.pressure).toFixed(2);
    }
    el('curve').setAttribute('d', points);
    el('fill').setAttribute('d', points + ' V40 H2 Z');
    const cursor = 2 + 240 * t;
    el('point').setAttribute('cx', cursor);
    el('point').setAttribute('cy', y(reading.pressure));
    el('line').setAttribute('x1', cursor);
    el('line').setAttribute('x2', cursor);
  }
  return {
    pick: select,
    selectBay(i) {
      select(i, null);
    },
    refresh(next, data) {
      if (next !== mode) {
        mode = next;
        fraction = null;
        offset = 0;
        onSelect(selected, null);
      }
      rows = data || [];
      paint();
    },
  };
}

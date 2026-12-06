// Keep HUD text at native resolution. Only the 3D drawing buffer follows frame time.
export function createPerformanceBudget() {
  const scales = [1, 0.88, 0.75, 0.62];
  const spans = [];
  let quality = 0,
    last = null,
    windowStart = 0,
    fastWindows = 0;
  function pixelRatio(now, width, height) {
    const delta = last === null ? 0 : now - last;
    last = now;
    if (delta <= 0 || delta > 300) {
      spans.length = 0;
      windowStart = now;
    } else if (delta >= 4) {
      spans.push(delta);
    }
    if (now - windowStart >= 1800 && spans.length >= 14) {
      spans.sort((a, b) => a - b);
      const typical = spans[Math.floor(spans.length * 0.65)];
      if (typical > 25 && quality < scales.length - 1) {
        quality++;
        fastWindows = 0;
      } else if (typical < 18.5 && quality > 0) {
        if (++fastWindows >= 3) {
          quality--;
          fastWindows = 0;
        }
      } else {
        fastWindows = 0;
      }
      spans.length = 0;
      windowStart = now;
    }
    const cap = window.parent !== window ? 900000 : width < 760 ? 1050000 : 1750000;
    return (
      Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(cap / (width * height))) *
      scales[quality]
    );
  }
  return { pixelRatio };
}

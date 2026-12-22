// SPDX-License-Identifier: MIT
// Drive the real scene and its UI at reproducible timestamps during offline captures.
export function installClock() {
  let now = 1000,
    handle = 0;
  const callbacks = new Map();
  window.requestAnimationFrame = (f) => {
    callbacks.set(++handle, f);
    return handle;
  };
  window.cancelAnimationFrame = (id) => callbacks.delete(id);
  window.replay = ({ action, seconds }) => {
    for (const token of action.split(' ').filter(Boolean)) {
      if (token.includes('=')) {
        const [id, value] = token.split('=');
        const el = document.getElementById(id);
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else
        document
          .querySelector('[data-act="' + token + '"]')
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    const n = Math.max(1, Math.ceil(seconds / 0.1));
    for (let i = 0; i < n; i++) {
      now += (1000 * seconds) / n;
      const next = Array.from(callbacks.values());
      callbacks.clear();
      for (const callback of next) callback(now);
    }
    for (const a of document.getAnimations()) {
      if (a.effect.getTiming().iterations !== Infinity) a.finish();
      else if (a.playState !== 'paused' || a.manualTime) {
        a.pause();
        a.manualTime = true;
        a.currentTime = now - 1000;
      }
    }
  };
}

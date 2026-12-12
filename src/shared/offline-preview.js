/* SPDX-License-Identifier: MIT */
// A file:// parent cannot inspect another local file's document. Acknowledge
// the load with a constant token only, never any path or scene data.
if (window.parent !== window && location.protocol === 'file:') {
  window.addEventListener(
    'load',
    () => {
      if (document.querySelector('canvas,svg,main')) window.parent.postMessage('vizlab:ready', '*');
    },
    { once: true },
  );
}

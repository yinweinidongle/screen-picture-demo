/* SPDX-License-Identifier: MIT */
(() => {
  'use strict';
  const cards = [...document.querySelectorAll('.screen-card')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  let active = null;
  const timers = new WeakMap();
  function stop(card) {
    if (!card) return;
    clearTimeout(timers.get(card));
    card.querySelector('.iframe-host').replaceChildren();
    card.classList.remove('live', 'loading');
    const button = card.querySelector('.live-toggle');
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = '<i></i>实时预览';
    if (active === card) active = null;
  }
  function size(card) {
    const frame = card.querySelector('iframe');
    if (!frame) return;
    const host = card.querySelector('.preview-wrap');
    const width = Number(card.dataset.width),
      height = Number(card.dataset.height);
    const scale = Math.min(host.clientWidth / width, host.clientHeight / height);
    Object.assign(frame.style, {
      width: width + 'px',
      height: height + 'px',
      left: (host.clientWidth - width * scale) / 2 + 'px',
      top: (host.clientHeight - height * scale) / 2 + 'px',
      transform: `scale(${scale})`,
    });
  }
  function ready(card) {
    clearTimeout(timers.get(card));
    card.classList.remove('loading');
    size(card);
  }
  const offline = location.protocol === 'file:';
  if (offline) {
    // Only accept the acknowledgement from the current preview frame.
    window.addEventListener('message', (event) => {
      const frame = active?.querySelector('iframe');
      if (frame && event.source === frame.contentWindow && event.data === 'vizlab:ready')
        ready(active);
    });
  }
  cards.forEach((card) => {
    const loading = card.querySelector('.preview-loading');
    const starting = loading.textContent;
    card.querySelector('.live-toggle').onclick = () => {
      if (active === card) {
        stop(card);
        return;
      }
      stop(active);
      active = card;
      loading.textContent = starting;
      card.classList.add('live', 'loading');
      const frame = document.createElement('iframe');
      frame.title = card.dataset.title + '实时预览';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-downloads');
      frame.src = card.dataset.page;
      const pending = () =>
        active === card && frame.isConnected && card.classList.contains('loading');
      const fail = () => {
        if (!pending()) return;
        stop(card);
        card.querySelector('.live-toggle').textContent = '预览失败，点击重试';
      };
      frame.onerror = fail;
      // Same-origin 3D scenes can draw before the last image finishes downloading.
      frame.addEventListener('vizlab:ready', () => {
        if (!offline && pending()) ready(card);
      });
      frame.onload = () => {
        if (offline || !pending()) return;
        try {
          if (!frame.contentDocument?.querySelector('canvas, svg, main')) {
            fail();
            return;
          }
        } catch {
          fail();
          return;
        }
        ready(card);
      };
      const slow = () => {
        if (pending()) loading.textContent = '加载较慢，仍在继续';
      };
      // Local files need a timeout when a missing page cannot acknowledge the load.
      timers.set(card, setTimeout(offline ? fail : slow, 20000));
      card.querySelector('.iframe-host').append(frame);
      size(card);
      const button = card.querySelector('.live-toggle');
      button.setAttribute('aria-pressed', 'true');
      button.innerHTML = '<i></i>关闭预览';
    };
  });
  filters.forEach(
    (button) =>
      (button.onclick = () => {
        stop(active);
        filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        let count = 0;
        cards.forEach((card) => {
          const key = button.dataset.filter;
          card.hidden =
            key !== 'all' && card.dataset.category !== key && card.dataset.series !== key;
          if (!card.hidden) count++;
        });
        document.querySelector('#collection-count').textContent = count + ' 个作品';
        if (location.protocol !== 'file:') {
          const url = new URL(location.href);
          if (button.dataset.filter === 'all') url.searchParams.delete('filter');
          else url.searchParams.set('filter', button.dataset.filter);
          if (url.href !== location.href) history.replaceState(null, '', url);
        }
      }),
  );
  const preset = new URLSearchParams(location.search).get('filter');
  filters.find((b) => b.dataset.filter === preset)?.click();
  delete document.documentElement.dataset.filtering;
  const resize = new ResizeObserver(() => {
    if (active) size(active);
  });
  resize.observe(document.querySelector('.screen-grid'));
  const visibility = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting && active === e.target) stop(active);
      }),
    { rootMargin: '150px' },
  );
  cards.forEach((card) => visibility.observe(card));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(active);
  });
  addEventListener('pagehide', () => {
    stop(active);
  });
  document.querySelector('footer>a:last-child').onclick = (e) => {
    e.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };
})();

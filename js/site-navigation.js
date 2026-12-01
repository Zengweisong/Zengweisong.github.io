(() => {
  'use strict';

  const indicator = document.createElement('div');
  const pill = document.createElement('span');
  const light = document.createElement('span');
  const label = document.createElement('span');
  const announcement = document.createElement('span');
  indicator.className = 'site-navigation-status';
  indicator.hidden = true;
  indicator.setAttribute('aria-hidden', 'true');
  const supportsPopover = typeof indicator.showPopover === 'function';
  if (supportsPopover) indicator.popover = 'manual';
  pill.className = 'site-navigation-pill';
  light.className = 'site-navigation-light';
  announcement.className = 'site-navigation-announcement';
  announcement.setAttribute('role', 'status');
  pill.append(light, label);
  indicator.append(pill);
  document.body.append(indicator, announcement);

  let pending;

  function message(text) {
    label.textContent = text;
    announcement.textContent = text;
  }

  function reset() {
    if (!pending) return;
    clearTimeout(pending.showTimer);
    clearTimeout(pending.slowTimer);
    pending.link.removeAttribute('data-site-navigation-pending');
    pending = undefined;
    if (supportsPopover && indicator.matches(':popover-open')) indicator.hidePopover();
    indicator.hidden = true;
    message('');
  }

  window.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target.toLowerCase() !== '_self')) return;

    const destination = new URL(link.href, location.href);
    if (!/^https?:$/.test(destination.protocol) || destination.origin !== location.origin) return;
    // Hexo pages use directory URLs or explicit HTML paths. Leave assets and hash links alone.
    if (!/(?:\/|\.html)$/i.test(destination.pathname)) return;
    if (destination.pathname === location.pathname && destination.search === location.search) return;

    reset();
    const keyboard = event.detail === 0;
    const request = { link, keyboard, destination: destination.href };
    pending = request;
    link.setAttribute('data-site-navigation-pending', '');

    request.showTimer = setTimeout(() => {
      if (event.defaultPrevented) return reset();
      indicator.classList.toggle('can-animate', !keyboard);
      indicator.hidden = false;
      if (supportsPopover) indicator.showPopover();
      message('正在打开页面');
    }, 200);
    request.slowTimer = setTimeout(() => {
      request.slow = true;
      message('连接较慢，仍在加载');
    }, 4500);
  });

  window.navigation?.addEventListener('navigate', (event) => {
    const request = pending;
    if (!request || request.destination !== event.destination.url) return;
    event.signal.addEventListener('abort', () => { if (pending === request) reset(); }, { once: true });
  });
  window.addEventListener('pageswap', (event) => {
    if (pending?.keyboard || pending?.slow) event.viewTransition?.skipTransition();
    reset();
  });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', reset);
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape') reset(); });
})();

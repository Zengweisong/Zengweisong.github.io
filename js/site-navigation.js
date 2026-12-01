(() => {
  'use strict';

  const indicator = document.createElement('div');
  const label = document.createElement('span');
  indicator.className = 'site-navigation-status';
  indicator.setAttribute('role', 'status');
  const supportsPopover = typeof indicator.showPopover === 'function';
  if (supportsPopover) indicator.popover = 'manual';
  label.className = 'site-navigation-label';
  indicator.append(label);
  document.body.append(indicator);

  let waitingTimer, slowTimer, dismissTimer;
  let keyboardNavigation = false;

  function reset() {
    clearTimeout(waitingTimer);
    clearTimeout(slowTimer);
    clearTimeout(dismissTimer);
    indicator.classList.remove('is-pending');
    label.textContent = '';
    if (supportsPopover && indicator.matches(':popover-open')) indicator.hidePopover();
    keyboardNavigation = false;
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
    keyboardNavigation = event.detail === 0;
    if (!keyboardNavigation) indicator.classList.add('is-pending');
    if (supportsPopover) indicator.showPopover();
    waitingTimer = setTimeout(() => { label.textContent = '正在打开页面…'; }, 700);
    slowTimer = setTimeout(() => { label.textContent = '加载较慢，可以继续浏览当前页面'; }, 4500);
    dismissTimer = setTimeout(reset, 15000);
  });

  window.addEventListener('pageswap', (event) => {
    if (keyboardNavigation) event.viewTransition?.skipTransition();
    reset();
  });
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', reset);
  window.navigation?.addEventListener('navigateerror', reset);
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape') reset(); });
})();

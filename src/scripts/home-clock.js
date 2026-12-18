// Run in the home page head, before the browser chooses a single CSS background.
(() => {
  const skies = ['lua', 'recife', 'bussola', 'jade'];
  let nextChange;
  function sync() {
    clearTimeout(nextChange);
    const now = new Date();
    const period = Math.floor(now.getHours() / 6);
    const root = document.documentElement;
    if (root.dataset.smCover !== skies[period]) root.dataset.smCover = skies[period];
    if (document.hidden) return;
    // Calendar hours follow the visitor's time zone, including daylight saving changes.
    const next = new Date(now);
    next.setHours((period + 1) * 6, 0, 0, 0);
    nextChange = setTimeout(sync, Math.max(1000, next - now));
  }
  sync();
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('focus', sync);
  window.addEventListener('pageshow', sync);
  window.addEventListener('pagehide', () => clearTimeout(nextChange));
})();

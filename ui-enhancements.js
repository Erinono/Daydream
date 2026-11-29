(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
  const $ = (selector) => document.querySelector(selector);

  const css = document.createElement('style');
  css.textContent = `
    .time-zone-setting { display: none !important; }
  `;
  document.head.appendChild(css);

  // Keep the timezone fixed to UTC. The app does not expose timezone selection.
  function applyUtcTimezone() {
    try {
      localStorage.setItem('daydream-time-zone-v1', 'UTC');
    } catch (_) {}
  }

  function syncUtcHeader() {
    applyUtcTimezone();
  }

  applyUtcTimezone();

  // Remove the old time-zone settings block if an enhancement from an older
  // deployment is still present in the page.
  syncUtcHeader();
})();

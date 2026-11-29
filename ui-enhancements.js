(() => {
  const TIME_ZONE_KEY = 'daydream-time-zone-v1';
  const $ = (selector) => document.querySelector(selector);

  // Load the shared UI overrides once, including on deployments that cache the
  // main stylesheet separately.
  if (!document.querySelector('link[data-ui-tweaks]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'ui-tweaks.css';
    link.dataset.uiTweaks = 'true';
    document.head.append(link);
  }

  function supportedTimeZones() {
    try {
      if (typeof Intl.supportedValuesOf === 'function') {
        return ['UTC', ...Intl.supportedValuesOf('timeZone').filter((zone) => zone !== 'UTC')];
      }
    } catch (_) {}
    return ['UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'];
  }

  function currentTimeZone() {
    try {
      const saved = localStorage.getItem(TIME_ZONE_KEY);
      if (saved && supportedTimeZones().includes(saved)) return saved;
    } catch (_) {}
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }
    catch (_) { return 'UTC'; }
  }

  function updateGreeting(zone) {
    const title = $('#welcome-title');
    if (!title) return;
    let hour;
    try {
      hour = Number(new Intl.DateTimeFormat('en', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).find((part) => part.type === 'hour')?.value);
    } catch (_) { hour = new Date().getHours(); }
    const greeting = hour >= 5 && hour < 12 ? 'Good morning, ' : hour >= 12 && hour < 18 ? 'Good afternoon, ' : 'Good evening, ';
    const firstText = title.firstChild;
    if (firstText) firstText.nodeValue = greeting;
    else title.insertBefore(document.createTextNode(greeting), title.firstChild);
  }

  function addTimeZonePicker() {
    const intro = $('.welcome-row > div:first-child');
    if (!intro || $('#time-zone-form')) return;

    const wrapper = document.createElement('form');
    wrapper.id = 'time-zone-form';
    wrapper.className = 'time-zone-setting';
    const label = document.createElement('label');
    label.className = 'field-label';
    label.htmlFor = 'time-zone-select';
    label.textContent = 'Your time zone';
    const select = document.createElement('select');
    select.id = 'time-zone-select';
    select.className = 'text-input time-zone-select';
    select.setAttribute('aria-label', 'Choose your time zone');

    supportedTimeZones().forEach((zone) => {
      const option = document.createElement('option');
      option.value = zone;
      option.textContent = zone === 'UTC' ? 'UTC' : zone.replaceAll('_', ' ');
      select.append(option);
    });
    const zone = currentTimeZone();
    if (![...select.options].some((option) => option.value === zone)) {
      const option = document.createElement('option');
      option.value = zone;
      option.textContent = zone.replaceAll('_', ' ');
      select.append(option);
    }
    select.value = zone;
    wrapper.append(label, select);
    intro.append(wrapper);

    select.addEventListener('change', () => {
      const selected = select.value;
      try { localStorage.setItem(TIME_ZONE_KEY, selected); } catch (_) {}
      updateGreeting(selected);
      const status = $('#time-zone-status');
      if (status) status.textContent = `Time zone set to ${selected}.`;
    });
    const status = document.createElement('span');
    status.id = 'time-zone-status';
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    wrapper.append(status);
    updateGreeting(zone);
  }

  function ensureMoodSummary() {
    const stats = $('.stats-grid');
    if (!stats) return;
    let card = $('#mood-summary-card');
    if (!card) {
      card = document.createElement('article');
      card.className = 'stat-card mood-summary-card';
      card.id = 'mood-summary-card';
      card.innerHTML = '<span class="stat-icon peach-icon" aria-hidden="true">☾</span><p class="stat-label">Dream mood</p><p class="stat-number mood-summary-value" id="mood-summary-value">—</p><p class="stat-caption" id="mood-summary-caption">No mood recorded yet</p>';
      stats.append(card);
    }

    let dreams = [];
    try { if (typeof data !== 'undefined' && Array.isArray(data.dreams)) dreams = data.dreams; } catch (_) {}
    const counts = new Map();
    dreams.forEach((dream) => {
      const mood = dream.mood && dream.mood !== 'Dreamy' ? dream.mood : '';
      if (mood) counts.set(mood, (counts.get(mood) || 0) + 1);
    });
    const value = $('#mood-summary-value');
    const caption = $('#mood-summary-caption');
    if (!counts.size) {
      value.textContent = '—';
      caption.textContent = 'No mood recorded yet';
      return;
    }
    const [mood, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    value.textContent = mood;
    value.className = `stat-number mood-summary-value mood-text-${mood.toLowerCase()}`;
    caption.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'} with this mood`;
  }

  function fixNavigationAndAccount() {
    const nav = $('.main-nav');
    if (nav) {
      // app.js creates the two navigation destinations dynamically. Keep the
      // source markup to a single placeholder so a second New Entry is not shown.
      const duplicates = [...nav.querySelectorAll('[data-view-button="entry"]')];
      duplicates.slice(1).forEach((button) => button.remove());
      const entry = nav.querySelector('[data-view-button="entry"]');
      if (entry) entry.textContent = 'New Entry';
    }
    const topbar = $('.topbar');
    const account = $('.account-controls');
    if (topbar && account && account.parentElement !== topbar) topbar.append(account);
    if (account) account.classList.add('account-controls-compact');
  }

  addTimeZonePicker();
  fixNavigationAndAccount();
  ensureMoodSummary();

  // Refresh the mood analytics after app.js redraws the insights cards/data.
  if (typeof window.renderAll === 'function' && !window.renderAll.__moodSummaryWrapped) {
    const renderAll = window.renderAll;
    const wrappedRenderAll = function (...args) {
      const result = renderAll.apply(this, args);
      ensureMoodSummary();
      return result;
    };
    wrappedRenderAll.__moodSummaryWrapped = true;
    window.renderAll = wrappedRenderAll;
  }

  window.setInterval(() => updateGreeting(currentTimeZone()), 60_000);
})();

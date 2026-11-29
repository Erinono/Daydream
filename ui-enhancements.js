(() => {
  const TIME_ZONE_KEY = 'daydream-time-zone-v1';
  const $ = (selector) => document.querySelector(selector);

  function localZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch (_) {
      return 'UTC';
    }
  }

  function supportedZones() {
    try {
      if (typeof Intl.supportedValuesOf === 'function') {
        return ['UTC', ...Intl.supportedValuesOf('timeZone').filter((zone) => zone !== 'UTC')];
      }
    } catch (_) {}

    return ['UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'];
  }

  function savedZone(zones, fallback) {
    try {
      const saved = localStorage.getItem(TIME_ZONE_KEY);
      if (saved && zones.includes(saved)) return saved;
    } catch (_) {}
    return fallback;
  }

  function zoneDateString(zone) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const value = (type) => parts.find((part) => part.type === type)?.value;
    return `${value('year')}-${value('month')}-${value('day')}`;
  }

  function loadTimeOfDayStyles() {
    if (document.querySelector('[data-time-of-day-styles]')) return;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = 'time-of-day.css?v=1';
    stylesheet.dataset.timeOfDayStyles = '';
    document.head.append(stylesheet);
  }

  function updateTimeOfDay(zone) {
    let hour;
    try {
      hour = Number(new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hour: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value);
    } catch (_) {
      hour = new Date().getHours();
    }

    const period = hour >= 5 && hour < 12
      ? 'morning'
      : hour >= 12 && hour < 18
        ? 'afternoon'
        : 'night';
    document.body.classList.remove('daypart-morning', 'daypart-afternoon', 'daypart-evening', 'daypart-night');
    document.body.classList.add(`daypart-${period}`);
    // Keep the legacy evening class for themes that still use that selector.
    if (period === 'night') document.body.classList.add('daypart-evening');

    const heading = $('#welcome-title');
    if (heading) {
      const greeting = period === 'morning'
        ? 'Good morning, '
        : period === 'afternoon'
          ? 'Good afternoon, '
          : 'Good evening, ';
      if (heading.firstChild?.nodeType === Node.TEXT_NODE) {
        heading.firstChild.nodeValue = greeting;
      } else {
        heading.insertBefore(document.createTextNode(greeting), heading.firstChild);
      }
    }
  }

  function addTimeZoneSelector() {
    const intro = $('.welcome-row > div:first-child');
    if (!intro || $('#time-zone-select')) return;

    const deviceZone = localZone();
    const zones = [...new Set([...supportedZones(), deviceZone])];
    const zone = savedZone(zones, deviceZone);
    const form = document.createElement('div');
    form.className = 'time-zone-setting';

    const label = document.createElement('label');
    label.className = 'field-label';
    label.htmlFor = 'time-zone-select';
    label.textContent = 'Time zone';

    const select = document.createElement('select');
    select.id = 'time-zone-select';
    select.className = 'text-input time-zone-select';
    select.setAttribute('aria-label', 'Choose a time zone');

    zones.forEach((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value === 'UTC' ? 'UTC' : value.replaceAll('_', ' ');
      select.append(option);
    });
    select.value = zone;

    const status = document.createElement('p');
    status.className = 'time-zone-help';
    status.setAttribute('aria-live', 'polite');
    form.append(label, select, status);
    intro.append(form);

    function applyZone(value) {
      try { localStorage.setItem(TIME_ZONE_KEY, value); } catch (_) {}
      status.textContent = `Using ${value} time`;
      const dateInput = $('#dream-date');
      if (dateInput && !$('#dream-id')?.value) dateInput.value = zoneDateString(value);
      updateTimeOfDay(value);
    }

    select.addEventListener('change', () => applyZone(select.value));
    applyZone(zone);
  }

  function removeDuplicateNavigation() {
    const nav = $('.main-nav');
    if (!nav) return;

    const entries = [...nav.querySelectorAll('[data-view-button="entry"]')];
    entries.slice(1).forEach((button) => button.remove());

    nav.querySelectorAll('[data-view-button="diary"]').forEach((button) => {
      button.dataset.viewButton = 'book';
      button.textContent = 'My Journal';
    });

    const entry = nav.querySelector('[data-view-button="entry"]');
    if (entry) entry.textContent = 'New Entry';

    const insights = nav.querySelector('[data-view-button="insights"]');
    if (insights) insights.textContent = 'Dream Insights';

    const account = $('.account-controls');
    if (account && account.parentElement !== $('.topbar')) $('.topbar').append(account);
  }

  function normalizeMood() {
    const mood = $('#dream-mood');
    if (mood) {
      [...mood.options].forEach((option) => {
        if (option.value === 'Dreamy') option.remove();
      });
      if (![...mood.options].some((option) => option.value === 'Neutral')) {
        const option = document.createElement('option');
        option.value = 'Neutral';
        option.textContent = 'Neutral';
        mood.prepend(option);
      }
      if (!mood.value) mood.value = 'Neutral';
    }
  }

  loadTimeOfDayStyles();
  addTimeZoneSelector();
  removeDuplicateNavigation();
  normalizeMood();
  window.setInterval(() => updateTimeOfDay($('#time-zone-select')?.value || localZone()), 60_000);
})();

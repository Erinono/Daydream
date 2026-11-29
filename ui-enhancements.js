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

  function localDateString(zone = localZone()) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const value = (type) => parts.find((part) => part.type === type)?.value;
    return `${value('year')}-${value('month')}-${value('day')}`;
  }

  function updateTimeOfDay(zone = localZone()) {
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
        : 'evening';

    document.body.classList.remove('daypart-morning', 'daypart-afternoon', 'daypart-evening');
    document.body.classList.add(`daypart-${period}`);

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

  const zone = localZone();
  try { localStorage.setItem(TIME_ZONE_KEY, zone); } catch (_) {}

  const dateInput = $('#dream-date');
  if (dateInput) dateInput.value = localDateString(zone);

  updateTimeOfDay(zone);
  removeDuplicateNavigation();
  normalizeMood();

  window.setInterval(() => updateTimeOfDay(localZone()), 60_000);
})();

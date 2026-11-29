(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
  const TIME_ZONE_KEY = 'daydream-time-zone-v1';
  const $ = (selector) => document.querySelector(selector);

  if (!document.querySelector('link[data-ui-tweaks]')) {
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'ui-tweaks.css'; link.dataset.uiTweaks = 'true'; document.head.append(link);
  }

  function supportedTimeZones() {
    try {
      if (typeof Intl.supportedValuesOf === 'function') {
        const zones = Intl.supportedValuesOf('timeZone');
        return ['UTC', ...zones.filter((zone) => zone !== 'UTC')];
      }
    } catch (_) {}
    return ['UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'];
  }

  function currentTimeZone() {
    try { const saved = localStorage.getItem(TIME_ZONE_KEY); if (saved && supportedTimeZones().includes(saved)) return saved; } catch (_) {}
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) { return 'UTC'; }
  }

  function zoneDateString(zone) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const get = (type) => parts.find((part) => part.type === type)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
  }

  function updateGreeting(zone) {
    const title = $('#welcome-title'); if (!title) return;
    let hour;
    try { hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value); } catch (_) { hour = new Date().getHours(); }
    const greeting = hour >= 5 && hour < 12 ? 'Good morning, ' : hour >= 12 && hour < 18 ? 'Good afternoon, ' : 'Good evening, ';
    if (title.firstChild && title.firstChild.nodeType === Node.TEXT_NODE) title.firstChild.nodeValue = greeting;
    else title.insertBefore(document.createTextNode(greeting), title.firstChild);
  }

  function addTimeZonePicker() {
    const intro = $('.welcome-row > div:first-child'); if (!intro || $('#time-zone-form')) return;
    const wrapper = document.createElement('form'); wrapper.id = 'time-zone-form'; wrapper.className = 'time-zone-setting';
    const label = document.createElement('label'); label.className = 'field-label'; label.htmlFor = 'time-zone-select'; label.textContent = 'Your time zone';
    const select = document.createElement('select'); select.id = 'time-zone-select'; select.className = 'text-input time-zone-select'; select.setAttribute('aria-label', 'Choose your time zone');

    const zones = supportedTimeZones(); const zoneSet = new Set(zones); const selectedZone = currentTimeZone();
    const common = ['UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'];
    const commonGroup = document.createElement('optgroup'); commonGroup.label = 'Common time zones';
    common.forEach((zone) => { if (!zoneSet.has(zone)) return; const option = document.createElement('option'); option.value = zone; option.textContent = zone === 'UTC' ? 'UTC' : zone.replaceAll('_', ' '); commonGroup.append(option); });
    select.append(commonGroup);

    const moreGroup = document.createElement('optgroup'); moreGroup.label = 'All time zones';
    zones.forEach((zone) => { if (common.includes(zone)) return; const option = document.createElement('option'); option.value = zone; option.textContent = zone.replaceAll('_', ' '); moreGroup.append(option); });
    select.append(moreGroup);
    if (!zones.includes(selectedZone)) { const option = document.createElement('option'); option.value = selectedZone; option.textContent = selectedZone.replaceAll('_', ' '); moreGroup.append(option); }
    select.value = selectedZone;

    wrapper.append(label, select); intro.append(wrapper);
    select.addEventListener('change', () => {
      const zone = select.value; try { localStorage.setItem(TIME_ZONE_KEY, zone); } catch (_) {}
      const dreamDate = $('#dream-date'); if (dreamDate) dreamDate.value = zoneDateString(zone);
      updateGreeting(zone);
    });
    updateGreeting(selectedZone);
  }

  function fixHeaderAndMood() {
    const nav = $('.main-nav'); if (nav) {
      const entries = [...nav.querySelectorAll('[data-view-button="entry"]')]; entries.slice(1).forEach((button) => button.remove());
      const entry = nav.querySelector('[data-view-button="entry"]'); if (entry) entry.textContent = 'New Entry';
      const books = [...nav.querySelectorAll('[data-view-button="diary"]')]; books.forEach((button) => { button.dataset.viewButton = 'book'; button.textContent = 'My Journal'; });
      const insights = nav.querySelector('[data-view-button="insights"]'); if (insights) insights.textContent = 'Dream Insights';
    }
    const topbar = $('.topbar'); const account = $('.account-controls'); if (topbar && account) topbar.append(account);

    const mood = $('#dream-mood');
    if (mood) {
      [...mood.options].forEach((option) => { if (option.value === 'Dreamy') option.remove(); });
      if (![...mood.options].some((option) => option.value === 'Neutral')) { const neutral = document.createElement('option'); neutral.value = 'Neutral'; neutral.textContent = 'Neutral'; mood.prepend(neutral); }
      if (!mood.value) mood.value = 'Neutral';
    }

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Array.isArray(saved.dreams)) { let changed = false; saved.dreams = saved.dreams.map((dream) => { if (!dream.mood || dream.mood === 'Dreamy') { changed = true; return { ...dream, mood: 'Neutral' }; } return dream; }); if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); }
    } catch (_) {}
  }

  addTimeZonePicker(); fixHeaderAndMood();
  document.addEventListener('click', () => setTimeout(fixHeaderAndMood, 0), true);
})();

(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
  const TIME_ZONE_KEY = 'daydream-time-zone-v1';
  const COUNTRY_KEY = 'daydream-country-v1';
  const $ = (selector) => document.querySelector(selector);

  if (!document.querySelector('link[data-ui-tweaks]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'ui-tweaks.css';
    link.dataset.uiTweaks = 'true';
    document.head.append(link);
  }

  // A soft, blended sky palette that changes with the selected country's local time.
  function installDaypartStyles() {
    if (document.querySelector('#daypart-background-styles')) return;
    const style = document.createElement('style');
    style.id = 'daypart-background-styles';
    style.textContent = `
      body.pixel-dream-theme {
        background-attachment: fixed !important;
        background-size: cover !important;
        transition: background-color 1.2s ease;
      }
      body.pixel-dream-theme.daypart-morning {
        background-color: #f5d6c9 !important;
        background-image:
          radial-gradient(ellipse at 82% 18%, rgba(255, 248, 220, .88) 0%, rgba(255, 232, 199, .44) 13%, transparent 33%),
          radial-gradient(ellipse at 8% 88%, rgba(248, 192, 183, .44) 0%, transparent 42%),
          linear-gradient(155deg, #c9cde5 0%, #e8c6d6 42%, #f5d6c9 72%, #f8e4c9 100%) !important;
      }
      body.pixel-dream-theme.daypart-afternoon {
        background-color: #d7eaf0 !important;
        background-image:
          radial-gradient(ellipse at 82% 17%, rgba(255, 250, 220, .82) 0%, rgba(255, 250, 220, .28) 12%, transparent 29%),
          radial-gradient(ellipse at 12% 70%, rgba(255, 255, 255, .40) 0%, transparent 34%),
          linear-gradient(155deg, #a9d2e8 0%, #c8e3e7 48%, #e7eadc 100%) !important;
      }
      body.pixel-dream-theme.daypart-evening {
        background-color: #5e587d !important;
        background-image:
          radial-gradient(ellipse at 82% 17%, rgba(255, 226, 190, .78) 0%, rgba(255, 203, 181, .28) 12%, transparent 29%),
          radial-gradient(ellipse at 10% 12%, rgba(255, 246, 232, .78) 0 1px, transparent 2px),
          radial-gradient(ellipse at 27% 26%, rgba(255, 246, 232, .58) 0 1px, transparent 2px),
          radial-gradient(ellipse at 51% 11%, rgba(255, 246, 232, .62) 0 1px, transparent 2px),
          radial-gradient(ellipse at 69% 31%, rgba(255, 246, 232, .54) 0 1px, transparent 2px),
          radial-gradient(ellipse at 93% 39%, rgba(255, 246, 232, .60) 0 1px, transparent 2px),
          linear-gradient(160deg, #34395f 0%, #625d83 47%, #b17c91 78%, #e1a18f 100%) !important;
      }
      @media (prefers-reduced-motion: reduce) {
        body.pixel-dream-theme { transition: none; }
      }
    `;
    document.head.append(style);
  }

  // Country defaults use the country's principal/capital time zone. Countries
  // with multiple zones still get a predictable starting zone; UTC is available.
  const COUNTRIES = [
    ['AR', 'America/Argentina/Buenos_Aires'], ['AU', 'Australia/Sydney'], ['AT', 'Europe/Vienna'], ['BD', 'Asia/Dhaka'],
    ['BE', 'Europe/Brussels'], ['BR', 'America/Sao_Paulo'], ['CA', 'America/Toronto'], ['CH', 'Europe/Zurich'],
    ['CL', 'America/Santiago'], ['CN', 'Asia/Shanghai'], ['CO', 'America/Bogota'], ['CZ', 'Europe/Prague'],
    ['DE', 'Europe/Berlin'], ['DK', 'Europe/Copenhagen'], ['EG', 'Africa/Cairo'], ['ES', 'Europe/Madrid'],
    ['FI', 'Europe/Helsinki'], ['FJ', 'Pacific/Fiji'], ['FR', 'Europe/Paris'], ['GB', 'Europe/London'],
    ['GR', 'Europe/Athens'], ['HK', 'Asia/Hong_Kong'], ['ID', 'Asia/Jakarta'], ['IE', 'Europe/Dublin'],
    ['IL', 'Asia/Jerusalem'], ['IN', 'Asia/Kolkata'], ['IS', 'Atlantic/Reykjavik'], ['IT', 'Europe/Rome'],
    ['JP', 'Asia/Tokyo'], ['KE', 'Africa/Nairobi'], ['KR', 'Asia/Seoul'], ['LK', 'Asia/Colombo'],
    ['MA', 'Africa/Casablanca'], ['MX', 'America/Mexico_City'], ['MY', 'Asia/Kuala_Lumpur'], ['NG', 'Africa/Lagos'],
    ['NL', 'Europe/Amsterdam'], ['NO', 'Europe/Oslo'], ['NP', 'Asia/Kathmandu'], ['NZ', 'Pacific/Auckland'],
    ['PE', 'America/Lima'], ['PH', 'Asia/Manila'], ['PK', 'Asia/Karachi'], ['PL', 'Europe/Warsaw'],
    ['PT', 'Europe/Lisbon'], ['RO', 'Europe/Bucharest'], ['RU', 'Europe/Moscow'], ['SA', 'Asia/Riyadh'],
    ['SE', 'Europe/Stockholm'], ['SG', 'Asia/Singapore'], ['TH', 'Asia/Bangkok'], ['TR', 'Europe/Istanbul'],
    ['TW', 'Asia/Taipei'], ['UA', 'Europe/Kyiv'], ['US', 'America/New_York'], ['VN', 'Asia/Ho_Chi_Minh'],
    ['ZA', 'Africa/Johannesburg']
  ];
  const COUNTRY_ZONES = new Map(COUNTRIES);

  function countryLabel(code, displayNames) {
    try { return displayNames.of(code) || code; } catch (_) { return code; }
  }

  function browserCountry() {
    try {
      const locale = new Intl.Locale(navigator.language || 'en');
      if (locale.region && COUNTRY_ZONES.has(locale.region)) return locale.region;
    } catch (_) {}
    let deviceZone = 'UTC';
    try { deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) {}
    return COUNTRIES.find(([, zone]) => zone === deviceZone)?.[0] || 'UTC';
  }

  function currentCountry() {
    try {
      const savedCountry = localStorage.getItem(COUNTRY_KEY);
      if (savedCountry === 'UTC' || COUNTRY_ZONES.has(savedCountry)) return savedCountry;
    } catch (_) {}
    return browserCountry();
  }

  function currentTimeZone(country = currentCountry()) {
    if (country === 'UTC') return 'UTC';
    const mappedZone = COUNTRY_ZONES.get(country);
    if (mappedZone) return mappedZone;
    try { return localStorage.getItem(TIME_ZONE_KEY) || 'UTC'; } catch (_) { return 'UTC'; }
  }

  function zoneDateString(zone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      const get = (type) => parts.find((part) => part.type === type)?.value;
      return `${get('year')}-${get('month')}-${get('day')}`;
    } catch (_) {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }
  }

  function updateDaypart(zone = currentTimeZone()) {
    const title = $('#welcome-title');
    let hour;
    try {
      hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value);
    } catch (_) { hour = new Date().getHours(); }

    const daypart = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';
    document.body.classList.remove('daypart-morning', 'daypart-afternoon', 'daypart-evening');
    document.body.classList.add(`daypart-${daypart}`);
    if (title) {
      const greeting = daypart === 'morning' ? 'Good morning, ' : daypart === 'afternoon' ? 'Good afternoon, ' : 'Good evening, ';
      if (title.firstChild && title.firstChild.nodeType === Node.TEXT_NODE) title.firstChild.nodeValue = greeting;
      else title.insertBefore(document.createTextNode(greeting), title.firstChild);
    }
  }

  function addCountryPicker() {
    const intro = $('.welcome-row > div:first-child');
    if (!intro || $('#time-zone-form')) return;

    const form = document.createElement('form');
    form.id = 'time-zone-form';
    form.className = 'time-zone-setting';
    const label = document.createElement('label');
    label.className = 'field-label';
    label.htmlFor = 'country-select';
    label.textContent = 'Your country';
    const select = document.createElement('select');
    select.id = 'country-select';
    select.className = 'text-input time-zone-select';
    select.setAttribute('aria-label', 'Choose your country to set your local time');

    const displayNames = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' });
    const utcOption = document.createElement('option');
    utcOption.value = 'UTC';
    utcOption.textContent = 'UTC (no country)';
    select.append(utcOption);
    const countries = [...COUNTRIES].sort((a, b) => countryLabel(a[0], displayNames).localeCompare(countryLabel(b[0], displayNames)));
    countries.forEach(([code]) => {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = countryLabel(code, displayNames);
      select.append(option);
    });

    const status = document.createElement('p');
    status.id = 'country-time-zone-status';
    status.className = 'time-zone-help';
    status.setAttribute('aria-live', 'polite');
    const country = currentCountry();
    select.value = country;
    status.textContent = `Using ${currentTimeZone(country)} time`;
    form.append(label, select, status);
    intro.append(form);

    select.addEventListener('change', () => {
      const selectedCountry = select.value;
      const zone = currentTimeZone(selectedCountry);
      try {
        localStorage.setItem(COUNTRY_KEY, selectedCountry);
        localStorage.setItem(TIME_ZONE_KEY, zone);
      } catch (_) {}
      const dreamDate = $('#dream-date');
      if (dreamDate) dreamDate.value = zoneDateString(zone);
      status.textContent = `Using ${zone} time`;
      updateDaypart(zone);
    });
    try {
      localStorage.setItem(COUNTRY_KEY, country);
      localStorage.setItem(TIME_ZONE_KEY, currentTimeZone(country));
    } catch (_) {}
    updateDaypart(currentTimeZone(country));
  }

  function fixHeaderAndMood() {
    const nav = $('.main-nav');
    if (nav) {
      const entries = [...nav.querySelectorAll('[data-view-button="entry"]')];
      entries.slice(1).forEach((button) => button.remove());
      const entry = nav.querySelector('[data-view-button="entry"]');
      if (entry) entry.textContent = 'New Entry';
      const books = [...nav.querySelectorAll('[data-view-button="diary"]')];
      books.forEach((button) => { button.dataset.viewButton = 'book'; button.textContent = 'My Journal'; });
      const insights = nav.querySelector('[data-view-button="insights"]');
      if (insights) insights.textContent = 'Dream Insights';
    }
    const topbar = $('.topbar');
    const account = $('.account-controls');
    if (topbar && account) topbar.append(account);

    const mood = $('#dream-mood');
    if (mood) {
      [...mood.options].forEach((option) => { if (option.value === 'Dreamy') option.remove(); });
      if (![...mood.options].some((option) => option.value === 'Neutral')) {
        const neutral = document.createElement('option'); neutral.value = 'Neutral'; neutral.textContent = 'Neutral'; mood.prepend(neutral);
      }
      if (!mood.value) mood.value = 'Neutral';
    }
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Array.isArray(saved.dreams)) {
        let changed = false;
        saved.dreams = saved.dreams.map((dream) => {
          if (!dream.mood || dream.mood === 'Dreamy') { changed = true; return { ...dream, mood: 'Neutral' }; }
          return dream;
        });
        if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      }
    } catch (_) {}
  }

  installDaypartStyles();
  addCountryPicker();
  fixHeaderAndMood();
  window.setInterval(() => updateDaypart(currentTimeZone()), 60_000);
  document.addEventListener('click', () => setTimeout(fixHeaderAndMood, 0), true);
})();

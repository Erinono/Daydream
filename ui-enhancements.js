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

  function svgBackground(svg) {
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function installDaypartStyles() {
    if (document.querySelector('#daypart-background-styles')) return;

    // Crisp-edged SVG rectangles create small, tiled-looking pixel-art scenes.
    const sunrise = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect width="320" height="180" fill="#d5badb"/><path fill="#e9bfd0" d="M0 42h320v38H0z"/><path fill="#f3c7b5" d="M0 80h320v38H0z"/><path fill="#f8ddba" d="M0 118h320v62H0z"/><path fill="#fff0bf" d="M250 27h24v8h8v24h-8v8h-24v-8h-8V35h8z"/><path fill="#fff0bf" d="M246 15h8v12h-8zm32 12h12v8h-12zm-40 24h12v8h-12zm40 16h8v12h-8zm-32 0h8v8h-8z"/><path fill="#f6dce1" d="M35 52h24v8h8v8H27v-8h8zm13-8h24v8H48zM116 73h24v8h8v8h-40v-8h8zm13-8h24v8h-24z"/><path fill="#a99cbd" d="M0 128h40v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v-8h24v60H0z"/><path fill="#817eaa" d="M0 145h32v-8h32v-8h24v8h24v8h32v-8h32v-8h24v8h24v8h32v-8h32v-8h32v51H0z"/><path fill="#6d7897" d="M0 162h56v-8h32v8h32v-8h40v8h40v-8h32v8h40v-8h48v26H0z"/></svg>`;
    const daylight = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect width="320" height="180" fill="#91c9e6"/><path fill="#b7dcea" d="M0 54h320v48H0z"/><path fill="#d5e8dc" d="M0 102h320v30H0z"/><path fill="#b9d1a5" d="M0 132h320v48H0z"/><path fill="#fff1b7" d="M247 20h24v8h8v24h-8v8h-24v-8h-8V28h8z"/><path fill="#fff1b7" d="M243 8h8v12h-8zm32 12h12v8h-12zm-40 24h12v8h-12zm40 16h8v12h-8zm-32 0h8v8h-8z"/><path fill="#f4fbf7" d="M38 52h24v8h8v8H30v-8h8zm12-8h24v8H50zm115 20h24v8h8v8h-40v-8h8zm12-8h24v8h-24z"/><path fill="#829e9d" d="M0 126h48v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v-8h24v54H0z"/><path fill="#71927f" d="M0 145h32v-8h32v-8h24v8h24v8h32v-8h32v-8h24v8h24v8h32v-8h32v-8h32v51H0z"/><path fill="#5d806e" d="M0 164h56v-8h32v8h32v-8h40v8h40v-8h32v8h40v-8h48v24H0z"/></svg>`;
    const evening = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect width="320" height="180" fill="#34375f"/><path fill="#4c4a78" d="M0 54h320v42H0z"/><path fill="#806486" d="M0 96h320v32H0z"/><path fill="#bd7b88" d="M0 128h320v22H0z"/><path fill="#e3a18a" d="M0 150h320v30H0z"/><path fill="#fff0cf" d="M244 25h8v-8h16v8h8v8h8v16h-8v8h-8v8h-16v-8h-8v-8h-8V33h8z"/><path fill="#34375f" d="M260 25h8v-8h16v8h8v8h-8v8h-8v8h-16v-8h-8v-8h8z"/><path fill="#fff3d4" d="M37 24h4v4h-4zm57 28h4v4h-4zm48-32h4v4h-4zm29 42h4v4h-4zm49-30h4v4h-4zm68 12h4v4h-4zm-19 35h4v4h-4zm-199-8h4v4h-4z"/><path fill="#564c75" d="M0 132h40v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v-8h32v48H0z"/><path fill="#383b61" d="M0 150h32v-8h24v8h24v-8h24v8h32v-8h24v8h24v-8h24v8h32v-8h24v8h24v-8h32v38H0z"/><path fill="#292e51" d="M0 167h48v-8h24v8h40v-8h32v8h40v-8h24v8h40v-8h32v8h40v13H0z"/></svg>`;

    const style = document.createElement('style');
    style.id = 'daypart-background-styles';
    style.textContent = `
      body.pixel-dream-theme {
        background-attachment: fixed !important;
        background-position: center center !important;
        background-repeat: no-repeat !important;
        background-size: cover !important;
        transition: background-color 1s ease;
      }
      body.pixel-dream-theme.daypart-morning { background-color: #e9c5d2 !important; background-image: ${svgBackground(sunrise)} !important; }
      body.pixel-dream-theme.daypart-afternoon { background-color: #b7dcea !important; background-image: ${svgBackground(daylight)} !important; }
      body.pixel-dream-theme.daypart-evening { background-color: #403b68 !important; background-image: ${svgBackground(evening)} !important; }
      @media (prefers-reduced-motion: reduce) { body.pixel-dream-theme { transition: none; } }
    `;
    document.head.append(style);
  }

  // Country defaults use the country's principal/capital time zone. UTC remains available.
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
    try { const region = new Intl.Locale(navigator.language || 'en').region; if (region && COUNTRY_ZONES.has(region)) return region; } catch (_) {}
    let deviceZone = 'UTC';
    try { deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) {}
    return COUNTRIES.find(([, zone]) => zone === deviceZone)?.[0] || 'UTC';
  }
  function currentCountry() {
    try { const saved = localStorage.getItem(COUNTRY_KEY); if (saved === 'UTC' || COUNTRY_ZONES.has(saved)) return saved; } catch (_) {}
    return browserCountry();
  }
  function currentTimeZone(country = currentCountry()) {
    if (country === 'UTC') return 'UTC';
    const zone = COUNTRY_ZONES.get(country);
    if (zone) return zone;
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
    try { hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value); }
    catch (_) { hour = new Date().getHours(); }
    const part = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';
    document.body.classList.remove('daypart-morning', 'daypart-afternoon', 'daypart-evening');
    document.body.classList.add(`daypart-${part}`);
    if (title) {
      const greeting = part === 'morning' ? 'Good morning, ' : part === 'afternoon' ? 'Good afternoon, ' : 'Good evening, ';
      if (title.firstChild && title.firstChild.nodeType === Node.TEXT_NODE) title.firstChild.nodeValue = greeting;
      else title.insertBefore(document.createTextNode(greeting), title.firstChild);
    }
  }
  function addCountryPicker() {
    const intro = $('.welcome-row > div:first-child');
    if (!intro || $('#time-zone-form')) return;
    const form = document.createElement('form'); form.id = 'time-zone-form'; form.className = 'time-zone-setting';
    const label = document.createElement('label'); label.className = 'field-label'; label.htmlFor = 'country-select'; label.textContent = 'Your country';
    const select = document.createElement('select'); select.id = 'country-select'; select.className = 'text-input time-zone-select'; select.setAttribute('aria-label', 'Choose your country to set your local time');
    const displayNames = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' });
    const utc = document.createElement('option'); utc.value = 'UTC'; utc.textContent = 'UTC (no country)'; select.append(utc);
    [...COUNTRIES].sort((a, b) => countryLabel(a[0], displayNames).localeCompare(countryLabel(b[0], displayNames))).forEach(([code]) => {
      const option = document.createElement('option'); option.value = code; option.textContent = countryLabel(code, displayNames); select.append(option);
    });
    const status = document.createElement('p'); status.id = 'country-time-zone-status'; status.className = 'time-zone-help'; status.setAttribute('aria-live', 'polite');
    const country = currentCountry(); select.value = country; status.textContent = `Using ${currentTimeZone(country)} time`; form.append(label, select, status); intro.append(form);
    select.addEventListener('change', () => {
      const chosen = select.value; const zone = currentTimeZone(chosen);
      try { localStorage.setItem(COUNTRY_KEY, chosen); localStorage.setItem(TIME_ZONE_KEY, zone); } catch (_) {}
      const dreamDate = $('#dream-date'); if (dreamDate) dreamDate.value = zoneDateString(zone);
      status.textContent = `Using ${zone} time`; updateDaypart(zone);
    });
    try { localStorage.setItem(COUNTRY_KEY, country); localStorage.setItem(TIME_ZONE_KEY, currentTimeZone(country)); } catch (_) {}
    updateDaypart(currentTimeZone(country));
  }
  function fixHeaderAndMood() {
    const nav = $('.main-nav');
    if (nav) {
      const entries = [...nav.querySelectorAll('[data-view-button="entry"]')]; entries.slice(1).forEach((button) => button.remove());
      const entry = nav.querySelector('[data-view-button="entry"]'); if (entry) entry.textContent = 'New Entry';
      [...nav.querySelectorAll('[data-view-button="diary"]')].forEach((button) => { button.dataset.viewButton = 'book'; button.textContent = 'My Journal'; });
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
      if (Array.isArray(saved.dreams)) {
        let changed = false;
        saved.dreams = saved.dreams.map((dream) => { if (!dream.mood || dream.mood === 'Dreamy') { changed = true; return { ...dream, mood: 'Neutral' }; } return dream; });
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

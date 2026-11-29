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

  // Country defaults use a representative local zone. UTC is available as an explicit choice.
  const COUNTRY_CODES = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(' ');

  const COUNTRY_ZONES = {
    AD:'Europe/Andorra', AE:'Asia/Dubai', AF:'Asia/Kabul', AG:'America/Antigua', AI:'America/Anguilla', AL:'Europe/Tirane', AM:'Asia/Yerevan', AO:'Africa/Luanda', AQ:'Antarctica/McMurdo', AR:'America/Argentina/Buenos_Aires', AS:'Pacific/Pago_Pago', AT:'Europe/Vienna', AU:'Australia/Sydney', AW:'America/Aruba', AX:'Europe/Mariehamn', AZ:'Asia/Baku',
    BA:'Europe/Sarajevo', BB:'America/Barbados', BD:'Asia/Dhaka', BE:'Europe/Brussels', BF:'Africa/Ouagadougou', BG:'Europe/Sofia', BH:'Asia/Bahrain', BI:'Africa/Bujumbura', BJ:'Africa/Porto-Novo', BL:'America/St_Barthelemy', BM:'Atlantic/Bermuda', BN:'Asia/Brunei', BO:'America/La_Paz', BQ:'America/Kralendijk', BR:'America/Sao_Paulo', BS:'America/Nassau', BT:'Asia/Thimphu', BV:'Europe/Oslo', BW:'Africa/Gaborone', BY:'Europe/Minsk', BZ:'America/Belize',
    CA:'America/Toronto', CC:'Indian/Cocos', CD:'Africa/Kinshasa', CF:'Africa/Bangui', CG:'Africa/Brazzaville', CH:'Europe/Zurich', CI:'Africa/Abidjan', CK:'Pacific/Rarotonga', CL:'America/Santiago', CM:'Africa/Douala', CN:'Asia/Shanghai', CO:'America/Bogota', CR:'America/Costa_Rica', CU:'America/Havana', CV:'Atlantic/Cape_Verde', CW:'America/Curacao', CX:'Indian/Christmas', CY:'Asia/Nicosia', CZ:'Europe/Prague',
    DE:'Europe/Berlin', DJ:'Africa/Djibouti', DK:'Europe/Copenhagen', DM:'America/Dominica', DO:'America/Santo_Domingo', DZ:'Africa/Algiers', EC:'America/Guayaquil', EE:'Europe/Tallinn', EG:'Africa/Cairo', ER:'Africa/Asmara', ES:'Europe/Madrid', ET:'Africa/Addis_Ababa', FI:'Europe/Helsinki', FJ:'Pacific/Fiji', FK:'Atlantic/Stanley', FM:'Pacific/Chuuk', FO:'Atlantic/Faroe', FR:'Europe/Paris', GA:'Africa/Libreville', GB:'Europe/London', GD:'America/Grenada', GE:'Asia/Tbilisi', GF:'America/Cayenne', GG:'Europe/Guernsey', GH:'Africa/Accra', GI:'Europe/Gibraltar', GL:'America/Nuuk', GM:'Africa/Banjul', GN:'Africa/Conakry', GP:'America/Guadeloupe', GQ:'Africa/Malabo', GR:'Europe/Athens', GT:'America/Guatemala', GU:'Pacific/Guam', GW:'Africa/Bissau', GY:'America/Guyana',
    HK:'Asia/Hong_Kong', HN:'America/Tegucigalpa', HR:'Europe/Zagreb', HT:'America/Port-au-Prince', HU:'Europe/Budapest', ID:'Asia/Jakarta', IE:'Europe/Dublin', IL:'Asia/Jerusalem', IM:'Europe/Isle_of_Man', IN:'Asia/Kolkata', IQ:'Asia/Baghdad', IR:'Asia/Tehran', IS:'Atlantic/Reykjavik', IT:'Europe/Rome', JE:'Europe/Jersey', JM:'America/Jamaica', JO:'Asia/Amman', JP:'Asia/Tokyo', KE:'Africa/Nairobi', KG:'Asia/Bishkek', KH:'Asia/Phnom_Penh', KI:'Pacific/Tarawa', KM:'Indian/Comoro', KN:'America/St_Kitts', KR:'Asia/Seoul', KW:'Asia/Kuwait', KY:'America/Cayman', KZ:'Asia/Almaty', LA:'Asia/Vientiane', LB:'Asia/Beirut', LC:'America/St_Lucia', LI:'Europe/Vaduz', LK:'Asia/Colombo', LR:'Africa/Monrovia', LS:'Africa/Maseru', LT:'Europe/Vilnius', LU:'Europe/Luxembourg', LV:'Europe/Riga', LY:'Africa/Tripoli', MA:'Africa/Casablanca', MC:'Europe/Monaco', MD:'Europe/Chisinau', ME:'Europe/Podgorica', MF:'America/Marigot', MG:'Indian/Antananarivo', MH:'Pacific/Majuro', MK:'Europe/Skopje', ML:'Africa/Bamako', MM:'Asia/Yangon', MN:'Asia/Ulaanbaatar', MO:'Asia/Macau', MP:'Pacific/Saipan', MQ:'America/Martinique', MR:'Africa/Nouakchott', MS:'America/Montserrat', MT:'Europe/Malta', MU:'Indian/Mauritius', MV:'Indian/Maldives', MW:'Africa/Blantyre', MX:'America/Mexico_City', MY:'Asia/Kuala_Lumpur', MZ:'Africa/Maputo', NA:'Africa/Windhoek', NC:'Pacific/Noumea', NE:'Africa/Niamey', NF:'Pacific/Norfolk', NG:'Africa/Lagos', NI:'America/Managua', NL:'Europe/Amsterdam', NO:'Europe/Oslo', NP:'Asia/Kathmandu', NR:'Pacific/Nauru', NU:'Pacific/Niue', NZ:'Pacific/Auckland', OM:'Asia/Muscat', PA:'America/Panama', PE:'America/Lima', PF:'Pacific/Tahiti', PG:'Pacific/Port_Moresby', PH:'Asia/Manila', PK:'Asia/Karachi', PL:'Europe/Warsaw', PM:'America/Miquelon', PN:'Pacific/Pitcairn', PR:'America/Puerto_Rico', PS:'Asia/Gaza', PT:'Europe/Lisbon', PW:'Pacific/Palau', PY:'America/Asuncion', QA:'Asia/Qatar', RE:'Indian/Reunion', RO:'Europe/Bucharest', RS:'Europe/Belgrade', RU:'Europe/Moscow', RW:'Africa/Kigali', SA:'Asia/Riyadh', SB:'Pacific/Guadalcanal', SC:'Indian/Mahe', SD:'Africa/Khartoum', SE:'Europe/Stockholm', SG:'Asia/Singapore', SH:'Atlantic/St_Helena', SI:'Europe/Ljubljana', SJ:'Arctic/Longyearbyen', SK:'Europe/Bratislava', SL:'Africa/Freetown', SM:'Europe/San_Marino', SN:'Africa/Dakar', SO:'Africa/Mogadishu', SR:'America/Paramaribo', SS:'Africa/Juba', ST:'Africa/Sao_Tome', SV:'America/El_Salvador', SX:'America/Lower_Princes', SY:'Asia/Damascus', SZ:'Africa/Mbabane', TC:'America/Grand_Turk', TD:'Africa/Ndjamena', TG:'Africa/Lome', TH:'Asia/Bangkok', TJ:'Asia/Dushanbe', TK:'Pacific/Fakaofo', TL:'Asia/Dili', TM:'Asia/Ashgabat', TN:'Africa/Tunis', TO:'Pacific/Tongatapu', TR:'Europe/Istanbul', TT:'America/Port_of_Spain', TV:'Pacific/Funafuti', TW:'Asia/Taipei', TZ:'Africa/Dar_es_Salaam', UA:'Europe/Kyiv', UG:'Africa/Kampala', US:'America/New_York', UY:'America/Montevideo', UZ:'Asia/Tashkent', VA:'Europe/Vatican', VC:'America/St_Vincent', VE:'America/Caracas', VG:'America/Tortola', VI:'America/St_Thomas', VN:'Asia/Ho_Chi_Minh', VU:'Pacific/Efate', WF:'Pacific/Wallis', WS:'Pacific/Apia', YE:'Asia/Aden', YT:'Indian/Mayotte', ZA:'Africa/Johannesburg', ZM:'Africa/Lusaka', ZW:'Africa/Harare'
  };

  // Pixel illustrations are applied inline with !important so the app's base
  // theme stylesheet cannot accidentally cover them.
  function makePixelScene(kind) {
    const scenes = {
      morning: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" shape-rendering="crispEdges"><rect width="320" height="180" fill="#c7b9dc"/><path fill="#e6bfd5" d="M0 42h320v38H0z"/><path fill="#f2c6b6" d="M0 80h320v38H0z"/><path fill="#f7dfbf" d="M0 118h320v62H0z"/><path fill="#fff0bf" d="M250 27h24v8h8v24h-8v8h-24v-8h-8V35h8zM246 15h8v12h-8zm32 12h12v8h-12zm-40 24h12v8h-12zm40 16h8v12h-8z"/><path fill="#f7e0e5" d="M35 52h24v8h8v8H27v-8h8zm13-8h24v8H48zm115 20h24v8h8v8h-40v-8h8zm13-8h24v8h-24z"/><path fill="#9d93b8" d="M0 128h40v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v-8h32v52H0z"/><path fill="#746f98" d="M0 148h32v-8h32v-8h24v8h24v8h32v-8h32v-8h24v8h24v8h32v-8h32v-8h32v48H0z"/><path fill="#605e83" d="M0 166h56v-8h32v8h32v-8h40v8h40v-8h32v8h40v-8h48v22H0z"/></svg>`,
      afternoon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" shape-rendering="crispEdges"><rect width="320" height="180" fill="#8fc7e2"/><path fill="#b7dce8" d="M0 50h320v52H0z"/><path fill="#d5e7d8" d="M0 102h320v30H0z"/><path fill="#b6d09f" d="M0 132h320v48H0z"/><path fill="#fff1b7" d="M248 18h24v8h8v24h-8v8h-24v-8h-8V26h8zM244 6h8v12h-8zm32 12h12v8h-12zm-40 24h12v8h-12zm40 16h8v12h-8z"/><path fill="#f8fcf4" d="M32 52h24v8h8v8H24v-8h8zm12-8h24v8H44zm145 12h24v8h8v8h-40v-8h8zm12-8h24v8h-24z"/><path fill="#89a9a0" d="M0 126h48v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v-8h32v52H0z"/><path fill="#6f967d" d="M0 146h32v-8h32v-8h24v8h24v8h32v-8h32v-8h24v8h24v8h32v-8h32v-8h32v48H0z"/><path fill="#587d69" d="M0 166h56v-8h32v8h32v-8h40v8h40v-8h32v8h40v-8h48v22H0z"/></svg>`,
      evening: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" shape-rendering="crispEdges"><rect width="320" height="180" fill="#30365d"/><path fill="#494a79" d="M0 52h320v44H0z"/><path fill="#796488" d="M0 96h320v32H0z"/><path fill="#bd7c8b" d="M0 128h320v22H0z"/><path fill="#e3a18f" d="M0 150h320v30H0z"/><path fill="#fff0cf" d="M242 28h8v-8h16v8h8v8h8v16h-8v8h-8v8h-16v-8h-8v-8h-8V36h8z"/><path fill="#30365d" d="M258 28h8v-8h16v8h8v8h-8v8h-8v8h-16v-8h-8v-8h8z"/><path fill="#fff5de" d="M35 24h4v4h-4zm57 28h4v4h-4zm48-32h4v4h-4zm29 42h4v4h-4zm49-30h4v4h-4zm68 12h4v4h-4zm-19 35h4v4h-4zm-199-8h4v4h-4z"/><path fill="#564e75" d="M0 132h40v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v8h24v-8h24v-8h24v8h24v-8h32v48H0z"/><path fill="#383d63" d="M0 151h32v-8h24v8h24v-8h24v8h32v-8h24v8h24v-8h24v8h32v-8h24v8h24v-8h32v37H0z"/><path fill="#292f52" d="M0 168h48v-8h24v8h40v-8h32v8h40v-8h24v8h40v-8h32v8h40v12H0z"/></svg>`
    };
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(scenes[kind])}`;
  }

  function updateDaypart(zone = currentTimeZone()) {
    let hour;
    try {
      hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value);
    } catch (_) { hour = new Date().getHours(); }
    const part = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';
    document.body.classList.remove('daypart-morning', 'daypart-afternoon', 'daypart-evening');
    document.body.classList.add(`daypart-${part}`);
    document.body.style.setProperty('background-color', part === 'morning' ? '#e6bfd5' : part === 'afternoon' ? '#b7dce8' : '#30365d', 'important');
    document.body.style.setProperty('background-image', `url("${makePixelScene(part)}")`, 'important');
    document.body.style.setProperty('background-position', 'center center', 'important');
    document.body.style.setProperty('background-repeat', 'no-repeat', 'important');
    document.body.style.setProperty('background-size', 'cover', 'important');
    document.body.style.setProperty('background-attachment', 'fixed', 'important');

    const title = $('#welcome-title');
    if (title) {
      const greeting = part === 'morning' ? 'Good morning, ' : part === 'afternoon' ? 'Good afternoon, ' : 'Good evening, ';
      if (title.firstChild && title.firstChild.nodeType === Node.TEXT_NODE) title.firstChild.nodeValue = greeting;
      else title.insertBefore(document.createTextNode(greeting), title.firstChild);
    }
  }

  function countryLabel(code, names) {
    try { return names.of(code) || code; } catch (_) { return code; }
  }
  function browserCountry() {
    try { const region = new Intl.Locale(navigator.language || 'en').region; if (region && COUNTRY_CODES.includes(region)) return region; } catch (_) {}
    let zone = 'UTC';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) {}
    return Object.entries(COUNTRY_ZONES).find(([, candidate]) => candidate === zone)?.[0] || 'UTC';
  }
  function currentCountry() {
    try { const saved = localStorage.getItem(COUNTRY_KEY); if (saved === 'UTC' || COUNTRY_CODES.includes(saved)) return saved; } catch (_) {}
    return browserCountry();
  }
  function currentTimeZone(country = currentCountry()) {
    if (country === 'UTC') return 'UTC';
    return COUNTRY_ZONES[country] || 'UTC';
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
  function addCountryPicker() {
    const intro = $('.welcome-row > div:first-child');
    if (!intro || $('#time-zone-form')) return;
    const form = document.createElement('form'); form.id = 'time-zone-form'; form.className = 'time-zone-setting';
    const label = document.createElement('label'); label.className = 'field-label'; label.htmlFor = 'country-select'; label.textContent = 'Your country';
    const select = document.createElement('select'); select.id = 'country-select'; select.className = 'text-input time-zone-select'; select.setAttribute('aria-label', 'Choose your country to set your local time');
    const names = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' });
    const utc = document.createElement('option'); utc.value = 'UTC'; utc.textContent = 'UTC (no country)'; select.append(utc);
    COUNTRY_CODES.slice().sort((a, b) => countryLabel(a, names).localeCompare(countryLabel(b, names))).forEach((code) => {
      const option = document.createElement('option'); option.value = code; option.textContent = countryLabel(code, names); select.append(option);
    });
    const status = document.createElement('p'); status.className = 'time-zone-help'; status.setAttribute('aria-live', 'polite');
    const country = currentCountry(); select.value = country; status.textContent = `Using ${currentTimeZone(country)} time`; form.append(label, select, status); intro.append(form);
    select.addEventListener('change', () => {
      const chosen = select.value; const zone = currentTimeZone(chosen);
      try { localStorage.setItem(COUNTRY_KEY, chosen); localStorage.setItem(TIME_ZONE_KEY, zone); } catch (_) {}
      const dateInput = $('#dream-date'); if (dateInput) dateInput.value = zoneDateString(zone);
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

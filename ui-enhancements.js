(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
  const COUNTRY_KEY = 'daydream-country-v1';
  const TIME_ZONE_KEY = 'daydream-time-zone-v1';
  const $ = (selector) => document.querySelector(selector);

  // Load layout rules even if the cached page still has an older stylesheet.
  if (!document.querySelector('link[data-ui-tweaks]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'ui-tweaks.css';
    link.dataset.uiTweaks = 'true';
    document.head.append(link);
  }

  const pickerStyles = document.createElement('style');
  pickerStyles.textContent = `
    .time-zone-setting { display:block !important; margin-top:14px; max-width:440px; }
    .time-zone-setting .field-label { display:block; margin:10px 0 5px; }
    .time-zone-setting .time-zone-select { display:block; width:100%; min-height:40px; }
    .time-zone-help { margin:6px 0 0; color:var(--muted,#7777a7); font-size:14px; }
  `;
  document.head.append(pickerStyles);

  const COUNTRY_CODES = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(' ');

  // Representative zones for country defaults; users can select any IANA zone below.
  const COUNTRY_ZONES = {
    AD:'Europe/Andorra', AE:'Asia/Dubai', AF:'Asia/Kabul', AG:'America/Antigua', AI:'America/Anguilla', AL:'Europe/Tirane', AM:'Asia/Yerevan', AO:'Africa/Luanda', AR:'America/Argentina/Buenos_Aires', AS:'Pacific/Pago_Pago', AT:'Europe/Vienna', AU:'Australia/Sydney', AW:'America/Aruba', AZ:'Asia/Baku',
    BA:'Europe/Sarajevo', BB:'America/Barbados', BD:'Asia/Dhaka', BE:'Europe/Brussels', BF:'Africa/Ouagadougou', BG:'Europe/Sofia', BH:'Asia/Bahrain', BI:'Africa/Bujumbura', BJ:'Africa/Porto-Novo', BM:'Atlantic/Bermuda', BN:'Asia/Brunei', BO:'America/La_Paz', BR:'America/Sao_Paulo', BS:'America/Nassau', BT:'Asia/Thimphu', BW:'Africa/Gaborone', BY:'Europe/Minsk', BZ:'America/Belize',
    CA:'America/Toronto', CD:'Africa/Kinshasa', CF:'Africa/Bangui', CG:'Africa/Brazzaville', CH:'Europe/Zurich', CI:'Africa/Abidjan', CL:'America/Santiago', CM:'Africa/Douala', CN:'Asia/Shanghai', CO:'America/Bogota', CR:'America/Costa_Rica', CU:'America/Havana', CV:'Atlantic/Cape_Verde', CW:'America/Curacao', CY:'Asia/Nicosia', CZ:'Europe/Prague',
    DE:'Europe/Berlin', DK:'Europe/Copenhagen', DO:'America/Santo_Domingo', DZ:'Africa/Algiers', EC:'America/Guayaquil', EE:'Europe/Tallinn', EG:'Africa/Cairo', ES:'Europe/Madrid', ET:'Africa/Addis_Ababa', FI:'Europe/Helsinki', FJ:'Pacific/Fiji', FR:'Europe/Paris', GB:'Europe/London', GH:'Africa/Accra', GR:'Europe/Athens', GT:'America/Guatemala', HK:'Asia/Hong_Kong', HR:'Europe/Zagreb', HU:'Europe/Budapest',
    ID:'Asia/Jakarta', IE:'Europe/Dublin', IL:'Asia/Jerusalem', IN:'Asia/Kolkata', IQ:'Asia/Baghdad', IR:'Asia/Tehran', IS:'Atlantic/Reykjavik', IT:'Europe/Rome', JM:'America/Jamaica', JO:'Asia/Amman', JP:'Asia/Tokyo', KE:'Africa/Nairobi', KR:'Asia/Seoul', KW:'Asia/Kuwait', KZ:'Asia/Almaty', LB:'Asia/Beirut', LK:'Asia/Colombo', LT:'Europe/Vilnius', LU:'Europe/Luxembourg', LV:'Europe/Riga',
    MA:'Africa/Casablanca', MD:'Europe/Chisinau', ME:'Europe/Podgorica', MG:'Indian/Antananarivo', MK:'Europe/Skopje', MM:'Asia/Yangon', MN:'Asia/Ulaanbaatar', MO:'Asia/Macau', MT:'Europe/Malta', MU:'Indian/Mauritius', MV:'Indian/Maldives', MX:'America/Mexico_City', MY:'Asia/Kuala_Lumpur', MZ:'Africa/Maputo', NG:'Africa/Lagos', NL:'Europe/Amsterdam', NO:'Europe/Oslo', NP:'Asia/Kathmandu', NZ:'Pacific/Auckland',
    PE:'America/Lima', PH:'Asia/Manila', PK:'Asia/Karachi', PL:'Europe/Warsaw', PT:'Europe/Lisbon', PY:'America/Asuncion', QA:'Asia/Qatar', RO:'Europe/Bucharest', RS:'Europe/Belgrade', RU:'Europe/Moscow', SA:'Asia/Riyadh', SE:'Europe/Stockholm', SG:'Asia/Singapore', SI:'Europe/Ljubljana', SK:'Europe/Bratislava', TH:'Asia/Bangkok', TN:'Africa/Tunis', TR:'Europe/Istanbul', TW:'Asia/Taipei', TZ:'Africa/Dar_es_Salaam', UA:'Europe/Kyiv', UG:'Africa/Kampala', US:'America/New_York', UY:'America/Montevideo', UZ:'Asia/Tashkent', VE:'America/Caracas', VN:'Asia/Ho_Chi_Minh', ZA:'Africa/Johannesburg', ZM:'Africa/Lusaka', ZW:'Africa/Harare'
  };

  function supportedTimeZones() {
    try {
      if (typeof Intl.supportedValuesOf === 'function') return ['UTC', ...Intl.supportedValuesOf('timeZone').filter((zone) => zone !== 'UTC')];
    } catch (_) {}
    return ['UTC', 'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'];
  }
  function displayCountry(code, names) {
    try { return names.of(code) || code; } catch (_) { return code; }
  }
  function deviceCountry() {
    try {
      const region = new Intl.Locale(navigator.language || 'en').region;
      if (region && COUNTRY_CODES.includes(region)) return region;
    } catch (_) {}
    const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    return Object.entries(COUNTRY_ZONES).find(([, zone]) => zone === deviceZone)?.[0] || 'UTC';
  }
  function selectedCountry() {
    try {
      const saved = localStorage.getItem(COUNTRY_KEY);
      if (saved === 'UTC' || COUNTRY_CODES.includes(saved)) return saved;
    } catch (_) {}
    return deviceCountry();
  }
  function selectedZone(country = selectedCountry()) {
    try {
      const savedZone = localStorage.getItem(TIME_ZONE_KEY);
      if (savedZone && supportedTimeZones().includes(savedZone)) return savedZone;
    } catch (_) {}
    return country === 'UTC' ? 'UTC' : COUNTRY_ZONES[country] || 'UTC';
  }
  function zoneDateString(zone) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const value = (type) => parts.find((part) => part.type === type)?.value;
    return `${value('year')}-${value('month')}-${value('day')}`;
  }
  function updateTimeOfDay(zone) {
    let hour;
    try { hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value); }
    catch (_) { hour = new Date().getHours(); }
    const period = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';
    document.body.classList.remove('daypart-morning', 'daypart-afternoon', 'daypart-evening');
    document.body.classList.add(`daypart-${period}`);
    const heading = $('#welcome-title');
    if (heading) {
      const greeting = period === 'morning' ? 'Good morning, ' : period === 'afternoon' ? 'Good afternoon, ' : 'Good evening, ';
      if (heading.firstChild?.nodeType === Node.TEXT_NODE) heading.firstChild.nodeValue = greeting;
      else heading.insertBefore(document.createTextNode(greeting), heading.firstChild);
    }
  }
  function addTimeZonePicker() {
    const intro = $('.welcome-row > div:first-child');
    if (!intro || $('#time-zone-form')) return;
    const form = document.createElement('form'); form.id = 'time-zone-form'; form.className = 'time-zone-setting';
    const countryLabel = document.createElement('label'); countryLabel.className = 'field-label'; countryLabel.htmlFor = 'country-select'; countryLabel.textContent = 'Your country';
    const countrySelect = document.createElement('select'); countrySelect.id = 'country-select'; countrySelect.className = 'text-input time-zone-select'; countrySelect.setAttribute('aria-label', 'Choose your country');
    const names = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' });
    const utcCountry = document.createElement('option'); utcCountry.value = 'UTC'; utcCountry.textContent = 'UTC (no country)'; countrySelect.append(utcCountry);
    COUNTRY_CODES.slice().sort((a, b) => displayCountry(a, names).localeCompare(displayCountry(b, names))).forEach((code) => {
      const option = document.createElement('option'); option.value = code; option.textContent = displayCountry(code, names); countrySelect.append(option);
    });

    const zoneLabel = document.createElement('label'); zoneLabel.className = 'field-label'; zoneLabel.htmlFor = 'time-zone-select'; zoneLabel.textContent = 'Time zone';
    const zoneSelect = document.createElement('select'); zoneSelect.id = 'time-zone-select'; zoneSelect.className = 'text-input time-zone-select'; zoneSelect.setAttribute('aria-label', 'Choose a time zone');
    const zones = supportedTimeZones();
    zones.forEach((zone) => { const option = document.createElement('option'); option.value = zone; option.textContent = zone.replaceAll('_', ' '); zoneSelect.append(option); });
    const status = document.createElement('p'); status.className = 'time-zone-help'; status.setAttribute('aria-live', 'polite');
    const country = selectedCountry(); countrySelect.value = country; zoneSelect.value = selectedZone(country);
    status.textContent = `Using ${zoneSelect.value} time`;
    form.append(countryLabel, countrySelect, zoneLabel, zoneSelect, status); intro.append(form);

    countrySelect.addEventListener('change', () => {
      const chosenCountry = countrySelect.value;
      const preferredZone = chosenCountry === 'UTC' ? 'UTC' : COUNTRY_ZONES[chosenCountry];
      if (preferredZone && zones.includes(preferredZone)) zoneSelect.value = preferredZone;
      try { localStorage.setItem(COUNTRY_KEY, chosenCountry); } catch (_) {}
      saveZone(zoneSelect.value);
    });
    zoneSelect.addEventListener('change', () => saveZone(zoneSelect.value));
    function saveZone(zone) {
      try { localStorage.setItem(TIME_ZONE_KEY, zone); } catch (_) {}
      status.textContent = `Using ${zone} time`;
      const dateInput = $('#dream-date'); if (dateInput) dateInput.value = zoneDateString(zone);
      updateTimeOfDay(zone);
    }
    try { localStorage.setItem(COUNTRY_KEY, country); localStorage.setItem(TIME_ZONE_KEY, zoneSelect.value); } catch (_) {}
    updateTimeOfDay(zoneSelect.value);
  }
  function removeDuplicateNavigation() {
    const nav = $('.main-nav'); if (!nav) return;
    const entries = [...nav.querySelectorAll('[data-view-button="entry"]')]; entries.slice(1).forEach((button) => button.remove());
    const entry = nav.querySelector('[data-view-button="entry"]'); if (entry) entry.textContent = 'New Entry';
    nav.querySelectorAll('[data-view-button="diary"]').forEach((button) => { button.dataset.viewButton = 'book'; button.textContent = 'My Journal'; });
    const insights = nav.querySelector('[data-view-button="insights"]'); if (insights) insights.textContent = 'Dream Insights';
    const account = $('.account-controls'); if (account && account.parentElement !== $('.topbar')) $('.topbar').append(account);
  }
  function normalizeMood() {
    const mood = $('#dream-mood');
    if (mood) {
      [...mood.options].forEach((option) => { if (option.value === 'Dreamy') option.remove(); });
      if (![...mood.options].some((option) => option.value === 'Neutral')) { const option = document.createElement('option'); option.value = 'Neutral'; option.textContent = 'Neutral'; mood.prepend(option); }
      if (!mood.value) mood.value = 'Neutral';
    }
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (Array.isArray(data.dreams)) {
        let changed = false;
        data.dreams = data.dreams.map((dream) => {
          if (!dream.mood || dream.mood === 'Dreamy') { changed = true; return { ...dream, mood: 'Neutral' }; }
          return dream;
        });
        if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (_) {}
  }

  addTimeZonePicker();
  removeDuplicateNavigation();
  normalizeMood();
  window.setInterval(() => updateTimeOfDay(selectedZone()), 60_000);
})();

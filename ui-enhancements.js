(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
  const TIME_ZONE_KEY = 'daydream-time-zone-v1';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const FALLBACK_MOOD = 'Neutral';

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'ui-tweaks.css';
  document.head.append(css);

  $('.topbar-note')?.remove();
  $('.insights-footer')?.remove();
  $('.account-controls')?.classList.add('account-controls-compact');

  function normalizeMood(value) { return !value || value === 'Dreamy' ? FALLBACK_MOOD : value; }

  function normalizeMoodSelect() {
    const select = $('#dream-mood');
    if (!select) return;
    const current = normalizeMood(select.value);
    [...select.options].forEach((option) => { if (option.value === 'Dreamy') option.remove(); });
    if (![...select.options].some((option) => option.value === FALLBACK_MOOD)) {
      const option = document.createElement('option');
      option.value = FALLBACK_MOOD;
      option.textContent = FALLBACK_MOOD;
      select.prepend(option);
    }
    select.value = current;
    if (!select.value) select.value = FALLBACK_MOOD;
  }

  function getDreams() {
    // Use live app state where available so cloud-loaded entries are reflected too.
    if (typeof data !== 'undefined' && Array.isArray(data.dreams)) return data.dreams;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return Array.isArray(saved.dreams) ? saved.dreams : [];
    } catch { return []; }
  }

  function ensureMoodCard() {
    const stats = $('.stats-grid');
    if (!stats || $('#mood-summary-card')) return;
    const card = document.createElement('article');
    card.className = 'stat-card mood-summary-card';
    card.id = 'mood-summary-card';
    card.innerHTML = '<span class="stat-icon peach-icon" aria-hidden="true">♡</span><p class="stat-label">Dream mood</p><p class="stat-number mood-summary-value" id="mood-summary-value">—</p><p class="stat-caption" id="mood-summary-caption">No mood recorded yet</p>';
    stats.append(card);
  }

  function renderMoodSummary() {
    ensureMoodCard();
    const value = $('#mood-summary-value');
    const caption = $('#mood-summary-caption');
    if (!value || !caption) return;
    const counts = new Map();
    getDreams().forEach((dream) => {
      const mood = normalizeMood(dream.mood);
      counts.set(mood, (counts.get(mood) || 0) + 1);
    });
    if (!counts.size) {
      value.textContent = '—';
      caption.textContent = 'No mood recorded yet';
      return;
    }
    const [mood, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    value.textContent = mood;
    caption.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'} with this mood`;
    value.className = `stat-number mood-summary-value mood-text-${mood.toLowerCase()}`;
  }

  function setupTimeZoneGreeting() {
    const welcome = $('#welcome-title');
    const intro = welcome?.parentElement;
    if (!welcome || !intro || $('#time-zone-form')) return;

    const style = document.createElement('style');
    style.textContent = `
      .time-zone-setting { margin-top: 18px; max-width: 430px; }
      .time-zone-setting .field-label { display: block; margin-bottom: 7px; }
      .time-zone-controls { display: flex; gap: 8px; align-items: stretch; }
      .time-zone-controls .text-input { min-width: 0; flex: 1; }
      .time-zone-help { margin: 7px 0 0; color: var(--muted, #948493); font-size: 12px; line-height: 1.5; }
      @media (max-width: 420px) { .time-zone-controls { align-items: stretch; flex-direction: column; } }
    `;
    document.head.append(style);

    const setting = document.createElement('div');
    setting.className = 'time-zone-setting';
    const form = document.createElement('form');
    form.id = 'time-zone-form';
    const label = document.createElement('label');
    label.className = 'field-label';
    label.htmlFor = 'time-zone-input';
    label.textContent = 'Your time zone';
    const controls = document.createElement('div');
    controls.className = 'time-zone-controls';
    const input = document.createElement('input');
    input.className = 'text-input';
    input.id = 'time-zone-input';
    input.type = 'text';
    input.placeholder = 'e.g. America/New_York';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-describedby', 'time-zone-help time-zone-status');
    const button = document.createElement('button');
    button.className = 'button button-quiet';
    button.type = 'submit';
    button.textContent = 'Set time zone';
    const help = document.createElement('p');
    help.className = 'time-zone-help';
    help.id = 'time-zone-help';
    help.textContent = 'Enter a region such as Europe/London. Your device time zone is used by default.';
    const status = document.createElement('p');
    status.className = 'time-zone-help';
    status.id = 'time-zone-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    controls.append(input, button);
    form.append(label, controls, help, status);
    setting.append(form);
    intro.append(setting);

    const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    let selectedTimeZone = deviceTimeZone;
    try {
      const saved = localStorage.getItem(TIME_ZONE_KEY);
      if (saved) {
        // Only use stored values that remain valid IANA time-zone identifiers.
        new Intl.DateTimeFormat('en', { timeZone: saved });
        selectedTimeZone = saved;
      }
    } catch {
      selectedTimeZone = deviceTimeZone;
    }
    input.value = selectedTimeZone;

    function updateGreeting() {
      let hour;
      try {
        hour = Number(new Intl.DateTimeFormat('en', {
          timeZone: selectedTimeZone,
          hour: '2-digit',
          hourCycle: 'h23'
        }).formatToParts(new Date()).find((part) => part.type === 'hour')?.value);
      } catch {
        selectedTimeZone = deviceTimeZone;
        input.value = selectedTimeZone;
        hour = new Date().getHours();
      }
      const greeting = hour >= 5 && hour < 12 ? 'Good morning, '
        : hour >= 12 && hour < 18 ? 'Good afternoon, ' : 'Good evening, ';
      welcome.firstChild.nodeValue = greeting;
      status.textContent = `Greeting time zone: ${selectedTimeZone}`;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const requestedTimeZone = input.value.trim();
      try {
        new Intl.DateTimeFormat('en', { timeZone: requestedTimeZone });
        selectedTimeZone = requestedTimeZone;
        localStorage.setItem(TIME_ZONE_KEY, selectedTimeZone);
        input.setCustomValidity('');
        updateGreeting();
      } catch {
        input.setCustomValidity('Enter a valid time zone, such as Europe/London or America/New_York.');
        input.reportValidity();
      }
    });

    input.addEventListener('input', () => input.setCustomValidity(''));
    updateGreeting();
    window.setInterval(updateGreeting, 60_000);
  }

  // Normalize older local/cloud journal mood data and keep the old value out of the selector.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (Array.isArray(saved.dreams)) {
      let changed = false;
      saved.dreams = saved.dreams.map((dream) => {
        if (!dream.mood || dream.mood === 'Dreamy') { changed = true; return { ...dream, mood: FALLBACK_MOOD }; }
        return dream;
      });
      if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    }
  } catch (error) { console.warn('Could not normalize saved moods:', error); }
  if (typeof data !== 'undefined' && Array.isArray(data.dreams)) {
    data.dreams = data.dreams.map((dream) => ({ ...dream, mood: normalizeMood(dream.mood) }));
  }

  normalizeMoodSelect();
  document.addEventListener('click', () => setTimeout(normalizeMoodSelect, 0), true);
  $('#dream-form')?.addEventListener('submit', normalizeMoodSelect, true);

  const originalRenderAll = window.renderAll;
  if (typeof originalRenderAll === 'function') {
    window.renderAll = function (...args) {
      const result = originalRenderAll.apply(this, args);
      normalizeMoodSelect();
      renderMoodSummary();
      return result;
    };
  }

  // renderAll now handles app updates. Do not observe the entire insights subtree:
  // adding/removing the mood card while observing can trigger an endless render loop.
  window.addEventListener('storage', renderMoodSummary);
  setupTimeZoneGreeting();
  renderMoodSummary();
})();

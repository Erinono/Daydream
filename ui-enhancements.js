(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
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
  renderMoodSummary();
})();

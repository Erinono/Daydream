(() => {
  const STORAGE_KEY = 'daydream-journal-v1';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const FALLBACK_MOOD = 'Neutral';

  // Add compact account and equal-height heading styles after the app's stylesheets.
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'ui-tweaks.css';
  document.head.append(css);

  // The navigation tagline is intentionally removed from the header.
  $('.topbar-note')?.remove();
  $('.account-controls')?.classList.add('account-controls-compact');

  function normalizeMood(value) {
    return !value || value === 'Dreamy' ? FALLBACK_MOOD : value;
  }

  function normalizeMoodSelect() {
    const select = $('#dream-mood');
    if (!select) return;
    const current = normalizeMood(select.value);
    [...select.options].forEach((option) => {
      if (option.value === 'Dreamy') option.remove();
    });
    if (![...select.options].some((option) => option.value === FALLBACK_MOOD)) {
      const option = document.createElement('option');
      option.value = FALLBACK_MOOD;
      option.textContent = FALLBACK_MOOD;
      select.prepend(option);
    }
    select.value = current;
    if (!select.value) select.value = FALLBACK_MOOD;
  }

  function readDreams() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (!Array.isArray(saved.dreams)) return [];
      let changed = false;
      saved.dreams = saved.dreams.map((dream) => {
        if (dream.mood === 'Dreamy' || !dream.mood) { changed = true; return { ...dream, mood: FALLBACK_MOOD }; }
        return dream;
      });
      if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      return saved.dreams;
    } catch (error) { console.warn('Could not read dream moods:', error); return []; }
  }

  function renderMoodInsights() {
    const view = $('#insights-view');
    if (!view) return;
    let panel = $('#mood-insights');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'mood-insights';
      panel.className = 'panel mood-insights-panel';
      panel.setAttribute('aria-labelledby', 'mood-insights-title');
      const heading = document.createElement('div');
      heading.className = 'panel-heading';
      const group = document.createElement('div');
      const eyebrow = document.createElement('p'); eyebrow.className = 'eyebrow'; eyebrow.textContent = 'FEELINGS THROUGH THE NIGHT';
      const title = document.createElement('h2'); title.id = 'mood-insights-title'; title.textContent = 'Dream moods';
      group.append(eyebrow, title); heading.append(group); panel.append(heading);
      const list = document.createElement('div'); list.id = 'mood-insights-list'; list.className = 'mood-insights-list'; panel.append(list);
      view.append(panel);
    }
    const list = $('#mood-insights-list');
    list.replaceChildren();
    const counts = new Map();
    readDreams().forEach((dream) => {
      const mood = normalizeMood(dream.mood);
      counts.set(mood, (counts.get(mood) || 0) + 1);
    });
    if (!counts.size) {
      const empty = document.createElement('p'); empty.className = 'empty-note';
      empty.textContent = 'Choose a mood when you write a dream to see your feelings take shape here.';
      list.append(empty); return;
    }
    [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([mood, count]) => {
      const row = document.createElement('div'); row.className = 'mood-insight-row';
      const chip = document.createElement('span'); chip.className = `mood-chip mood-${mood.toLowerCase()}`; chip.textContent = `☾ ${mood}`;
      const total = document.createElement('span'); total.className = 'pattern-count'; total.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'}`;
      row.append(chip, total); list.append(row);
    });
  }

  normalizeMoodSelect();
  // Convert older local entries and ensure the legacy selection cannot be saved again.
  readDreams();
  document.addEventListener('click', () => setTimeout(normalizeMoodSelect, 0), true);
  $('#dream-form')?.addEventListener('submit', normalizeMoodSelect, true);
  const dreamList = $('#dream-list');
  if (dreamList) new MutationObserver(() => { normalizeMoodSelect(); renderMoodInsights(); }).observe(dreamList, { childList: true, subtree: true, characterData: true });
  const insights = $('#insights-view');
  if (insights) new MutationObserver(() => { if (!$('#mood-insights')) renderMoodInsights(); }).observe(insights, { childList: true });
  window.addEventListener('storage', renderMoodInsights);
  renderMoodInsights();
})();

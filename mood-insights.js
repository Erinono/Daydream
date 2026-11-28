(() => {
  const $ = (selector) => document.querySelector(selector);
  const MOOD_FALLBACK = 'Neutral';

  // Keep the account control compact and remove the old header tagline.
  document.querySelector('.topbar-note')?.remove();
  const controls = $('.account-controls');
  if (controls) controls.classList.add('account-controls-compact');

  function normalizeMood(value) {
    return !value || value === 'Dreamy' ? MOOD_FALLBACK : value;
  }

  function removeDreamyOption() {
    const mood = $('#dream-mood');
    if (!mood) return;
    [...mood.options].forEach((option) => {
      if (option.value === 'Dreamy') option.remove();
    });
    if (![...mood.options].some((option) => option.value === MOOD_FALLBACK)) {
      const neutral = document.createElement('option');
      neutral.value = MOOD_FALLBACK;
      neutral.textContent = MOOD_FALLBACK;
      mood.prepend(neutral);
    }
    if (!mood.value) mood.value = MOOD_FALLBACK;
  }

  removeDreamyOption();
  // Older saved entries used Dreamy. Map those to Neutral so they remain editable.
  try {
    const saved = JSON.parse(localStorage.getItem('daydream-journal-v1') || '{}');
    if (Array.isArray(saved.dreams)) {
      saved.dreams = saved.dreams.map((dream) => ({ ...dream, mood: normalizeMood(dream.mood) }));
      localStorage.setItem('daydream-journal-v1', JSON.stringify(saved));
    }
  } catch (error) {
    console.warn('Could not update older mood values:', error);
  }

  // Edit handlers may set the removed legacy mood; restore a valid selection after they run.
  document.addEventListener('click', () => setTimeout(() => {
    removeDreamyOption();
    const mood = $('#dream-mood');
    if (mood && !mood.value) mood.value = MOOD_FALLBACK;
  }, 0), true);
  $('#dream-form')?.addEventListener('submit', () => {
    removeDreamyOption();
    const mood = $('#dream-mood');
    if (mood && !mood.value) mood.value = MOOD_FALLBACK;
  }, true);

  const shareDream = window.shareDream;
  if (typeof shareDream === 'function') {
    window.shareDream = (dream) => shareDream({ ...dream, mood: normalizeMood(dream.mood) });
  }

  function readDreams() {
    try {
      const saved = JSON.parse(localStorage.getItem('daydream-journal-v1') || '{}');
      return Array.isArray(saved.dreams) ? saved.dreams : [];
    } catch { return []; }
  }

  function renderMoodInsights() {
    const insights = $('#insights-view');
    if (!insights) return;
    let panel = $('#mood-insights');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'mood-insights';
      panel.className = 'panel mood-insights-panel';
      panel.setAttribute('aria-labelledby', 'mood-insights-title');
      const heading = document.createElement('div');
      heading.className = 'panel-heading';
      const group = document.createElement('div');
      const eyebrow = document.createElement('p');
      eyebrow.className = 'eyebrow';
      eyebrow.textContent = 'FEELINGS THROUGH THE NIGHT';
      const title = document.createElement('h2');
      title.id = 'mood-insights-title';
      title.textContent = 'Dream moods';
      group.append(eyebrow, title);
      heading.append(group);
      panel.append(heading);
      const list = document.createElement('div');
      list.id = 'mood-insights-list';
      list.className = 'mood-insights-list';
      panel.append(list);
      insights.append(panel);
    }
    const list = $('#mood-insights-list');
    list.replaceChildren();
    const counts = new Map();
    readDreams().forEach((dream) => {
      const mood = normalizeMood(dream.mood);
      counts.set(mood, (counts.get(mood) || 0) + 1);
    });
    if (!counts.size) {
      const empty = document.createElement('p');
      empty.className = 'empty-note';
      empty.textContent = 'Choose a mood when you write a dream to see your feelings take shape here.';
      list.append(empty);
      return;
    }
    [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([mood, count]) => {
      const row = document.createElement('div');
      row.className = 'mood-insight-row';
      const chip = document.createElement('span');
      chip.className = `mood-chip mood-${mood.toLowerCase()}`;
      chip.textContent = `☾ ${mood}`;
      const amount = document.createElement('span');
      amount.className = 'pattern-count';
      amount.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'}`;
      row.append(chip, amount);
      list.append(row);
    });
  }

  // Keep the insights panel in sync whenever the journal is re-rendered or cloud data loads.
  const originalRenderAll = window.renderAll;
  if (typeof originalRenderAll === 'function') {
    window.renderAll = function (...args) {
      const result = originalRenderAll.apply(this, args);
      renderMoodInsights();
      return result;
    };
  }
  renderMoodInsights();
})();

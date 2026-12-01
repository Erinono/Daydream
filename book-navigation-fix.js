(() => {
  const $ = (selector) => document.querySelector(selector);
  let pageIndex = 0;
  let searchTerm = '';

  function orderedDreams() {
    let dreams = [];
    try {
      const saved = JSON.parse(localStorage.getItem('daydream-journal-v1') || '{}');
      dreams = Array.isArray(saved.dreams) ? saved.dreams : [];
    } catch { /* Treat invalid local data as an empty journal. */ }

    return dreams.slice().sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || '')) ||
      Number(a.updatedAt || 0) - Number(b.updatedAt || 0)
    );
  }

  function renderBook() {
    const stage = $('#book-stage');
    const counter = $('#book-counter');
    const previous = $('#book-previous');
    const next = $('#book-next');
    if (!stage) return;

    const query = searchTerm.trim().toLocaleLowerCase();
    const filtered = orderedDreams().filter((dream) =>
      !query || [dream.date, dream.title, dream.story, ...(dream.characters || []), ...(dream.places || [])]
        .some((value) => String(value || '').toLocaleLowerCase().includes(query))
    );

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'book-empty';
      empty.textContent = query ? 'No dreams match your search. Try another date or keyword.' : 'Your first dream will be written on these pages.';
      stage.replaceChildren(empty);
      if (counter) counter.textContent = '0 / 0';
      if (previous) previous.disabled = true;
      if (next) next.disabled = true;
      return;
    }

    pageIndex = Math.max(0, Math.min(pageIndex, filtered.length - 1));
    const dream = filtered[pageIndex];
    const page = document.createElement('article');
    page.className = 'book-page';
    page.setAttribute('aria-label', `Dream ${pageIndex + 1} of ${filtered.length}`);
    const add = (tag, className, text) => {
      const element = document.createElement(tag);
      element.className = className;
      element.textContent = String(text ?? '');
      page.append(element);
      return element;
    };

    add('p', 'book-page-number', `✦ ${pageIndex + 1} ✦`);
    add('time', 'book-date', dream.date || '');
    add('h3', 'book-title', dream.title || 'A little dream');
    add('p', 'book-story', dream.story || '');
    const mood = dream.mood || 'Neutral';
    add('span', `mood-chip mood-${String(mood).toLowerCase()}`, `☾ ${mood}`);

    const tags = [...(dream.characters || []), ...(dream.places || [])];
    if (tags.length) {
      const row = document.createElement('div');
      row.className = 'dream-tags book-tags';
      tags.forEach((tag) => {
        const chip = document.createElement('span');
        chip.className = 'dream-tag';
        chip.textContent = String(tag);
        row.append(chip);
      });
      page.append(row);
    }

    const actions = document.createElement('div');
    actions.className = 'book-page-actions';
    [
      ['Edit this page', () => window.editDream?.(dream.id)],
      ['Share this dream', () => window.shareDream?.(dream)],
      ['Delete dream', () => window.deleteDream?.(dream.id)]
    ].forEach(([label, callback]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = label === 'Delete dream' ? 'delete-action' : 'text-action';
      button.textContent = label;
      button.addEventListener('click', callback);
      actions.append(button);
    });
    page.append(actions);
    stage.replaceChildren(page);

    if (counter) counter.textContent = `${pageIndex + 1} / ${filtered.length}`;
    if (previous) previous.disabled = pageIndex === 0;
    if (next) next.disabled = pageIndex >= filtered.length - 1;

    // Keep the existing public-journal share action pointed at the same dream,
    // since that feature indexes its collection newest-first.
    window.publicBookIndex = orderedDreams().length - 1 - orderedDreams().findIndex((entry) => entry.id === dream.id);
  }

  // The earlier enhancement script attaches reversed handlers directly to these
  // buttons. Intercept at document capture so Next consistently moves forward.
  document.addEventListener('click', (event) => {
    const button = event.target.closest('#book-next, #book-previous');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (button.id === 'book-next') pageIndex += 1;
    else pageIndex -= 1;
    renderBook();
  }, true);

  // Preserve journal search while keeping the earliest matching dream as page 1.
  document.addEventListener('input', (event) => {
    if (event.target.id !== 'journal-search') return;
    event.stopImmediatePropagation();
    searchTerm = event.target.value;
    pageIndex = 0;
    renderBook();
  }, true);

  // Existing render wrappers can redraw the journal in reverse order, so apply
  // the corrected renderer after each normal render as well.
  if (typeof window.renderAll === 'function') {
    const originalRenderAll = window.renderAll;
    window.renderAll = function (...args) {
      const result = originalRenderAll.apply(this, args);
      renderBook();
      return result;
    };
  }

  searchTerm = $('#journal-search')?.value || '';
  renderBook();
})();

(() => {
  const $ = (selector) => document.querySelector(selector);
  const moods = ['Shocked', 'Disgusted'];
  const originalRenderAll = window.renderAll;
  let bookQuery = '';
  let publicViewReady = false;

  function dreams() {
    try { return JSON.parse(localStorage.getItem('daydream-journal-v1') || '{}').dreams || []; }
    catch { return []; }
  }
  function escapeText(value) { return String(value || ''); }
  function orderedDreams() {
    return dreams().slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  function renderBookSearch() {
    const stage = $('#book-stage');
    if (!stage) return;
    const term = bookQuery.trim().toLocaleLowerCase();
    const filtered = orderedDreams().filter((dream) => !term || [dream.date, dream.title, dream.story, ...(dream.characters || []), ...(dream.places || [])].some((value) => String(value || '').toLocaleLowerCase().includes(term)));
    const counter = $('#book-counter');
    const previous = $('#book-previous');
    const next = $('#book-next');
    if (!filtered.length) {
      stage.replaceChildren(Object.assign(document.createElement('p'), { className: 'book-empty', textContent: term ? 'No dreams match your search. Try another date or keyword.' : 'Your first dream will be written on these pages.' }));
      if (counter) counter.textContent = '0 / 0';
      if (previous) previous.disabled = true;
      if (next) next.disabled = true;
      return;
    }
    window.publicBookIndex = Math.max(0, Math.min(window.publicBookIndex || 0, filtered.length - 1));
    const index = window.publicBookIndex;
    const dream = filtered[index];
    const page = document.createElement('article'); page.className = 'book-page';
    page.setAttribute('aria-label', `Dream ${index + 1} of ${filtered.length}`);
    const add = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = escapeText(text); page.append(el); return el; };
    add('p', 'book-page-number', `✦ ${String(index + 1).padStart(2, '0')} ✦`);
    add('time', 'book-date', dream.date || '');
    add('h3', 'book-title', dream.title || 'A little dream');
    add('p', 'book-story', dream.story || '');
    add('span', `mood-chip mood-${String(dream.mood || 'Neutral').toLowerCase()}`, `☾ ${dream.mood || 'Neutral'}`);
    const tags = [...(dream.characters || []), ...(dream.places || [])];
    if (tags.length) { const row = document.createElement('div'); row.className = 'dream-tags book-tags'; tags.forEach((tag) => { const chip = document.createElement('span'); chip.className = 'dream-tag'; chip.textContent = tag; row.append(chip); }); page.append(row); }
    const actions = document.createElement('div'); actions.className = 'book-page-actions';
    [['Edit this page', () => window.editDream?.(dream.id)], ['Share this dream', () => window.shareDream?.(dream)], ['Delete dream', () => window.deleteDream?.(dream.id)]].forEach(([label, callback], i) => { const button = document.createElement('button'); button.type = 'button'; button.className = i === 2 ? 'delete-action' : 'text-action'; button.textContent = label; button.addEventListener('click', callback); actions.append(button); });
    page.append(actions); stage.replaceChildren(page);
    if (counter) counter.textContent = `${index + 1} / ${filtered.length}`;
    if (previous) previous.disabled = index >= filtered.length - 1;
    if (next) next.disabled = index <= 0;
  }
  function installSearch() {
    const book = $('#dream-book');
    if (!book || $('#journal-search')) return;
    const label = document.createElement('label'); label.className = 'sr-only'; label.htmlFor = 'journal-search'; label.textContent = 'Search dreams by date or keywords';
    const input = document.createElement('input'); input.id = 'journal-search'; input.className = 'text-input journal-search'; input.type = 'search'; input.placeholder = 'Search dreams by date or keywords…'; input.setAttribute('aria-label', label.textContent);
    input.addEventListener('input', () => { bookQuery = input.value; window.publicBookIndex = 0; renderBookSearch(); });
    const stage = $('#book-stage'); book.insertBefore(label, stage); book.insertBefore(input, stage);
    $('#book-previous')?.addEventListener('click', (event) => { event.stopImmediatePropagation(); window.publicBookIndex = (window.publicBookIndex || 0) + 1; renderBookSearch(); }, true);
    $('#book-next')?.addEventListener('click', (event) => { event.stopImmediatePropagation(); window.publicBookIndex = Math.max(0, (window.publicBookIndex || 0) - 1); renderBookSearch(); }, true);
  }
  function renderYears() {
    const chart = $('.chart-panel');
    if (!chart) return;
    let panel = $('#year-analytics');
    if (!panel) {
      panel = document.createElement('section'); panel.id = 'year-analytics'; panel.className = 'panel year-analytics-panel';
      panel.innerHTML = '<div class="panel-heading"><div><p class="eyebrow">YOUR STORY THROUGH TIME</p><h2>Dreams by year</h2></div></div><div class="year-chart" aria-live="polite"></div>';
      chart.after(panel);
    }
    const list = panel.querySelector('.year-chart'); list.replaceChildren();
    const counts = new Map();
    dreams().forEach((dream) => { const year = String(dream.date || '').slice(0, 4); if (/^\d{4}$/.test(year)) counts.set(year, (counts.get(year) || 0) + 1); });
    [...counts].sort((a, b) => b[0].localeCompare(a[0])).forEach(([year, count]) => { const row = document.createElement('div'); row.className = 'pattern-item'; const label = document.createElement('span'); label.textContent = year; const amount = document.createElement('span'); amount.className = 'pattern-count'; amount.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'}`; row.append(label, amount); list.append(row); });
    if (!counts.size) list.textContent = 'Your yearly dream totals will appear here.';
  }
  function renderEveryPattern() {
    [['#character-list', 'characters'], ['#place-list', 'places']].forEach(([selector, key]) => {
      const list = $(selector); if (!list) return;
      const counts = new Map(); dreams().flatMap((dream) => dream[key] || []).forEach((name) => { const value = String(name).trim(); if (value) counts.set(value, (counts.get(value) || 0) + 1); });
      list.replaceChildren();
      [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).forEach(([name, count]) => { const row = document.createElement('div'); row.className = 'pattern-item'; const label = document.createElement('span'); label.textContent = name; const amount = document.createElement('span'); amount.className = 'pattern-count'; amount.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'}`; row.append(label, amount); list.append(row); });
      if (!counts.size) list.textContent = 'Your stories will reveal this in time.';
    });
  }
  function renderEnhancements() {
    installSearch();
    const mood = $('#dream-mood');
    moods.forEach((name) => { if (mood && ![...mood.options].some((option) => option.value === name)) { const option = document.createElement('option'); option.value = name; option.textContent = name; mood.append(option); } });
    renderBookSearch(); renderYears(); renderEveryPattern();
  }
  if (typeof originalRenderAll === 'function') window.renderAll = function (...args) { const result = originalRenderAll.apply(this, args); renderEnhancements(); return result; };
  document.addEventListener('DOMContentLoaded', renderEnhancements);
  renderEnhancements();

  // Keep the account controls in step with the OAuth callback/session restored by Supabase.
  const authReady = setInterval(() => {
    if (typeof supabase === 'undefined' || !supabase?.auth || typeof setAccountState !== 'function') return;
    clearInterval(authReady);
    supabase.auth.getSession().then(({ data: session }) => {
      if (session?.session?.user) { setAccountState(session.session.user); loadAccountJournal(session.session.user); }
    }).catch((error) => console.warn('Could not restore sign-in session:', error));
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) { setAccountState(session.user); setTimeout(() => loadAccountJournal(session.user), 0); }
      if (event === 'SIGNED_OUT') setAccountState(null);
    });
  }, 100);

  // Public journals use the opt-in table defined in supabase/public-journals.sql.
  function addPublicJournalUI() {
    if (publicViewReady || !$('.topbar') || !$('.main-nav')) return;
    publicViewReady = true;
    const nav = $('.main-nav');
    const button = document.createElement('button'); button.type = 'button'; button.className = 'nav-link'; button.dataset.viewButton = 'public'; button.textContent = 'Public Journals'; nav.append(button);
    const view = document.createElement('section'); view.id = 'public-view'; view.className = 'view hidden'; view.setAttribute('aria-labelledby', 'public-heading');
    view.innerHTML = '<div class="insights-intro"><p class="eyebrow">SHARED STORIES, BY CHOICE</p><h1 id="public-heading">Public journals</h1><p class="supporting-copy">Browse dreams their authors chose to share.</p></div><div class="panel public-profile panel"><h2>Your sharing settings</h2><label class="field-label" for="public-username">Username (duplicates are allowed)</label><input id="public-username" class="text-input" maxlength="40" placeholder="Choose a username"><label class="public-toggle"><input id="public-anonymous" type="checkbox" checked> Hide my username on shared dreams</label><p class="supporting-copy">Only dreams you explicitly add to the public journal are visible.</p><div class="public-share-controls"></div></div><div id="public-dream-list" class="public-dream-list" aria-live="polite"></div>';
    $('#insights-view').after(view);
    button.addEventListener('click', () => { document.querySelectorAll('.view').forEach((section) => section.classList.toggle('hidden', section !== view)); document.querySelectorAll('[data-view-button]').forEach((item) => item.classList.toggle('active', item === button)); history.replaceState(null, '', '#public'); loadPublicDreams(); });
    const navHandler = (event) => { const target = event.target.closest('[data-view-button]'); if (!target || target === button) return; view.classList.add('hidden'); };
    nav.addEventListener('click', navHandler);
    const controls = $('.public-share-controls');
    const shareButton = document.createElement('button'); shareButton.type = 'button'; shareButton.className = 'button button-secondary'; shareButton.textContent = 'Add this dream to my public journal'; shareButton.addEventListener('click', publishCurrentDream); controls.append(shareButton);
  }
  async function loadPublicDreams() {
    const list = $('#public-dream-list'); if (!list) return; list.replaceChildren();
    if (typeof supabase === 'undefined' || !supabase) { list.textContent = 'Public journals need Supabase sign-in and the public-journals SQL setup.'; return; }
    const { data: entries, error } = await supabase.from('public_dreams').select('id, username, anonymous, dream, created_at').order('created_at', { ascending: false }).limit(100);
    if (error) { list.textContent = 'Public journals are not configured yet. Run supabase/public-journals.sql to enable this feature.'; return; }
    if (!entries?.length) { list.textContent = 'No public dreams yet. Be the first to share one.'; return; }
    entries.forEach((entry) => { const card = document.createElement('article'); card.className = 'panel public-dream-card'; const title = document.createElement('h2'); title.textContent = entry.dream?.title || 'A little dream'; const author = document.createElement('p'); author.className = 'public-author'; author.textContent = entry.anonymous ? 'Anonymous dreamer' : (entry.username || 'Dreamer'); const date = document.createElement('time'); date.textContent = entry.dream?.date || ''; const story = document.createElement('p'); story.textContent = entry.dream?.story || ''; card.append(title, author, date, story); list.append(card); });
  }
  async function publishCurrentDream() {
    if (typeof supabase === 'undefined' || !supabase) { showToast('Sign in before sharing a dream publicly.'); return; }
    const { data: auth } = await supabase.auth.getUser(); const user = auth?.user;
    if (!user) { showToast('Sign in before sharing a dream publicly.'); return; }
    const ownDreams = orderedDreams();
    const selected = ownDreams[window.publicBookIndex || 0];
    if (!selected) { showToast('Write a dream before sharing it.'); return; }
    const username = $('#public-username')?.value.trim() || '';
    try { localStorage.setItem('daydream-public-profile', JSON.stringify({ username, anonymous: Boolean($('#public-anonymous')?.checked) })); } catch (_) {}
    const { error } = await supabase.from('public_dreams').insert({ user_id: user.id, username: username || null, anonymous: Boolean($('#public-anonymous')?.checked), dream: { date: selected.date, title: selected.title, story: selected.story, mood: selected.mood, characters: selected.characters || [], places: selected.places || [] } });
    if (error) { showToast('Could not publish. Check public journal SQL setup.'); console.error(error); return; }
    showToast('Dream added to public journals.'); loadPublicDreams();
  }
  addPublicJournalUI();
})();

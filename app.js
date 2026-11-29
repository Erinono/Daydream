const STORAGE_KEY = 'daydream-journal-v1';
const SUPABASE_URL = 'https://rnojsvvrfxievyqatcnl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__6MV4_Y108xJ1_I_J7A3Pg_pTwcsV1I';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const MOODS = ['Neutral', 'Happy', 'Peaceful', 'Bittersweet', 'Sad', 'Scared', 'Angry', 'Confused', 'Excited', 'Other'];
function normalizeMood(value) { return !value || value === 'Dreamy' ? 'Neutral' : value; }
function loadData() {
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); const dreams = Array.isArray(saved.dreams) ? saved.dreams.map((dream) => ({ ...dream, mood: normalizeMood(dream.mood) })) : []; return { dreams, quickNotes: Array.isArray(saved.quickNotes) ? saved.quickNotes : [] }; }
  catch { return { dreams: [], quickNotes: [] }; }
}
let data = loadData();
let toastTimer, saveTimer, supabase, currentUser = null, authMessage, bookIndex = 0;
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (error) { console.error('Could not save this journal:', error); }
  renderAll(); if (currentUser && supabase) { clearTimeout(saveTimer); saveTimer = setTimeout(saveToCloud, 500); }
}
async function saveToCloud() {
  if (!currentUser || !supabase) return;
  setAccountMessage('Saving your journal…');
  const { error } = await supabase.from('journals').upsert({ user_id: currentUser.id, journal_data: data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) { console.error(error); setAccountMessage('Cloud save failed. Your browser still has a local copy.'); showToast('Could not sync your journal.'); }
  else setAccountMessage('Your journal is saved to your account.');
}
function localDateString(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function formatDate(value, options = { month: 'long', day: 'numeric', year: 'numeric' }) {
  if (!value) return ''; const [year, month, day] = value.split('-').map(Number); return new Intl.DateTimeFormat(undefined, options).format(new Date(year, month - 1, day));
}
function parseTags(value) { return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))]; }
function element(tag, className = '', text) { const el = document.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); }
function sortedDreams() { return [...data.dreams].sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || 0) - (a.updatedAt || 0)); }
function shareDream(dream) {
  const details = [...(dream.characters || []), ...(dream.places || [])];
  const text = [`${dream.title || 'A little dream'} — ${formatDate(dream.date)}`, `Mood: ${normalizeMood(dream.mood)}`, '', dream.story, ...(details.length ? ['', `Dream details: ${details.join(', ')}`] : [])].join('\n');
  if (navigator.share) navigator.share({ title: dream.title || 'A little dream', text }).catch((error) => { if (error.name !== 'AbortError') console.error(error); });
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => showToast('Dream copied — ready to share!')).catch(() => showToast('Could not copy dream to clipboard.'));
  else showToast('Sharing is not available in this browser.');
}
function deleteDream(id) {
  const dream = data.dreams.find((entry) => entry.id === id);
  if (!dream || !confirm(`Delete “${dream.title || 'A little dream'}” from ${formatDate(dream.date)}? This cannot be undone.`)) return;
  data.dreams = data.dreams.filter((entry) => entry.id !== id); if ($('#dream-id').value === id) clearEditor(); persist(); showToast('Dream removed from your book.');
}
function addMoodControl() {
  if ($('#dream-mood')) return;
  const wrap = element('div', 'mood-field'); const label = element('label', 'field-label', 'What mood did it leave you with?'); label.htmlFor = 'dream-mood';
  const select = element('select', 'text-input'); select.id = 'dream-mood'; select.required = true;
  MOODS.forEach((mood) => { const option = element('option', '', mood); option.value = mood; select.append(option); });
  select.value = 'Neutral';
  wrap.append(label, select); $('.tag-fields').after(wrap);
}
function renderDreams() {
  const list = $('#dream-list'); list.replaceChildren(); const dream = sortedDreams()[0];
  if (!dream) { list.append(element('p', 'empty-note', 'Your dream stories will find a home here. Write your first one whenever you’re ready.')); return; }
  const card = element('article', 'dream-card'); const top = element('div', 'dream-card-top'); const edit = element('button', 'dream-card-edit'); edit.type = 'button';
  edit.setAttribute('aria-label', `Edit ${dream.title || 'dream'} from ${formatDate(dream.date)}`);
  edit.append(element('h3', 'dream-card-title', dream.title || 'A little dream'), element('time', 'dream-card-date', formatDate(dream.date, { month: 'short', day: 'numeric', year: 'numeric' })));
  edit.addEventListener('click', () => editDream(dream.id)); const actions = element('div', 'recent-dream-actions');
  const share = element('button', 'text-action', 'Share'); share.type = 'button'; share.addEventListener('click', () => shareDream(dream));
  const remove = element('button', 'delete-action dream-delete', 'Delete'); remove.type = 'button'; remove.addEventListener('click', () => deleteDream(dream.id)); actions.append(share, remove);
  top.append(edit, actions); card.append(top, element('p', 'dream-excerpt', dream.story));
  const mood = normalizeMood(dream.mood);
  card.append(element('span', `mood-chip mood-${mood.toLowerCase()}`, `☾ ${mood}`));
  const tags = [...(dream.characters || []), ...(dream.places || [])].slice(0, 4);
  if (tags.length) { const row = element('div', 'dream-tags'); tags.forEach((tag) => row.append(element('span', 'dream-tag', tag))); card.append(row); }
  list.append(card);
}
function ensureBook() {
  let view = $('#book-view');
  if (!view) { view = element('section', 'view hidden'); view.id = 'book-view'; view.setAttribute('aria-label', 'My Journal'); $('#insights-view').before(view); }
  if ($('#dream-book')) { view.append($('#dream-book')); return; }
  const book = element('section', 'panel dream-book-panel'); book.id = 'dream-book'; book.setAttribute('aria-labelledby', 'dream-book-heading');
  const heading = element('div', 'panel-heading'); const group = element('div'); group.append(element('p', 'eyebrow', 'TURN A PAGE, VISIT A DREAM'));
  const title = element('h2', '', 'My Journal'); title.id = 'dream-book-heading'; group.append(title); heading.append(group, element('span', 'heading-icon', '✦')); book.append(heading);
  const stage = element('div', 'book-stage'); stage.id = 'book-stage'; book.append(stage);
  const controls = element('div', 'book-controls');
  const counter = element('span', 'book-counter'); counter.id = 'book-counter'; counter.setAttribute('aria-live', 'polite');
  
function ensureBook() {
  let view = $('#book-view');
  if (!view) { view = element('section', 'view hidden'); view.id = 'book-view'; view.setAttribute('aria-label', 'My Journal'); $('#insights-view').before(view); }
  if ($('#dream-book')) { view.append($('#dream-book')); return; }
  const book = element('section', 'panel dream-book-panel'); book.id = 'dream-book'; book.setAttribute('aria-labelledby', 'dream-book-heading');
  const heading = element('div', 'panel-heading'); const group = element('div'); group.append(element('p', 'eyebrow', 'TURN A PAGE, VISIT A DREAM'));
  const title = element('h2', '', 'My Journal'); title.id = 'dream-book-heading'; group.append(title); heading.append(group, element('span', 'heading-icon', '✦')); book.append(heading);
  const stage = element('div', 'book-stage'); stage.id = 'book-stage'; book.append(stage);
  const controls = element('div', 'book-controls');
  const prev = element('button', 'button button-quiet', '← Previous'); prev.type = 'button'; prev.id = 'book-previous'; prev.addEventListener('click', () => { bookIndex++; renderBook(); });
  const counter = element('span', 'book-counter'); counter.id = 'book-counter'; counter.setAttribute('aria-live', 'polite');
  const next = element('button', 'button button-quiet', 'Next →'); next.type = 'button'; next.id = 'book-next'; next.addEventListener('click', () => { bookIndex--; renderBook(); });
  controls.append(prev, counter, next); book.append(controls); view.append(book);
}
function renderBook() {
  ensureBook(); const stage = $('#book-stage'); stage.replaceChildren(); const dreams = sortedDreams();
  if (!dreams.length) { stage.append(element('div', 'book-empty', 'Your first dream will be written on these pages.')); $('#book-counter').textContent = '0 / 0'; $('#book-previous').disabled = true; $('#book-next').disabled = true; return; }
  bookIndex = Math.max(0, Math.min(bookIndex, dreams.length - 1)); const dream = dreams[bookIndex]; const page = element('article', 'book-page');
  page.setAttribute('aria-label', `Dream ${bookIndex + 1} of ${dreams.length}`); page.append(element('p', 'book-page-number', `✦ ${String(bookIndex + 1).padStart(2, '0')} ✦`));
  page.append(element('time', 'book-date', formatDate(dream.date)), element('h3', 'book-title', dream.title || 'A little dream'), element('p', 'book-story', dream.story));
  page.append(element('span', `mood-chip mood-${normalizeMood(dream.mood).toLowerCase()}`, `☾ ${normalizeMood(dream.mood)}`));
  const tags = [...(dream.characters || []), ...(dream.places || [])]; if (tags.length) { const row = element('div', 'dream-tags book-tags'); tags.forEach((tag) => row.append(element('span', 'dream-tag', tag))); page.append(row); }
  const actions = element('div', 'book-page-actions');
  [['Edit this page', () => editDream(dream.id)], ['Share this dream', () => shareDream(dream)], ['Delete dream', () => deleteDream(dream.id)]].forEach(([text, fn], i) => { const button = element('button', i === 2 ? 'delete-action' : 'text-action', text); button.type = 'button'; button.addEventListener('click', fn); actions.append(button); });
  page.append(actions); stage.append(page); $('#book-counter').textContent = `${bookIndex + 1} / ${dreams.length}`; $('#book-previous').disabled = bookIndex >= dreams.length - 1; $('#book-next').disabled = bookIndex <= 0;
}
function renderQuickNotes() {
  const list = $('#quick-list'); list.replaceChildren(); $('#quick-count').textContent = String(data.quickNotes.length);
  if (!data.quickNotes.length) { list.append(element('p', 'empty-note', 'No little reminders just yet. Catch a thought before it floats away.')); return; }
  [...data.quickNotes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4).forEach((note) => {
    const item = element('article', 'quick-item'); item.append(element('p', '', note.text));
    if (note.keywords?.length) { const row = element('div', 'keyword-row'); note.keywords.forEach((word) => row.append(element('span', 'keyword-chip', word))); item.append(row); }
    const actions = element('div', 'quick-actions'); const promote = element('button', 'text-action', 'Write this dream →'); promote.type = 'button'; promote.addEventListener('click', () => promoteNote(note.id));
    const remove = element('button', 'delete-action', 'Remove'); remove.type = 'button'; remove.addEventListener('click', () => { data.quickNotes = data.quickNotes.filter((entry) => entry.id !== note.id); persist(); showToast('Reminder tucked away.'); });
    actions.append(promote, remove); item.append(actions); list.append(item);
  });
}
function countBy(items) { const counts = new Map(); items.forEach((item) => { const key = item.trim(); if (key) counts.set(key, (counts.get(key) || 0) + 1); }); return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }
function renderPatterns(selector, entries) {
  const list = $(selector); list.replaceChildren(); if (!entries.length) { list.append(element('p', 'empty-note', 'Your stories will reveal this in time.')); return; }
  entries.slice(0, 5).forEach(([name, count]) => { const row = element('div', 'pattern-item'); row.append(element('span', '', name), element('span', 'pattern-count', `${count} ${count === 1 ? 'dream' : 'dreams'}`)); list.append(row); });
}
function renderChart() {
  const chart = $('#weekly-chart'); chart.replaceChildren(); const today = new Date(); const days = [];
  for (let offset = 6; offset >= 0; offset--) { const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset); const key = localDateString(date); days.push({ date, count: data.dreams.filter((dream) => dream.date === key).length, today: offset === 0 }); }
  const max = Math.max(1, ...days.map((day) => day.count));
  days.forEach((day) => { const col = element('div', `chart-day${day.today ? ' today' : ''}`); col.append(element('span', 'chart-value', day.count ? `${day.count} ${day.count === 1 ? 'dream' : 'dreams'}` : ' ')); const track = element('div', 'chart-track'); const bar = element('div', 'chart-bar'); bar.style.height = day.count ? `${Math.max(10, day.count / max * 100)}%` : '4px'; track.append(bar); col.append(track, element('span', 'chart-label', day.today ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day.date))); chart.append(col); });
}
function renderMoodSummary() {
  const value = $('#mood-summary-value'); const caption = $('#mood-summary-caption'); if (!value || !caption) return;
  const counts = new Map(); data.dreams.forEach((dream) => { const mood = normalizeMood(dream.mood); counts.set(mood, (counts.get(mood) || 0) + 1); });
  if (!counts.size) { value.textContent = '—'; caption.textContent = 'No mood recorded yet'; return; }
  const [mood, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  value.textContent = mood; value.className = `stat-number mood-summary-value mood-text-${mood.toLowerCase()}`; caption.textContent = `${count} ${count === 1 ? 'dream' : 'dreams'} with this mood`;
}
function renderInsights() {
  $('#total-dreams').textContent = String(data.dreams.length);
  const now = new Date(), cutoff = localDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)), today = localDateString(now);
  $('#weekly-dreams').textContent = String(data.dreams.filter((dream) => dream.date >= cutoff && dream.date <= today).length);
  renderChart(); renderPatterns('#character-list', countBy(data.dreams.flatMap((dream) => dream.characters || []))); renderPatterns('#place-list', countBy(data.dreams.flatMap((dream) => dream.places || []))); renderMoodSummary();
}
function renderAll() { renderDreams(); renderQuickNotes(); renderInsights(); renderBook(); }
function clearEditor() { $('#dream-form').reset(); $('#dream-id').value = ''; $('#dream-date').value = localDateString(); $('#dream-mood').value = 'Neutral'; $('#save-dream').innerHTML = 'Save this dream <span aria-hidden="true">☁️</span>'; $('#cancel-edit').classList.add('hidden'); $('#entry-heading').textContent = 'Write your dream'; }
function editDream(id) {
  const dream = data.dreams.find((entry) => entry.id === id); if (!dream) return;
  $('#dream-id').value = dream.id; $('#dream-date').value = dream.date; $('#dream-title').value = dream.title || ''; $('#dream-story').value = dream.story || '';
  $('#dream-characters').value = (dream.characters || []).join(', '); $('#dream-places').value = (dream.places || []).join(', '); $('#dream-mood').value = MOODS.includes(normalizeMood(dream.mood)) ? normalizeMood(dream.mood) : 'Neutral';
  $('#save-dream').innerHTML = 'Update this dream <span aria-hidden="true">♡</span>'; $('#cancel-edit').classList.remove('hidden'); $('#entry-heading').textContent = 'A dream to revisit'; setView('entry'); $('#dream-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#dream-title').focus({ preventScroll: true });
}
function promoteNote(id) { const note = data.quickNotes.find((entry) => entry.id === id); if (!note) return; clearEditor(); $('#dream-story').value = note.text; setView('entry'); $('#dream-title').focus(); showToast('Your reminder is ready to become a dream.'); }
function setView(view) {
  const active = view === 'diary' ? 'entry' : view;
  $('#diary-view').classList.toggle('hidden', active !== 'entry'); $('#book-view')?.classList.toggle('hidden', active !== 'book'); $('#insights-view').classList.toggle('hidden', active !== 'insights');
  $$('[data-view-button]').forEach((button) => { const on = button.dataset.viewButton === active; button.classList.toggle('active', on); button.setAttribute('aria-current', on ? 'page' : 'false'); });
  if (location.hash !== `#${active}`) history.replaceState(null, '', `#${active}`);
}
function setupNavigation() {
  const nav = $('.main-nav'); const diary = nav.querySelector('[data-view-button="diary"]'); if (diary) { diary.dataset.viewButton = 'book'; diary.textContent = 'My Journal'; }
  $$('[data-view-button]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.viewButton)));
}
function addAccountControls() {
  const controls = element('div', 'account-controls'); controls.innerHTML = '<button type="button" class="account-button primary" id="google-account-button">Continue with Google</button><button type="button" class="account-button hidden" id="sign-out-button">Sign out</button><p class="account-status" id="account-status" role="status" aria-live="polite"></p>'; $('.topbar').append(controls); authMessage = $('#account-status'); $('#google-account-button').addEventListener('click', handleGoogleClick); $('#sign-out-button').addEventListener('click', signOut);
}
function setAccountMessage(message) { if (authMessage) authMessage.textContent = message; }
function setAccountState(user) {
  currentUser = user; const connected = Boolean(user?.identities?.some((identity) => identity.provider === 'google')), google = $('#google-account-button'), out = $('#sign-out-button');
  if (user) { google.textContent = connected ? 'Google connected' : 'Link Google account'; google.disabled = connected; google.classList.toggle('hidden', connected); out.classList.remove('hidden'); setAccountMessage(`Signed in as ${user.email || 'your account'}`); }
  else { google.textContent = 'Continue with Google'; google.disabled = false; google.classList.remove('hidden'); out.classList.add('hidden'); setAccountMessage('Sign in to sync your journal across devices.'); }
}
async function handleGoogleClick() {
  if (!supabase) { setAccountMessage('Supabase did not initialize. Check the browser console and reload.'); return; }
  const button = $('#google-account-button'); button.disabled = true;
  try { const redirectTo = `${location.origin}${location.pathname}`; const result = currentUser ? await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo } }) : await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }); if (result.error) throw result.error; setAccountMessage('Opening Google sign-in…'); }
  catch (error) { console.error(error); setAccountMessage(error.message); button.disabled = false; }
}
async function signOut() { if (!supabase) return; const { error } = await supabase.auth.signOut(); if (error) { setAccountMessage(error.message); return; } data = { dreams: [], quickNotes: [] }; renderAll(); }
async function loadAccountJournal(user) {
  setAccountMessage('Loading your journal…'); const { data: row, error } = await supabase.from('journals').select('journal_data').eq('user_id', user.id).maybeSingle();
  if (error) { console.error(error); setAccountMessage('Cloud access is not ready. Check Supabase table and RLS setup.'); return; }
  if (row?.journal_data && Array.isArray(row.journal_data.dreams) && Array.isArray(row.journal_data.quickNotes)) data = row.journal_data; else await saveToCloud();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (err) { console.warn(err); } renderAll(); setAccountMessage(`Signed in as ${user.email || 'your account'} — journal synced.`);
}
async function initializeAccounts() {
  addAccountControls();
  try { const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2'); supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY); const { data: sessionData, error } = await supabase.auth.getSession(); if (error) throw error; setAccountState(sessionData.session?.user || null); if (sessionData.session?.user) await loadAccountJournal(sessionData.session.user); supabase.auth.onAuthStateChange((event, session) => { const user = session?.user || null; setAccountState(user); if (event === 'SIGNED_IN' && user) setTimeout(() => loadAccountJournal(user), 0); if (event === 'SIGNED_OUT') { data = { dreams: [], quickNotes: [] }; renderAll(); } }); }
  catch (error) { console.error('Account setup failed:', error); setAccountMessage(`Account setup failed: ${error.message}`); }
}
function addPixelTheme() {
  document.body.classList.add('pixel-dream-theme');
  for (const href of ['pixel-theme.css', 'readability.css', 'mood-insights.css']) { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; document.head.append(link); }
  const recent = $('#recent-heading'); if (recent) recent.textContent = 'Most recent dream';
}
$('#dream-form').addEventListener('submit', (event) => {
  event.preventDefault(); const id = $('#dream-id').value, existing = data.dreams.find((dream) => dream.id === id);
  const dream = { id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`), date: $('#dream-date').value, title: $('#dream-title').value.trim(), story: $('#dream-story').value.trim(), characters: parseTags($('#dream-characters').value), places: parseTags($('#dream-places').value), mood: normalizeMood($('#dream-mood').value), updatedAt: Date.now() };
  if (existing) data.dreams = data.dreams.map((entry) => entry.id === id ? dream : entry); else data.dreams.push(dream); persist(); clearEditor(); showToast(existing ? 'Your dream has been updated ♡' : 'Dream saved. Sleep well, dreamer!');
});
$('#quick-form').addEventListener('submit', (event) => { event.preventDefault(); const text = $('#quick-text').value.trim(); if (!text) return; data.quickNotes.push({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, text, keywords: parseTags($('#quick-keywords').value), createdAt: Date.now() }); $('#quick-form').reset(); persist(); showToast('Little thought saved for later.'); });
$('#cancel-edit').addEventListener('click', clearEditor);
$('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
$('#dream-date').value = localDateString(); addMoodControl(); setupNavigation(); addPixelTheme(); ensureBook();
setView(location.hash === '#insights' ? 'insights' : location.hash === '#book' ? 'book' : location.hash === '#entry' ? 'entry' : 'entry');
renderAll(); initializeAccounts();

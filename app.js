const STORAGE_KEY = 'daydream-journal-v1';
const SUPABASE_URL = 'https://rnojsvvrfxievyqatcnl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__6MV4_Y108xJ1_I_J7A3Pg_pTwcsV1I';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { dreams: Array.isArray(saved.dreams) ? saved.dreams : [], quickNotes: Array.isArray(saved.quickNotes) ? saved.quickNotes : [] };
  } catch { return { dreams: [], quickNotes: [] }; }
}
let data = loadData();
let toastTimer;
let supabase;
let currentUser = null;
let saveTimer;
let authMessage;
let bookIndex = 0;

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (error) { console.error('Could not save this journal in this browser:', error); }
  renderAll();
  if (currentUser && supabase) scheduleCloudSave();
}
function scheduleCloudSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveToCloud, 500); }
async function saveToCloud() {
  if (!currentUser || !supabase) return;
  setAccountMessage('Saving your journal…');
  const { error } = await supabase.from('journals').upsert({ user_id: currentUser.id, journal_data: data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) { console.error('Journal sync failed:', error); setAccountMessage('Cloud save failed. Your browser still has a local copy.'); showToast('Could not sync your journal. Please try again.'); return; }
  setAccountMessage('Your journal is saved to your account.');
}
function localDateString(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function parseTags(value) { return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))]; }
function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, options).format(new Date(year, month - 1, day));
}
function showToast(message) {
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
function sortedDreams() { return [...data.dreams].sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || 0) - (a.updatedAt || 0)); }
function shareDream(dream) {
  const tags = [...(dream.characters || []), ...(dream.places || [])];
  const text = [`${dream.title || 'A little dream'} — ${formatDate(dream.date)}`, '', dream.story, ...(tags.length ? ['', `Dream details: ${tags.join(', ')}`] : [])].join('\n');
  if (navigator.share) {
    navigator.share({ title: dream.title || 'A little dream', text }).catch((error) => { if (error.name !== 'AbortError') console.error('Could not share dream:', error); });
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast('Dream copied — ready to share!')).catch(() => showToast('Sharing is not available in this browser.'));
  } else {
    showToast('Sharing is not available in this browser.');
  }
}
function deleteDream(id) {
  const dream = data.dreams.find((entry) => entry.id === id);
  if (!dream || !confirm(`Delete “${dream.title || 'A little dream'}” from ${formatDate(dream.date)}? This cannot be undone.`)) return;
  data.dreams = data.dreams.filter((entry) => entry.id !== id);
  if ($('#dream-id').value === id) clearEditor();
  persist(); showToast('Dream removed from your book.');
}
function renderDreams() {
  const list = $('#dream-list'); list.replaceChildren();
  const sorted = sortedDreams();
  if (!sorted.length) { list.append(makeElement('p', 'empty-note', 'Your dream stories will find a home here. Write your first one whenever you’re ready.')); return; }
  const dream = sorted[0];
  const card = makeElement('article', 'dream-card');
  const top = makeElement('div', 'dream-card-top');
  const edit = makeElement('button', 'dream-card-edit'); edit.type = 'button';
  edit.setAttribute('aria-label', `Edit ${dream.title || 'dream'} from ${formatDate(dream.date)}`);
  edit.append(makeElement('h3', 'dream-card-title', dream.title || 'A little dream'));
  edit.append(makeElement('time', 'dream-card-date', formatDate(dream.date, { month: 'short', day: 'numeric' })));
  edit.addEventListener('click', () => editDream(dream.id));
  const actions = makeElement('div', 'recent-dream-actions');
  const share = makeElement('button', 'text-action', 'Share'); share.type = 'button'; share.addEventListener('click', () => shareDream(dream));
  const remove = makeElement('button', 'delete-action dream-delete', 'Delete'); remove.type = 'button';
  remove.setAttribute('aria-label', `Delete ${dream.title || 'dream'}`); remove.addEventListener('click', () => deleteDream(dream.id));
  actions.append(share, remove); top.append(edit, actions); card.append(top, makeElement('p', 'dream-excerpt', dream.story));
  const tags = [...(dream.characters || []), ...(dream.places || [])].slice(0, 4);
  if (tags.length) { const row = makeElement('div', 'dream-tags'); tags.forEach((tag) => row.append(makeElement('span', 'dream-tag', tag))); card.append(row); }
  list.append(card);
}
function ensureBook() {
  if ($('#dream-book')) return;
  const book = makeElement('section', 'panel dream-book-panel'); book.id = 'dream-book'; book.setAttribute('aria-labelledby', 'dream-book-heading');
  const heading = makeElement('div', 'panel-heading'); const group = makeElement('div');
  group.append(makeElement('p', 'eyebrow', 'TURN A PAGE, VISIT A DREAM'));
  const title = makeElement('h2', '', 'The Dream Book'); title.id = 'dream-book-heading'; group.append(title);
  heading.append(group, makeElement('span', 'heading-icon', '✦')); book.append(heading);
  const stage = makeElement('div', 'book-stage'); stage.id = 'book-stage'; book.append(stage);
  const controls = makeElement('div', 'book-controls');
  const previous = makeElement('button', 'button button-quiet', '← Previous'); previous.type = 'button'; previous.id = 'book-previous'; previous.addEventListener('click', () => { bookIndex += 1; renderBook(); });
  const counter = makeElement('span', 'book-counter'); counter.id = 'book-counter'; counter.setAttribute('aria-live', 'polite');
  const next = makeElement('button', 'button button-quiet', 'Next →'); next.type = 'button'; next.id = 'book-next'; next.addEventListener('click', () => { bookIndex -= 1; renderBook(); });
  controls.append(previous, counter, next); book.append(controls); $('#diary-view').append(book);
}
function renderBook() {
  ensureBook(); const stage = $('#book-stage'); stage.replaceChildren(); const dreams = sortedDreams();
  if (!dreams.length) { stage.append(makeElement('div', 'book-empty', 'Your first dream will be written on these pages.')); $('#book-counter').textContent = '0 / 0'; $('#book-previous').disabled = true; $('#book-next').disabled = true; return; }
  bookIndex = Math.max(0, Math.min(bookIndex, dreams.length - 1)); const dream = dreams[bookIndex];
  const page = makeElement('article', 'book-page'); page.setAttribute('aria-label', `Dream ${bookIndex + 1} of ${dreams.length}`);
  page.append(makeElement('p', 'book-page-number', `✦ ${String(bookIndex + 1).padStart(2, '0')} ✦`));
  page.append(makeElement('time', 'book-date', formatDate(dream.date)));
  page.append(makeElement('h3', 'book-title', dream.title || 'A little dream'));
  page.append(makeElement('p', 'book-story', dream.story));
  const tags = [...(dream.characters || []), ...(dream.places || [])];
  if (tags.length) { const row = makeElement('div', 'dream-tags book-tags'); tags.forEach((tag) => row.append(makeElement('span', 'dream-tag', tag))); page.append(row); }
  const actions = makeElement('div', 'book-page-actions');
  const edit = makeElement('button', 'text-action', 'Edit this page'); edit.type = 'button'; edit.addEventListener('click', () => editDream(dream.id));
  const share = makeElement('button', 'text-action', 'Share this dream'); share.type = 'button'; share.addEventListener('click', () => shareDream(dream));
  const remove = makeElement('button', 'delete-action', 'Delete dream'); remove.type = 'button'; remove.addEventListener('click', () => deleteDream(dream.id));
  actions.append(edit, share, remove); page.append(actions); stage.append(page);
  $('#book-counter').textContent = `${bookIndex + 1} / ${dreams.length}`; $('#book-previous').disabled = bookIndex >= dreams.length - 1; $('#book-next').disabled = bookIndex <= 0;
}
function renderQuickNotes() {
  const list = $('#quick-list'); list.replaceChildren(); $('#quick-count').textContent = String(data.quickNotes.length);
  if (!data.quickNotes.length) { list.append(makeElement('p', 'empty-note', 'No little reminders just yet. Catch a thought before it floats away.')); return; }
  [...data.quickNotes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4).forEach((note) => {
    const item = makeElement('article', 'quick-item'); item.append(makeElement('p', '', note.text));
    if (note.keywords.length) { const chips = makeElement('div', 'keyword-row'); note.keywords.forEach((word) => chips.append(makeElement('span', 'keyword-chip', word))); item.append(chips); }
    const actions = makeElement('div', 'quick-actions'); const promote = makeElement('button', 'text-action', 'Write this dream →'); promote.type = 'button'; promote.addEventListener('click', () => promoteNote(note.id));
    const remove = makeElement('button', 'delete-action', 'Remove'); remove.type = 'button'; remove.setAttribute('aria-label', 'Remove this reminder');
    remove.addEventListener('click', () => { data.quickNotes = data.quickNotes.filter((entry) => entry.id !== note.id); persist(); showToast('Reminder tucked away.'); });
    actions.append(promote, remove); item.append(actions); list.append(item);
  });
}
function countBy(items) { const counts = new Map(); items.forEach((item) => { const key = item.trim(); if (key) counts.set(key, (counts.get(key) || 0) + 1); }); return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }
function renderPatterns(selector, entries) {
  const list = $(selector); list.replaceChildren();
  if (!entries.length) { list.append(makeElement('p', 'empty-note', 'Your stories will reveal this in time.')); return; }
  entries.slice(0, 5).forEach(([name, count]) => { const row = makeElement('div', 'pattern-item'); row.append(makeElement('span', '', name), makeElement('span', 'pattern-count', `${count} ${count === 1 ? 'dream' : 'dreams'}`)); list.append(row); });
}
function renderChart() {
  const chart = $('#weekly-chart'); chart.replaceChildren(); const today = new Date(); const days = [];
  for (let offset = 6; offset >= 0; offset--) { const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset); const key = localDateString(date); days.push({ date, count: data.dreams.filter((dream) => dream.date === key).length, today: offset === 0 }); }
  const max = Math.max(1, ...days.map((day) => day.count));
  days.forEach((day) => { const col = makeElement('div', `chart-day${day.today ? ' today' : ''}`); const label = day.count ? `${day.count} ${day.count === 1 ? 'dream' : 'dreams'}` : ' '; col.append(makeElement('span', 'chart-value', label)); const track = makeElement('div', 'chart-track'); const bar = makeElement('div', 'chart-bar'); bar.style.height = day.count ? `${Math.max(10, day.count / max * 100)}%` : '4px'; track.append(bar); col.append(track); col.append(makeElement('span', 'chart-label', day.today ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day.date))); chart.append(col); });
}
function renderInsights() {
  $('#total-dreams').textContent = String(data.dreams.length); $('#total-quick').textContent = String(data.quickNotes.length);
  const now = new Date(); const cutoff = localDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)); const today = localDateString(now);
  $('#weekly-dreams').textContent = String(data.dreams.filter((dream) => dream.date >= cutoff && dream.date <= today).length);
  renderChart(); renderPatterns('#character-list', countBy(data.dreams.flatMap((dream) => dream.characters || []))); renderPatterns('#place-list', countBy(data.dreams.flatMap((dream) => dream.places || [])));
}
function renderAll() { renderDreams(); renderQuickNotes(); renderInsights(); renderBook(); }
function clearEditor() { $('#dream-form').reset(); $('#dream-id').value = ''; $('#dream-date').value = localDateString(); $('#save-dream').innerHTML = 'Save this dream <span aria-hidden="true">♡</span>'; $('#cancel-edit').classList.add('hidden'); $('#entry-heading').textContent = 'Write your dream'; }
function editDream(id) {
  const dream = data.dreams.find((entry) => entry.id === id); if (!dream) return;
  $('#dream-id').value = dream.id; $('#dream-date').value = dream.date; $('#dream-title').value = dream.title; $('#dream-story').value = dream.story;
  $('#dream-characters').value = (dream.characters || []).join(', '); $('#dream-places').value = (dream.places || []).join(', ');
  $('#save-dream').innerHTML = 'Update this dream <span aria-hidden="true">♡</span>'; $('#cancel-edit').classList.remove('hidden'); $('#entry-heading').textContent = 'A dream to revisit';
  $('#dream-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#dream-title').focus({ preventScroll: true });
}
function promoteNote(id) { const note = data.quickNotes.find((entry) => entry.id === id); if (!note) return; clearEditor(); $('#dream-story').value = note.text; $('#dream-title').focus(); setView('diary'); showToast('Your reminder is ready to become a dream.'); }
function setView(view) {
  const diary = view === 'diary'; $('#diary-view').classList.toggle('hidden', !diary); $('#insights-view').classList.toggle('hidden', diary);
  $$('[data-view-button]').forEach((button) => { const active = button.dataset.viewButton === view; button.classList.toggle('active', active); button.setAttribute('aria-current', active ? 'page' : 'false'); });
  if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
}
function addAccountControls() {
  const controls = makeElement('div', 'account-controls'); controls.innerHTML = '<button type="button" class="account-button primary" id="google-account-button">Continue with Google</button><button type="button" class="account-button hidden" id="sign-out-button">Sign out</button><p class="account-status" id="account-status" role="status" aria-live="polite"></p>';
  $('.topbar').append(controls); authMessage = $('#account-status'); $('#google-account-button').addEventListener('click', handleGoogleClick); $('#sign-out-button').addEventListener('click', signOut);
}
function setAccountMessage(message) { if (authMessage) authMessage.textContent = message; }
function setAccountState(user) {
  currentUser = user; const connected = Boolean(user?.identities?.some((identity) => identity.provider === 'google')); const google = $('#google-account-button'); const signOutButton = $('#sign-out-button');
  if (user) { google.textContent = connected ? 'Google connected' : 'Link Google account'; google.disabled = connected; google.classList.toggle('hidden', connected); signOutButton.classList.remove('hidden'); setAccountMessage(`Signed in as ${user.email || 'your account'}`); }
  else { google.textContent = 'Continue with Google'; google.disabled = false; google.classList.remove('hidden'); signOutButton.classList.add('hidden'); setAccountMessage('Sign in to sync your journal across devices.'); }
}
async function handleGoogleClick() {
  if (!supabase) { setAccountMessage('Supabase did not initialize. Check the browser console and reload the page.'); return; }
  const button = $('#google-account-button'); button.disabled = true; const redirectTo = `${location.origin}${location.pathname}`;
  try { const result = currentUser ? await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo } }) : await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } }); if (result.error) throw result.error; setAccountMessage('Opening Google sign-in…'); }
  catch (error) { console.error('Google sign-in failed:', error); setAccountMessage(error.message || 'Google sign-in failed. Check Supabase Auth settings.'); button.disabled = false; }
}
async function signOut() {
  if (!supabase) return; const { error } = await supabase.auth.signOut(); if (error) { setAccountMessage(`Sign out failed: ${error.message}`); return; }
  data = { dreams: [], quickNotes: [] }; renderAll(); setAccountMessage('Signed out. Your cloud journal stays saved to your account.');
}
async function loadAccountJournal(user) {
  setAccountMessage('Loading your journal…'); const { data: row, error } = await supabase.from('journals').select('journal_data').eq('user_id', user.id).maybeSingle();
  if (error) { console.error('Could not load cloud journal:', error); setAccountMessage('Cloud access is not ready. Check the Supabase table and RLS setup.'); return; }
  if (row?.journal_data && Array.isArray(row.journal_data.dreams) && Array.isArray(row.journal_data.quickNotes)) data = row.journal_data; else await saveToCloud();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (error) { console.warn(error); }
  renderAll(); setAccountMessage(`Signed in as ${user.email || 'your account'} — journal synced.`);
}
async function initializeAccounts() {
  addAccountControls(); const configured = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('YOUR_PROJECT_ID') && SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_');
  if (!configured) { setAccountState(null); setAccountMessage('Google sign-in needs Supabase setup. Journal entries are saved only in this browser.'); return; }
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2'); supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data: sessionData, error } = await supabase.auth.getSession(); if (error) throw error; setAccountState(sessionData.session?.user || null);
    if (sessionData.session?.user) await loadAccountJournal(sessionData.session.user);
    supabase.auth.onAuthStateChange((event, session) => { const user = session?.user || null; setAccountState(user); if (event === 'SIGNED_IN' && user) setTimeout(() => loadAccountJournal(user), 0); if (event === 'SIGNED_OUT') { data = { dreams: [], quickNotes: [] }; renderAll(); } });
  } catch (error) { console.error('Account setup failed:', error); setAccountMessage(`Account setup failed: ${error.message}`); }
}
function addPixelTheme() {
  document.body.classList.add('pixel-dream-theme');
  for (const href of ['pixel-theme.css', 'readability.css']) { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; document.head.append(link); }
  const heading = $('#recent-heading'); if (heading) heading.textContent = 'Most recent dream';
}
$('#dream-form').addEventListener('submit', (event) => {
  event.preventDefault(); const id = $('#dream-id').value; const existing = data.dreams.find((dream) => dream.id === id);
  const dream = { id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`), date: $('#dream-date').value, title: $('#dream-title').value.trim(), story: $('#dream-story').value.trim(), characters: parseTags($('#dream-characters').value), places: parseTags($('#dream-places').value), updatedAt: Date.now() };
  if (existing) data.dreams = data.dreams.map((entry) => entry.id === id ? dream : entry); else data.dreams.push(dream);
  persist(); clearEditor(); showToast(existing ? 'Your dream has been updated ♡' : 'Dream saved. Sleep well, dreamer ♡');
});
$('#quick-form').addEventListener('submit', (event) => {
  event.preventDefault(); const text = $('#quick-text').value.trim(); if (!text) return;
  data.quickNotes.push({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, text, keywords: parseTags($('#quick-keywords').value), createdAt: Date.now() });
  $('#quick-form').reset(); persist(); showToast('Little thought saved for later ☁');
});
$('#cancel-edit').addEventListener('click', clearEditor);
$$('[data-view-button]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.viewButton)));
$('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
$('#dream-date').value = localDateString(); addPixelTheme(); setView(location.hash === '#insights' ? 'insights' : 'diary'); renderAll(); initializeAccounts();

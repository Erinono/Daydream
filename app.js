const STORAGE_KEY = 'daydream-journal-v1';
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      dreams: Array.isArray(saved.dreams) ? saved.dreams : [],
      quickNotes: Array.isArray(saved.quickNotes) ? saved.quickNotes : []
    };
  } catch {
    return { dreams: [], quickNotes: [] };
  }
}

let data = loadData();
let toastTimer;

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  renderAll();
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseTags(value) {
  return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))];
}

function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, options).format(new Date(year, month - 1, day));
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderDreams() {
  const list = $('#dream-list');
  list.replaceChildren();
  const sorted = [...data.dreams].sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
  if (!sorted.length) {
    list.append(makeElement('p', 'empty-note', 'Your dream stories will find a home here. Write your first one whenever you’re ready.'));
    return;
  }
  sorted.slice(0, 5).forEach((dream) => {
    const card = makeElement('article', 'dream-card');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Edit ${dream.title || 'dream'} from ${formatDate(dream.date)}`);
    card.addEventListener('click', () => editDream(dream.id));
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        editDream(dream.id);
      }
    });
    const top = makeElement('div', 'dream-card-top');
    top.append(makeElement('h3', 'dream-card-title', dream.title || 'A little dream'));
    top.append(makeElement('time', 'dream-card-date', formatDate(dream.date, { month: 'short', day: 'numeric' })));
    card.append(top, makeElement('p', 'dream-excerpt', dream.story));
    const tags = [...dream.characters, ...dream.places].slice(0, 4);
    if (tags.length) {
      const tagRow = makeElement('div', 'dream-tags');
      tags.forEach((tag) => tagRow.append(makeElement('span', 'dream-tag', tag)));
      card.append(tagRow);
    }
    list.append(card);
  });
}

function renderQuickNotes() {
  const list = $('#quick-list');
  list.replaceChildren();
  $('#quick-count').textContent = String(data.quickNotes.length);
  if (!data.quickNotes.length) {
    list.append(makeElement('p', 'empty-note', 'No little reminders just yet. Catch a thought before it floats away.'));
    return;
  }
  [...data.quickNotes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4).forEach((note) => {
    const item = makeElement('article', 'quick-item');
    item.append(makeElement('p', '', note.text));
    if (note.keywords.length) {
      const chips = makeElement('div', 'keyword-row');
      note.keywords.forEach((keyword) => chips.append(makeElement('span', 'keyword-chip', keyword)));
      item.append(chips);
    }
    const actions = makeElement('div', 'quick-actions');
    const turnIntoDream = makeElement('button', 'text-action', 'Write this dream →');
    turnIntoDream.type = 'button';
    turnIntoDream.addEventListener('click', () => promoteNote(note.id));
    const remove = makeElement('button', 'delete-action', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove this reminder');
    remove.addEventListener('click', () => {
      data.quickNotes = data.quickNotes.filter((entry) => entry.id !== note.id);
      persist();
      showToast('Reminder tucked away.');
    });
    actions.append(turnIntoDream, remove);
    item.append(actions);
    list.append(item);
  });
}

function countBy(items) {
  const counts = new Map();
  items.forEach((item) => {
    const key = item.trim();
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function renderPatterns(selector, entries) {
  const list = $(selector);
  list.replaceChildren();
  if (!entries.length) {
    list.append(makeElement('p', 'empty-note', 'Your stories will reveal this in time.'));
    return;
  }
  entries.slice(0, 5).forEach(([name, count]) => {
    const item = makeElement('div', 'pattern-item');
    item.append(makeElement('span', '', name));
    item.append(makeElement('span', 'pattern-count', `${count} ${count === 1 ? 'dream' : 'dreams'}`));
    list.append(item);
  });
}

function renderChart() {
  const chart = $('#weekly-chart');
  chart.replaceChildren();
  const today = new Date();
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const dateKey = localDateString(date);
    const count = data.dreams.filter((dream) => dream.date === dateKey).length;
    days.push({ date, dateKey, count, today: offset === 0 });
  }
  const max = Math.max(1, ...days.map((day) => day.count));
  days.forEach((day) => {
    const column = makeElement('div', `chart-day${day.today ? ' today' : ''}`);
    const label = day.count ? `${day.count} ${day.count === 1 ? 'dream' : 'dreams'}` : ' ';
    column.append(makeElement('span', 'chart-value', label));
    const track = makeElement('div', 'chart-track');
    const bar = makeElement('div', 'chart-bar');
    bar.style.height = day.count ? `${Math.max(10, (day.count / max) * 100)}%` : '4px';
    track.append(bar);
    column.append(track);
    const dayLabel = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(day.date);
    column.append(makeElement('span', 'chart-label', day.today ? 'Today' : dayLabel));
    chart.append(column);
  });
}

function renderInsights() {
  $('#total-dreams').textContent = String(data.dreams.length);
  $('#total-quick').textContent = String(data.quickNotes.length);
  const today = new Date();
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6);
  const cutoffKey = localDateString(cutoff);
  const todayKey = localDateString(today);
  $('#weekly-dreams').textContent = String(data.dreams.filter((dream) => dream.date >= cutoffKey && dream.date <= todayKey).length);
  renderChart();
  renderPatterns('#character-list', countBy(data.dreams.flatMap((dream) => dream.characters)));
  renderPatterns('#place-list', countBy(data.dreams.flatMap((dream) => dream.places)));
}

function renderAll() {
  renderDreams();
  renderQuickNotes();
  renderInsights();
}

function clearEditor() {
  $('#dream-form').reset();
  $('#dream-id').value = '';
  $('#dream-date').value = localDateString();
  $('#save-dream').innerHTML = 'Save this dream <span aria-hidden="true">♡</span>';
  $('#cancel-edit').classList.add('hidden');
  $('#entry-heading').textContent = 'Write your dream';
}

function editDream(id) {
  const dream = data.dreams.find((entry) => entry.id === id);
  if (!dream) return;
  $('#dream-id').value = dream.id;
  $('#dream-date').value = dream.date;
  $('#dream-title').value = dream.title;
  $('#dream-story').value = dream.story;
  $('#dream-characters').value = dream.characters.join(', ');
  $('#dream-places').value = dream.places.join(', ');
  $('#save-dream').innerHTML = 'Update this dream <span aria-hidden="true">♡</span>';
  $('#cancel-edit').classList.remove('hidden');
  $('#entry-heading').textContent = 'A dream to revisit';
  $('#dream-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  $('#dream-title').focus({ preventScroll: true });
}

function promoteNote(id) {
  const note = data.quickNotes.find((entry) => entry.id === id);
  if (!note) return;
  clearEditor();
  $('#dream-story').value = note.text;
  $('#dream-title').focus();
  setView('diary');
  showToast('Your reminder is ready to become a dream.');
}

function setView(view) {
  const isDiary = view === 'diary';
  $('#diary-view').classList.toggle('hidden', !isDiary);
  $('#insights-view').classList.toggle('hidden', isDiary);
  $$('[data-view-button]').forEach((button) => {
    const active = button.dataset.viewButton === view;
    button.classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });
  if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
}

$('#dream-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const id = $('#dream-id').value;
  const existing = data.dreams.find((dream) => dream.id === id);
  const dream = {
    id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
    date: $('#dream-date').value,
    title: $('#dream-title').value.trim(),
    story: $('#dream-story').value.trim(),
    characters: parseTags($('#dream-characters').value),
    places: parseTags($('#dream-places').value),
    updatedAt: Date.now()
  };
  if (existing) data.dreams = data.dreams.map((entry) => entry.id === id ? dream : entry);
  else data.dreams.push(dream);
  persist();
  clearEditor();
  showToast(existing ? 'Your dream has been updated ♡' : 'Dream saved. Sleep well, dreamer ♡');
});

$('#quick-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = $('#quick-text').value.trim();
  if (!text) return;
  data.quickNotes.push({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    text,
    keywords: parseTags($('#quick-keywords').value),
    createdAt: Date.now()
  });
  $('#quick-form').reset();
  persist();
  showToast('Little thought saved for later ☁');
});

$('#cancel-edit').addEventListener('click', clearEditor);
$$('[data-view-button]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.viewButton)));
$('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();
$('#dream-date').value = localDateString();
setView(location.hash === '#insights' ? 'insights' : 'diary');
renderAll();

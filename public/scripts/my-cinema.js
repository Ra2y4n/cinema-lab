import { api, artwork, movieLink, node, status } from './shared.js';
import { getSession, mutate, posterUrl } from './session.js';

const feedback = document.querySelector('#account-status');
const dashboard = document.querySelector('#dashboard');
const auth = document.querySelector('#auth-forms');
const entries = document.querySelector('#entries');
const entryCount = document.querySelector('#entry-count');
const filters = document.querySelector('#entry-filters');
const lists = document.querySelector('#lists');
const listStatus = document.querySelector('#list-status');
const returnFilm = new URLSearchParams(location.search).get('film');

const labels = [
  ['watchlist', 'Watchlist'], ['favourites', 'Favourites'], ['watched', 'Watched'],
  ['rated', 'Rated'], ['reviewed', 'Reviewed'], ['averageRating', 'Average rating'],
];
let library = { entries: [], lists: [], stats: {} };
let activeFilter = 'all';
let listChangePending = false;

function showSession(user) {
  auth.hidden = !!user;
  dashboard.hidden = !user;
  if (!user) {
    library = { entries: [], lists: [], stats: {} };
    entries.replaceChildren();
    lists.replaceChildren();
    document.querySelector('#profile-name').textContent = 'Profile';
    document.querySelector('#profile-email').textContent = '';
    return;
  }
  document.querySelector('#profile-name').textContent = user.name;
  document.querySelector('#profile-email').textContent = user.email;
  if (/^[1-9]\d*$/.test(returnFilm || '')) {
    const back = document.querySelector('#return-to-film');
    back.href = movieLink(returnFilm);
    back.hidden = false;
  }
}

function renderStats() {
  const stats = document.querySelector('#statistics');
  stats.replaceChildren(...labels.map(([key, label]) => {
    const value = library.stats[key];
    const formatted = key === 'averageRating'
      ? Number.isFinite(value) && library.stats.rated ? value.toFixed(1) + '/10' : '—'
      : String(value ?? 0);
    return node('div', {}, node('dt', { textContent: label }), node('dd', { textContent: formatted }));
  }));
}

function renderEntry(entry) {
  const facts = [
    entry.watchlist ? 'On watchlist' : '',
    entry.favourite ? 'Favourite' : '',
    entry.watched ? 'Watched' : '',
    entry.rating ? entry.rating + '/10' : '',
  ].filter(Boolean);
  const watchedDate = entry.watchedAt ? new Date(entry.watchedAt) : null;
  return node('article', { className: 'entry panel' },
    artwork(posterUrl(entry.posterPath)),
    node('div', {},
      node('h3', {}, node('a', { href: movieLink(entry.movieId), textContent: entry.title })),
      facts.length ? node('p', { textContent: facts.join(' · ') }) : null,
      watchedDate && Number.isFinite(watchedDate.getTime())
        ? node('p', {}, node('time', { dateTime: watchedDate.toISOString(), textContent: watchedDate.toLocaleDateString(undefined, { dateStyle: 'long' }) })) : null,
      entry.review ? node('p', { textContent: entry.review }) : null));
}

function renderEntries() {
  const visible = library.entries.filter(entry => activeFilter === 'all' || entry[activeFilter]);
  if (activeFilter === 'watched') visible.sort((a, b) => new Date(b.watchedAt) - new Date(a.watchedAt));
  entries.replaceChildren(...visible.map(renderEntry));
  status(entryCount, visible.length ? visible.length + (visible.length === 1 ? ' film.' : ' films.') : 'No films in this view.');
  for (const button of filters.children) button.ariaPressed = String(button.dataset.filter === activeFilter);
}

function renderList(list) {
  const selected = new Set(list.movieIds.map(Number));
  const choices = node('div', { className: 'member-list' });
  for (const film of library.entries) {
    const checkbox = node('input', { type: 'checkbox', name: 'movies', value: String(film.movieId), checked: selected.has(Number(film.movieId)) });
    choices.append(node('label', { className: 'inline-control' }, checkbox, film.title));
  }
  const name = node('input', { name: 'name', value: list.name, maxLength: 80, required: true });
  const remove = node('button', { type: 'button', textContent: 'Delete list' });
  const confirm = node('button', { type: 'button', textContent: 'Confirm deletion', hidden: true });
  const save = node('button', { className: 'primary', textContent: 'Save changes' });
  const form = node('form', { className: 'stack' },
    node('label', {}, 'List name', name),
    node('fieldset', {}, node('legend', { textContent: 'Films in this list' }),
      library.entries.length ? choices : node('p', { textContent: 'Save films from a movie page to add them here.' })),
    node('div', { className: 'button-row' }, save, remove, confirm));
  const id = encodeURIComponent(list.id);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const visibleIds = new Set(library.entries.map(entry => Number(entry.movieId)));
    const movieIds = [...list.movieIds.filter(movieId => !visibleIds.has(Number(movieId))), ...data.getAll('movies').map(Number)];
    changeList(form, () => mutate('/me/lists/' + id, 'PATCH', { name: name.value.trim(), movieIds }), 'List updated.');
  });
  remove.addEventListener('click', () => {
    confirm.hidden = !confirm.hidden;
    remove.textContent = confirm.hidden ? 'Delete list' : 'Cancel deletion';
    if (!confirm.hidden) confirm.focus();
  });
  confirm.addEventListener('click', () => changeList(form, () => mutate('/me/lists/' + id, 'DELETE'), 'List deleted.'));
  return node('article', { className: 'panel' }, node('h3', { textContent: list.name }), form);
}

async function loadDashboard() {
  library = await api('/me/cinema');
  renderStats();
  renderEntries();
  lists.replaceChildren(...library.lists.map(renderList));
  if (!library.lists.length) lists.append(node('p', { textContent: 'You have no custom lists yet.' }));
}

async function changeList(form, action, message) {
  if (listChangePending) return;
  listChangePending = true;
  const controls = [...form.elements];
  for (const control of controls) control.disabled = true;
  status(listStatus, 'Saving list…');
  try {
    await action();
    if (form.id === 'create-list') form.reset();
    await loadDashboard();
    status(listStatus, message);
  } catch (error) {
    status(listStatus, error.message, true);
  } finally {
    listChangePending = false;
    for (const control of controls) control.disabled = false;
  }
}

filters.addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  activeFilter = button.dataset.filter;
  renderEntries();
});

document.querySelector('#create-list').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.elements.name.value.trim();
  changeList(form, () => mutate('/me/lists', 'POST', { name }), 'List created.');
});

for (const form of auth.querySelectorAll('form')) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const button = form.querySelector('button');
    for (const action of auth.querySelectorAll('button')) action.disabled = true;
    status(feedback, 'Signing in…');
    try {
      const { user } = await mutate('/auth/' + form.id, 'POST', data);
      showSession(user);
      for (const entry of auth.querySelectorAll('form')) entry.reset();
      await loadDashboard();
      status(feedback, 'Signed in.');
    } catch (error) {
      status(feedback, error.message, true);
    } finally {
      for (const action of auth.querySelectorAll('button')) action.disabled = false;
      if (!auth.hidden) button.focus();
    }
  });
}

document.querySelector('#sign-out').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await mutate('/auth/logout', 'POST');
    showSession(null);
    status(feedback, 'Signed out.');
  } catch (error) {
    status(feedback, error.message, true);
  } finally {
    button.disabled = false;
  }
});

getSession().then(async ({ user, accountsAvailable }) => {
  if (accountsAvailable === false) {
    status(feedback, 'Sign-in and saved lists are currently unavailable.');
    feedback.after(node('a', { href: '/discover/', textContent: 'Browse films' }));
    return;
  }
  showSession(user);
  if (user) await loadDashboard();
  status(feedback, '');
}).catch(error => status(feedback, error.message, true));

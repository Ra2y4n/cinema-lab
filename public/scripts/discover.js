import { api, movieCard, node, setBusy, status } from './shared.js';

const form = document.querySelector('#search');
const results = document.querySelector('#results');
const message = document.querySelector('#results-status');
const pagination = document.querySelector('#pagination');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
form.elements.year.max = String(new Date().getUTCFullYear() + 10);
let activeRequest;
let currentPage = 1;

const readQuery = () => new URLSearchParams(location.search);

function fillControls(query) {
  for (const control of form.elements) {
    if (control.name) control.value = query.get(control.name) || '';
  }
  form.elements.mode.disabled = !!form.elements.q.value.trim();
}

function navigate(query, moveFocus = false) {
  const suffix = query.toString();
  const target = '/discover/' + (suffix ? '?' + suffix : '');
  if (location.pathname + location.search !== target) history.pushState(null, '', target);
  return search(query, moveFocus);
}

async function search(query, moveFocus) {
  activeRequest?.abort();
  const request = new AbortController();
  activeRequest = request;
  results.replaceChildren();
  pagination.hidden = true;
  setBusy(results, true);
  status(message, 'Finding films…');
  try {
    const data = await api('/movies?' + query, { signal: request.signal });
    if (request.signal.aborted) return;
    results.replaceChildren(...data.items.map(movieCard));
    currentPage = data.page;
    const total = new Intl.NumberFormat().format(data.totalResults);
    const note = data.windowLimited ? ' Filtered from the first set of title or trending matches.' : '';
    status(message, (data.items.length ? total + (data.totalResults === 1 ? ' film found.' : ' films found.') : 'No films match these filters.') + note);
    pagination.hidden = data.totalPages < 2;
    previous.disabled = data.page <= 1;
    next.disabled = data.page >= data.totalPages;
    document.querySelector('#page-number').textContent = 'Page ' + data.page + ' of ' + data.totalPages;
    if (moveFocus) document.querySelector('#results-heading').focus();
  } catch (error) {
    if (!request.signal.aborted) status(message, error.message, true);
  } finally {
    if (!request.signal.aborted) setBusy(results, false);
  }
}

form.elements.q.addEventListener('input', () => {
  form.elements.mode.disabled = !!form.elements.q.value.trim();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const query = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (value.trim()) query.set(key, value.trim());
  }
  navigate(query);
});

function goToPage(page) {
  const query = readQuery();
  if (page === 1) query.delete('page');
  else query.set('page', String(page));
  navigate(query, true);
}

previous.addEventListener('click', () => goToPage(currentPage - 1));
next.addEventListener('click', () => goToPage(currentPage + 1));
window.addEventListener('popstate', () => {
  const query = readQuery();
  fillControls(query);
  search(query);
});

fillControls(readQuery());
search(readQuery());
api('/genres').then(({ items }) => {
  for (const genre of items) {
    form.elements.genre.append(node('option', { value: String(genre.id), textContent: genre.name }));
  }
  form.elements.genre.value = readQuery().get('genre') || '';
}).catch(() => {});

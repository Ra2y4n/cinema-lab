export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, options = {}) {
  const response = await fetch('/api' + path, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error || 'The request could not be completed.', response.status);
  }
  if (!data) throw new ApiError('The server returned an unreadable response.', response.status);
  return data;
}

export function node(tag, properties = {}, ...children) {
  const element = document.createElement(tag);
  Object.assign(element, properties);
  element.append(...children.filter(child => child != null));
  return element;
}

export function status(element, message, isError = false) {
  element.textContent = message;
  element.dataset.error = String(isError);
}

export function heading(title) {
  document.querySelector('#page-heading').textContent = title;
  document.title = title + ' · Cinema Lab';
}

export function setBusy(element, busy) {
  element.setAttribute('aria-busy', String(busy));
}

export function artwork(src, { portrait = false, eager = false } = {}) {
  const frame = node('div', { className: 'artwork' + (portrait ? ' artwork--portrait' : '') });
  const placeholder = () => frame.replaceChildren(node('span', { textContent: 'Image unavailable' }));
  if (!src || !/^(https:\/\/image\.tmdb\.org\/t\/p\/|\/images\/programme\/)/.test(src)) {
    placeholder();
    return frame;
  }
  const image = node('img', { alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async' });
  image.addEventListener('error', placeholder, { once: true });
  image.src = src;
  frame.append(image);
  return frame;
}

export function year(date) {
  return /^\d{4}/.exec(date || '')?.[0] || '';
}

export function movieLink(id) {
  return '/movies/?id=' + encodeURIComponent(id);
}

export function personLink(id) {
  return '/filmmakers/?id=' + encodeURIComponent(id);
}

export function movieCard(movie) {
  const facts = [movie.role, year(movie.releaseDate), movie.rating > 0 ? movie.rating.toFixed(1) + '/10' : ''].filter(Boolean);
  return node('a', { className: 'item-card', href: movieLink(movie.id) },
    artwork(movie.poster),
    node('h3', { textContent: movie.title }),
    facts.length ? node('p', { textContent: facts.join(' · ') }) : null);
}

export function personCard(person) {
  return node('a', { className: 'item-card', href: personLink(person.id) },
    artwork(person.portrait, { portrait: true }),
    node('h3', { textContent: person.name }),
    person.role ? node('p', { textContent: person.role }) : null);
}

export function section(title, content) {
  return node('section', { className: 'section-gap' }, node('h2', { textContent: title }), content);
}

api('/status').then(({ catalog }) => {
  if (catalog === 'demo') {
    const indicator = node('p', { className: 'demo-indicator', textContent: 'Sample film catalogue' });
    document.querySelector('.page-title')?.after(indicator);
  }
}).catch(() => {});

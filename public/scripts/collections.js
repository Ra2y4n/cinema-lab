import { api, heading, movieCard, node, section, status } from './shared.js';

const content = document.querySelector('#collection-content');
const feedback = document.querySelector('#collection-status');
const collection = new URLSearchParams(location.search).get('collection');

function renderIndex(data) {
  content.className = 'item-grid item-grid--wide';
  content.replaceChildren(...data.items.map(item => node('a', {
    className: 'item-card collection-card',
    href: '/collections/?collection=' + encodeURIComponent(item.slug),
  }, node('h2', { textContent: item.title }), node('p', { textContent: item.description }))));
  if (data.items.length === 0) status(feedback, 'No collections are available.');
}

function renderCollection(data) {
  heading(data.title);
  document.querySelector('.page-title p').textContent = data.description;
  content.append(node('a', { href: '/collections/', textContent: 'All collections' }));
  content.append(section('Films in this collection', data.items.length
    ? node('div', { className: 'item-grid' }, ...data.items.map(movieCard))
    : node('p', { textContent: 'No films are available in this collection.' })));
}

if (collection !== null && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(collection)) {
  status(feedback, 'This collection link is invalid.', true);
  content.append(node('a', { href: '/collections/', textContent: 'Browse collections' }));
} else {
  api(collection ? '/collections/' + collection : '/collections').then(data => {
    status(feedback, '');
    if (collection) renderCollection(data);
    else renderIndex(data);
    feedback.hidden = !feedback.textContent;
  }).catch(error => status(feedback, error.message, true));
}

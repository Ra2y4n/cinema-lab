import { api, artwork, heading, movieCard, node, personLink, section, status } from './shared.js';

const content = document.querySelector('#filmmaker-content');
const feedback = document.querySelector('#filmmaker-status');
const id = new URLSearchParams(location.search).get('id');

function filmmakerCard(person) {
  return node('a', { className: 'item-card', href: personLink(person.id) },
    person.portrait ? artwork(person.portrait, { portrait: true }) : null,
    node('h3', { textContent: person.name }),
    person.region ? node('p', { textContent: person.region }) : null,
    person.summary ? node('p', { textContent: person.summary }) : null);
}

function renderIndex(data) {
  content.className = 'item-grid item-grid--wide';
  content.replaceChildren(...data.items.map(filmmakerCard));
  if (!data.items.length) status(feedback, 'No filmmaker profiles are available.');
}

function renderProfile(profile) {
  heading(profile.name);
  document.querySelector('.page-title p').hidden = true;
  content.append(node('a', { href: '/filmmakers/', textContent: 'All filmmakers' }));
  const facts = [
    profile.birthplace,
    profile.birthday ? 'Born ' + new Date(profile.birthday + 'T00:00:00Z').toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' }) : '',
    profile.deathday ? 'Died ' + new Date(profile.deathday + 'T00:00:00Z').toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' }) : '',
  ].filter(Boolean);
  content.append(node('section', { className: 'detail-layout section-gap' },
    artwork(profile.portrait, { portrait: true, eager: true }),
    node('div', {},
      node('ul', { className: 'metadata', ariaLabel: 'Biographical details' }, ...facts.map(text => node('li', { textContent: text }))),
      node('p', { className: 'intro biography', textContent: profile.biography || 'A biography is unavailable.' }))));
  if (profile.highlights?.length && profile.highlights.length < profile.filmography.length) {
    content.append(section('Notable films', node('div', { className: 'item-grid' }, ...profile.highlights.map(movieCard))));
  }
  content.append(section('Filmography', profile.filmography.length
    ? node('div', { className: 'item-grid' }, ...profile.filmography.map(movieCard))
    : node('p', { textContent: 'No film credits are available.' })));
  if (profile.related.length) {
    content.append(section('Related filmmakers', node('div', { className: 'item-grid item-grid--wide' }, ...profile.related.map(filmmakerCard))));
  }
}

if (id !== null && !/^[1-9]\d*$/.test(id)) {
  status(feedback, 'This filmmaker link is invalid.', true);
  content.append(node('a', { href: '/filmmakers/', textContent: 'Browse filmmakers' }));
} else {
  api(id ? '/filmmakers/' + id : '/filmmakers').then(data => {
    status(feedback, '');
    if (id) renderProfile(data);
    else renderIndex(data);
    feedback.hidden = !feedback.textContent;
  }).catch(error => status(feedback, error.message, true));
}

import { api, artwork, heading, movieCard, node, personCard, section, status, year } from './shared.js';
import { addFilmTools } from './movie-tools.js';

const target = document.querySelector('#movie');
const feedback = document.querySelector('#movie-status');

function renderMovie(movie) {
  heading(movie.title);
  const facts = [
    year(movie.releaseDate),
    movie.runtime ? movie.runtime + ' min' : '',
    movie.rating > 0 ? 'TMDB ' + movie.rating.toFixed(1) + '/10' : '',
    movie.language ? movie.language.toUpperCase() : '',
    ...movie.genres.map(genre => genre.name),
  ].filter(Boolean);

  const detail = node('section', { className: 'detail-layout' },
    artwork(movie.poster, { eager: true }),
    node('div', {},
      node('ul', { className: 'metadata', ariaLabel: 'Film information' }, ...facts.map(text => node('li', { textContent: text }))),
      movie.overview ? node('p', { className: 'intro', textContent: movie.overview }) : null));
  target.append(detail);
  if (movie.backdrop) {
    const backdrop = artwork(movie.backdrop);
    backdrop.classList.add('artwork--backdrop');
    target.append(backdrop);
  }

  if (movie.directors.length) {
    target.append(section('Directed by', node('div', { className: 'credit-grid' }, ...movie.directors.map(personCard))));
  }
  if (movie.cast.length) {
    target.append(section('Cast', node('div', { className: 'credit-grid' }, ...movie.cast.map(personCard))));
  }
  const crew = (movie.crew || []).filter(person => !movie.directors.some(director => director.id === person.id));
  if (crew.length) {
    target.append(section('Crew', node('div', { className: 'credit-grid' }, ...crew.map(personCard))));
  }
  const videos = movie.trailers.filter(video => /^[\w-]{11}$/.test(video.id));
  if (videos.length) {
    const player = node('div', { className: 'stack' });
    const actions = node('div', { className: 'button-row' });
    for (const video of videos) {
      const trigger = node('button', { textContent: video.name || 'Play trailer', type: 'button', ariaPressed: 'false' });
      trigger.addEventListener('click', () => {
        for (const button of actions.children) button.ariaPressed = String(button === trigger);
        const frame = node('iframe', {
          className: 'trailer',
          title: video.name || movie.title + ' trailer',
          src: 'https://www.youtube-nocookie.com/embed/' + video.id,
          allowFullscreen: true,
          referrerPolicy: 'strict-origin-when-cross-origin',
        });
        player.replaceChildren(frame);
      });
      actions.append(trigger);
    }
    target.append(section('Trailers', node('div', { className: 'stack' }, actions, player)));
  }
  if (movie.recommendations.length) {
    target.append(section('Related films', node('div', { className: 'item-grid' }, ...movie.recommendations.map(movieCard))));
  }
  addFilmTools(detail.lastElementChild, movie);
}

const id = new URLSearchParams(location.search).get('id');
if (!/^[1-9]\d*$/.test(id || '')) {
  status(feedback, 'Select a film from Discover to see its details.');
  target.append(node('a', { href: '/discover/', textContent: 'Browse films' }));
} else {
  api('/movies/' + id).then(movie => {
    renderMovie(movie);
    feedback.hidden = true;
  }).catch(error => status(feedback, error.message, true));
}

import { api, node, status } from './shared.js';
import { getSession, mutate, posterPath } from './session.js';

const marks = [['watchlist', 'Watchlist'], ['favourite', 'Favourite'], ['watched', 'Watched']];

export async function addFilmTools(container, movie) {
  const panel = node('section', { className: 'panel section-gap' }, node('h2', { textContent: 'My Cinema' }));
  const message = node('p', { className: 'status', role: 'status', textContent: 'Checking sign-in…' });
  panel.append(message);
  container.append(panel);
  try {
    const { user, accountsAvailable } = await getSession();
    if (accountsAvailable === false) {
      panel.remove();
      return;
    }
    if (!user) {
      status(message, '');
      panel.append(node('a', { href: '/my-cinema/?film=' + encodeURIComponent(movie.id), textContent: 'Sign in to save this film' }));
      return;
    }
    const { entries } = await api('/me/cinema');
    let entry = entries.find(item => Number(item.movieId) === Number(movie.id)) || {};
    const toggles = node('div', { className: 'button-row' });
    const rating = node('select', { name: 'rating' },
      node('option', { textContent: 'Unrated', value: '' }),
      ...Array.from({ length: 10 }, (_, i) => node('option', { textContent: String(i + 1), value: String(i + 1) })));
    const review = node('textarea', { name: 'review', maxLength: 2000 });
    rating.value = entry.rating ?? '';
    review.value = entry.review || '';
    const save = node('button', { textContent: 'Save rating and review', className: 'primary' });
    const form = node('form', { className: 'stack' }, node('label', {}, 'Personal rating out of 10', rating),
      node('label', {}, 'Review', review), node('div', {}, save));
    const sync = () => {
      for (const button of toggles.children) button.ariaPressed = String(!!entry[button.name]);
    };
    const update = async change => {
      const controls = [...toggles.children, ...form.elements];
      for (const control of controls) control.disabled = true;
      status(message, 'Saving…');
      try {
        const result = await mutate('/me/movies/' + movie.id, 'PATCH', {
          title: movie.title,
          posterPath: posterPath(movie.poster),
          ...change,
        });
        entry = result.entry;
        sync();
        status(message, 'Saved to My Cinema.');
      } catch (error) {
        status(message, error.message, true);
      } finally {
        for (const control of controls) control.disabled = false;
      }
    };
    for (const [key, label] of marks) {
      const button = node('button', { name: key, textContent: label, type: 'button' });
      button.addEventListener('click', () => update({ [key]: !entry[key] }));
      toggles.append(button);
    }
    sync();
    form.addEventListener('submit', event => {
      event.preventDefault();
      update({ rating: rating.value ? Number(rating.value) : null, review: review.value });
    });
    panel.insertBefore(node('div', { className: 'stack' }, toggles, form), message);
    status(message, '');
  } catch (error) {
    status(message, error.message, true);
  }
}

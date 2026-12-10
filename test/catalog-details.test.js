import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getFilmmakerDetails, getMovieDetails, validateCatalogId } from '../src/catalog/details.js';
import { imageUrl } from '../src/catalog/movies.js';

test('movie details normalize directors, cast, crew, safe trailers and similar films', async () => {
  const get = async (path, query) => {
    assert.equal(path, '/movie/42');
    assert.equal(query.append_to_response, 'credits,videos,recommendations,similar');
    return {
      id: 42, title: 'Example', runtime: 95, genres: [{ id: 18, name: 'Drama' }],
      credits: {
        crew: [{ id: 1, name: 'Director', job: 'Director' }, { id: 2, name: 'Writer', job: 'Screenplay' }],
        cast: [{ id: 3, name: 'Actor', character: 'Lead', profile_path: '/actor.jpg' }],
      },
      videos: { results: [
        { site: 'YouTube', type: 'Trailer', key: 'abc123-_xyz', name: 'Trailer', official: true },
        { site: 'YouTube', type: 'Trailer', key: 'https://malicious.invalid', name: 'Invalid' },
        { site: 'Vimeo', type: 'Trailer', key: 'abc123-_xyz', name: 'Unsupported' },
      ] },
      similar: { results: [{ id: 43, title: 'Similar' }] },
      recommendations: { results: [] },
    };
  };
  const movie = await getMovieDetails(get, 42, imageUrl);
  assert.equal(movie.runtime, 95);
  assert.deepEqual(movie.genreIds, [18]);
  assert.equal(movie.directors[0].role, 'Director');
  assert.equal(movie.crew[0].role, 'Screenplay');
  assert.equal(movie.cast[0].role, 'Lead');
  assert.equal(movie.cast[0].portrait, 'https://image.tmdb.org/t/p/w185/actor.jpg');
  assert.deepEqual(movie.trailers, [{ id: 'abc123-_xyz', name: 'Trailer', url: 'https://www.youtube.com/watch?v=abc123-_xyz' }]);
  assert.deepEqual(movie.recommendations, movie.similar);
});

test('filmmaker details prioritize distinct directing credits and fall back to acting', async () => {
  const acting = { id: 19, title: 'Actor film', release_date: '2021-01-01', character: 'Lead' };
  const directing = { id: 20, title: 'Director film', release_date: '2005-01-01', job: 'Director', vote_count: 40 };
  const get = crew => async (path, query) => {
    assert.equal(path, '/person/1032');
    assert.equal(query.append_to_response, 'movie_credits');
    return {
      id: 1032, name: 'Martin Scorsese', biography: 'An example biography.',
      movie_credits: { crew, cast: [acting] },
    };
  };
  const director = await getFilmmakerDetails(get([directing, directing]), 1032, imageUrl);
  assert.deepEqual(director.filmography.map(film => film.id), [20]);
  assert.equal(director.highlights[0].role, 'Director');
  assert.ok(director.related.every(person => person.id !== 1032));
  const actor = await getFilmmakerDetails(get([]), 1032, imageUrl);
  assert.equal(actor.filmography[0].role, 'Lead');
});

test('catalogue IDs are restricted to decimal values accepted by the upstream API', () => {
  assert.equal(validateCatalogId('2147483647'), 2_147_483_647);
  for (const id of ['0', '-4', '012', '123e2', '2147483648', 'movie/5']) {
    assert.throws(() => validateCatalogId(id), { status: 400 });
  }
});

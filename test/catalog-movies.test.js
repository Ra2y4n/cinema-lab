import assert from 'node:assert/strict';
import { test } from 'node:test';
import { browseMovies, parseMovieQuery } from '../src/catalog/movies.js';

test('discover passes genre, year, original language, rating, sorting and page to TMDB', async () => {
  const query = parseMovieQuery({ genre: '18', year: '2020', language: 'ko', rating: '7.5', sort: 'rating', page: '2' });
  const get = async (path, params) => {
    assert.equal(path, '/discover/movie');
    assert.deepEqual(params, {
      page: 2, include_adult: false, with_genres: '18', primary_release_year: '2020',
      with_original_language: 'ko', 'vote_average.gte': '7.5', 'vote_count.gte': 100,
      sort_by: 'vote_average.desc',
    });
    return {
      results: [{
        id: 5, title: 'Example', release_date: '2020-01-01', poster_path: '/poster.jpg',
        backdrop_path: '//untrusted.example/background.jpg', original_language: 'ko',
        vote_average: 8, genre_ids: [18],
      }],
      total_pages: 3,
      total_results: 48,
    };
  };
  assert.deepEqual(await browseMovies(get, query), {
    items: [{
      id: 5, title: 'Example', overview: '', releaseDate: '2020-01-01', rating: 8,
      poster: 'https://image.tmdb.org/t/p/w500/poster.jpg', backdrop: null, genreIds: [18], language: 'ko',
    }],
    page: 2, totalPages: 3, totalResults: 48,
  });
});

test('simple title search preserves upstream relevance and pagination', async () => {
  const data = await browseMovies(async (path, params) => {
    assert.equal(path, '/search/movie');
    assert.deepEqual(params, { query: 'A & B', page: 2, include_adult: false, primary_release_year: '2020' });
    return { total_pages: 3, total_results: 45, results: [{ id: 1, title: 'A & B' }] };
  }, parseMovieQuery({ q: '  A & B  ', page: '2', year: '2020' }));
  assert.equal(data.items[0].title, 'A & B');
  assert.equal(data.totalPages, 3);
});

test('filtered title search paginates the matching window and sorts across upstream pages', async () => {
  const pages = [];
  const query = parseMovieQuery({ q: 'Home', genre: '18', rating: '7', sort: 'newest' });
  const data = await browseMovies(async (path, params) => {
    assert.equal(path, '/search/movie');
    pages.push(params.page);
    return {
      total_pages: 12,
      results: [{
        id: params.page,
        title: 'Home',
        release_date: `20${10 + params.page}-01-01`,
        vote_average: params.page === 9 ? 6 : 8,
        adult: params.page === 8,
        genre_ids: params.page === 7 ? [35] : [18],
      }],
    };
  }, query);
  assert.deepEqual(pages, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(data.items.map(movie => movie.id), [10, 6, 5, 4, 3, 2, 1]);
  assert.equal(data.totalResults, 7);
  assert.equal(data.windowLimited, true);
});

test('browse shortcuts and composed upcoming filters use the expected upstream routes', async () => {
  const modes = { trending: '/trending/movie/week', upcoming: '/movie/upcoming', popular: '/movie/popular', 'top-rated': '/movie/top_rated' };
  for (const [mode, expectedPath] of Object.entries(modes)) {
    await browseMovies(async path => {
      assert.equal(path, expectedPath);
      return { results: [] };
    }, parseMovieQuery({ mode }));
  }
  await browseMovies(async (path, params) => {
    assert.equal(path, '/discover/movie');
    assert.equal(params['primary_release_date.gte'], '2026-12-10');
    assert.equal(params['primary_release_date.lte'], '2027-03-10');
    assert.equal(params.with_original_language, 'hi');
    return { results: [] };
  }, parseMovieQuery({ mode: 'upcoming', language: 'hi' }), undefined, new Date('2026-12-10'));
});

test('rejects repeated and out-of-range filters before calling upstream', () => {
  for (const query of [{ page: '0' }, { page: '501' }, { year: '1800' }, { sort: 'title' }, { language: ['ko', 'en'] }, { rating: '11' }, { genre: '18,35' }]) {
    assert.throws(() => parseMovieQuery(query), { status: 400 });
  }
});

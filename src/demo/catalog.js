import { genres } from '../catalog/editorial.js';
import { demoMovieDetails, demoMovies } from './movies.js';
import { demoPeople } from './people.js';

const moviesById = new Map(demoMovies.map(movie => [movie.id, movie]));
const browsePaths = new Set([
  '/discover/movie', '/search/movie', '/trending/movie/week',
  '/movie/popular', '/movie/top_rated', '/movie/upcoming',
]);
const comparators = {
  'vote_average.desc': (a, b) => b.vote_average - a.vote_average,
  'primary_release_date.asc': (a, b) => a.release_date.localeCompare(b.release_date),
  'primary_release_date.desc': (a, b) => b.release_date.localeCompare(a.release_date),
  'popularity.desc': (a, b) => b.popularity - a.popularity,
};

function listResponse(path, query) {
  const value = name => query.get(name);
  const title = value('query')?.toLowerCase();
  const year = value('primary_release_year');
  const genre = Number(value('with_genres'));
  const language = value('with_original_language');
  const minimum = Number(value('vote_average.gte'));
  const votes = Number(value('vote_count.gte') || (path === '/movie/top_rated' ? 100 : 0));
  const from = value('primary_release_date.gte');
  const until = value('primary_release_date.lte');
  const day = new Date().toISOString().slice(0, 10);
  const sort = value('sort_by') || (path === '/movie/top_rated' ? 'vote_average.desc' : 'popularity.desc');
  const rows = demoMovies.filter(movie =>
    (!title || movie.title.toLowerCase().includes(title))
    && (!year || movie.release_date.startsWith(year))
    && (!genre || movie.genre_ids.includes(genre))
    && (!language || movie.original_language === language)
    && movie.vote_average >= minimum
    && movie.vote_count >= votes
    && (!from || movie.release_date >= from)
    && (!until || movie.release_date <= until)
    && (path !== '/movie/upcoming' || movie.release_date >= day)
  ).sort(comparators[sort] || comparators['popularity.desc']);

  const page = Number(value('page') || 1);
  const pageSize = 12;
  return {
    results: rows.slice((page - 1) * pageSize, page * pageSize),
    page,
    total_results: rows.length,
    total_pages: Math.ceil(rows.length / pageSize),
  };
}

function movieResponse(movie) {
  const details = demoMovieDetails.get(movie.id);
  const director = details?.director;
  const recommendations = demoMovies.filter(candidate => candidate.id !== movie.id
    && candidate.genre_ids.some(id => movie.genre_ids.includes(id))).slice(0, 4);
  return {
    ...movie,
    runtime: details?.runtime,
    genres: genres.filter(genre => movie.genre_ids.includes(genre.id)),
    credits: {
      cast: (details?.cast || []).map(([id, name, character]) => ({ id, name, character })),
      crew: director ? [{ id: director[0], name: director[1], job: 'Director' }] : [],
    },
    recommendations: { results: recommendations },
    similar: { results: recommendations },
    videos: { results: details?.trailer ? [{ key: details.trailer, name: 'Official trailer', site: 'YouTube', type: 'Trailer', official: true }] : [] },
  };
}

function personResponse(id) {
  const directing = [...demoMovieDetails.entries()].filter(([, details]) => details.director?.[0] === id);
  const acting = [...demoMovieDetails.entries()].filter(([, details]) => details.cast?.some(person => person[0] === id));
  const entry = demoPeople.get(id);
  const name = entry?.name || directing[0]?.[1].director[1]
    || acting[0]?.[1].cast.find(person => person[0] === id)[1];
  if (!name) return null;

  return {
    id,
    ...entry,
    name,
    movie_credits: {
      crew: directing.map(([movieId]) => ({ ...moviesById.get(movieId), job: 'Director' })),
      cast: acting.map(([movieId, details]) => ({
        ...moviesById.get(movieId),
        character: details.cast.find(person => person[0] === id)[2],
      })),
    },
  };
}

export async function demoCatalogFetch(input, options = {}) {
  options.signal?.throwIfAborted();
  const url = new URL(input);
  const path = url.pathname.replace(/^\/3(?=\/)/, '');
  if (browsePaths.has(path)) return Response.json(listResponse(path, url.searchParams));
  const movie = path.match(/^\/movie\/(\d+)$/);
  if (movie && moviesById.has(Number(movie[1]))) {
    return Response.json(movieResponse(moviesById.get(Number(movie[1]))));
  }
  const person = path.match(/^\/person\/(\d+)$/);
  const personData = person && personResponse(Number(person[1]));
  if (personData) return Response.json(personData);
  return Response.json({ status_message: 'Fixture not found' }, { status: 404 });
}

export function demoImageResolver(path) {
  return typeof path === 'string' && /^\/images\/programme\/[a-z0-9-]+\.jpg$/.test(path) ? path : null;
}

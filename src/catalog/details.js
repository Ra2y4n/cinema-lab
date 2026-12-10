import { CatalogError } from './client.js';
import { filmmakers } from './editorial.js';
import { movieSummary } from './movies.js';

export function validateCatalogId(value) {
  if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2_147_483_647) {
    throw new CatalogError(400, 'Invalid catalogue ID.');
  }
  return Number(value);
}

export function assertMovie(movie, id) {
  if (movie?.id !== id || typeof movie.title !== 'string') {
    throw new CatalogError(502, 'The movie catalogue returned an invalid response.');
  }
  if (movie.adult === true) throw new CatalogError(404, 'Catalogue item not found.');
}

function personSummary(person, role, resolveImage) {
  return {
    id: person.id,
    name: person.name,
    role,
    portrait: resolveImage(person.profile_path, 'w185'),
  };
}

function publicMovies(movies) {
  return (movies ?? []).filter(movie => movie?.adult !== true && Number.isSafeInteger(movie?.id) && typeof movie.title === 'string');
}

function trailers(videos) {
  return (videos ?? []).filter(video => video.site === 'YouTube'
    && video.type === 'Trailer'
    && /^[\w-]{11}$/.test(video.key ?? ''))
    .sort((a, b) => Number(Boolean(b.official)) - Number(Boolean(a.official)))
    .slice(0, 4)
    .map(video => ({ id: video.key, name: video.name, url: `https://www.youtube.com/watch?v=${video.key}` }));
}

export async function getMovieDetails(get, id, resolveImage) {
  const movie = await get(`/movie/${id}`, { append_to_response: 'credits,videos,recommendations,similar' });
  assertMovie(movie, id);
  const cast = movie.credits?.cast ?? [];
  const crew = movie.credits?.crew ?? [];
  const directors = crew.filter(person => person.job === 'Director');
  const summarize = items => publicMovies(items).slice(0, 12).map(item => movieSummary(item, resolveImage));
  const similar = summarize(movie.similar?.results);
  const recommendations = summarize(movie.recommendations?.results);
  return {
    ...movieSummary(movie, resolveImage),
    genres: movie.genres ?? [],
    runtime: movie.runtime || null,
    directors: directors.map(person => personSummary(person, 'Director', resolveImage)),
    cast: cast.slice(0, 18).map(person => personSummary(person, person.character, resolveImage)),
    crew: crew
      .filter(person => ['Screenplay', 'Writer', 'Director of Photography', 'Editor', 'Original Music Composer'].includes(person.job))
      .slice(0, 20)
      .map(person => personSummary(person, person.job, resolveImage)),
    trailers: trailers(movie.videos?.results),
    recommendations: recommendations.length ? recommendations : similar,
    similar,
  };
}

export async function getFilmmakerDetails(get, id, resolveImage) {
  const person = await get(`/person/${id}`, { append_to_response: 'movie_credits' });
  if (person?.id !== id || typeof person.name !== 'string') {
    throw new CatalogError(502, 'The movie catalogue returned an invalid response.');
  }
  if (person.adult === true) throw new CatalogError(404, 'Catalogue item not found.');
  const directing = publicMovies(person.movie_credits?.crew).filter(credit => credit.job === 'Director');
  const otherCredits = [...publicMovies(person.movie_credits?.crew), ...publicMovies(person.movie_credits?.cast)];
  const credits = directing.length ? directing : otherCredits;
  const unique = [...new Map(credits.map(credit => [credit.id, credit])).values()];
  const summarize = credit => ({ ...movieSummary(credit, resolveImage), role: credit.job ?? credit.character ?? null });
  const filmography = [...unique].sort((a, b) => (b.release_date || '').localeCompare(a.release_date || '')).map(summarize);
  const highlights = [...unique].sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0)).slice(0, 5).map(summarize);
  return {
    ...personSummary(person, person.known_for_department ?? null, resolveImage),
    biography: person.biography ?? '',
    birthday: person.birthday ?? null,
    deathday: person.deathday ?? null,
    birthplace: person.place_of_birth ?? null,
    filmography,
    highlights,
    related: filmmakers.filter(entry => entry.id !== id).slice(0, 3),
  };
}

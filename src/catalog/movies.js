import { CatalogError } from './client.js';

const sortFields = new Map([
  ['popular', 'popularity.desc'],
  ['rating', 'vote_average.desc'],
  ['newest', 'primary_release_date.desc'],
  ['oldest', 'primary_release_date.asc'],
]);
const browsePaths = new Map([
  ['trending', '/trending/movie/week'],
  ['popular', '/movie/popular'],
  ['top-rated', '/movie/top_rated'],
  ['upcoming', '/movie/upcoming'],
]);
const maxUpstreamPages = 500;
const filterWindow = 10;
const pageSize = 20;

function optionalString(value, name, pattern) {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new CatalogError(400, `Invalid ${name}.`);
  }
  return value;
}

export function parseMovieQuery(query, currentYear = new Date().getUTCFullYear()) {
  const page = Number(optionalString(query.page, 'page', /^\d{1,3}$/) ?? 1);
  const year = optionalString(query.year, 'year', /^\d{4}$/);
  const genre = optionalString(query.genre, 'genre', /^[1-9]\d{0,4}$/);
  const language = optionalString(query.language, 'original language', /^[a-z]{2}$/);
  const rating = optionalString(query.rating, 'minimum rating', /^(?:[0-9](?:\.\d)?|10(?:\.0)?)$/);
  const q = optionalString(query.q, 'search term', /^.{1,120}$/u)?.trim();
  const sort = optionalString(query.sort, 'sort order', /^(popular|rating|newest|oldest)$/);
  const mode = optionalString(query.mode, 'browse mode', /^(discover|trending|popular|top-rated|upcoming)$/);
  if (page < 1 || page > maxUpstreamPages) throw new CatalogError(400, 'Page must be between 1 and 500.');
  if (year && (Number(year) < 1874 || Number(year) > currentYear + 10)) {
    throw new CatalogError(400, 'Invalid year.');
  }
  return { q, page, year, genre, language, rating, sort, mode };
}

export function imageUrl(path, size) {
  if (typeof path !== 'string' || !/^\/[\w-]+\.(?:jpe?g|png|webp)$/i.test(path)) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function movieSummary(movie, resolveImage = imageUrl) {
  return {
    id: movie.id,
    title: movie.title,
    overview: movie.overview ?? '',
    releaseDate: movie.release_date || null,
    rating: movie.vote_count === 0 ? null : (movie.vote_average ?? null),
    poster: resolveImage(movie.poster_path, 'w500'),
    backdrop: resolveImage(movie.backdrop_path, 'w780'),
    genreIds: movie.genre_ids ?? movie.genres?.map(genre => genre.id) ?? [],
    language: movie.original_language ?? null,
  };
}

function visibleMovies(data) {
  if (!Array.isArray(data?.results)) throw new CatalogError(502, 'The movie catalogue returned an invalid response.');
  return data.results.filter(movie => movie && movie.adult !== true && Number.isSafeInteger(movie.id) && typeof movie.title === 'string');
}

function mapPage(data, page, resolveImage) {
  return {
    items: visibleMovies(data).map(movie => movieSummary(movie, resolveImage)),
    page,
    totalPages: Math.min(data.total_pages ?? 0, maxUpstreamPages),
    totalResults: data.total_results ?? 0,
  };
}

function matchesFilters(movie, { genre, language, rating, year }) {
  return (!genre || movie.genre_ids?.includes(Number(genre)))
    && (!language || movie.original_language === language)
    && (rating === undefined || (movie.vote_count !== 0 && movie.vote_average >= Number(rating)))
    && (!year || movie.release_date?.startsWith(`${year}-`));
}

const compareMovies = {
  popular: (a, b) => (b.popularity ?? 0) - (a.popularity ?? 0),
  rating: (a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0),
  newest: (a, b) => (b.release_date || '').localeCompare(a.release_date || ''),
  oldest: (a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'),
};

async function filterPages(get, path, params, query, resolveImage) {
  const firstPage = await get(path, { ...params, page: 1 });
  const fetched = visibleMovies(firstPage);
  const pagesToFetch = Math.min(firstPage.total_pages ?? 1, filterWindow);
  for (let from = 2; from <= pagesToFetch; from += 3) {
    const count = Math.min(3, pagesToFetch - from + 1);
    const pages = await Promise.all(Array.from({ length: count }, (_, index) =>
      get(path, { ...params, page: from + index })));
    for (const page of pages) fetched.push(...visibleMovies(page));
  }
  const movies = [...new Map(fetched.filter(movie => matchesFilters(movie, query)).map(movie => [movie.id, movie])).values()];
  if (query.sort) movies.sort(compareMovies[query.sort]);
  const offset = (query.page - 1) * pageSize;
  return {
    items: movies.slice(offset, offset + pageSize).map(movie => movieSummary(movie, resolveImage)),
    page: query.page,
    totalPages: Math.ceil(movies.length / pageSize),
    totalResults: movies.length,
    windowLimited: firstPage.total_pages > filterWindow,
  };
}

export async function browseMovies(get, query, resolveImage, now = new Date()) {
  const { q, page, year, genre, language, rating, sort, mode } = query;
  const hasFilters = Boolean(year || genre || language || rating);
  if (q) {
    const params = { query: q, include_adult: false, primary_release_year: year };
    if (genre || language || rating || sort) return filterPages(get, '/search/movie', params, query, resolveImage);
    return mapPage(await get('/search/movie', { ...params, page }), page, resolveImage);
  }
  if (mode === 'trending' && (hasFilters || sort)) {
    return filterPages(get, browsePaths.get(mode), {}, query, resolveImage);
  }
  if (browsePaths.has(mode) && !hasFilters && !sort) {
    return mapPage(await get(browsePaths.get(mode), { page }), page, resolveImage);
  }

  const params = {
    page,
    include_adult: false,
    with_genres: genre,
    primary_release_year: year,
    with_original_language: language,
    'vote_average.gte': rating,
    sort_by: sortFields.get(sort) ?? 'popularity.desc',
  };
  if (mode === 'top-rated' || sort === 'rating') {
    params['vote_count.gte'] = 100;
    if (!sort) params.sort_by = sortFields.get('rating');
  }
  if (mode === 'upcoming') {
    params['primary_release_date.gte'] = now.toISOString().slice(0, 10);
    params['primary_release_date.lte'] = new Date(now.getTime() + 90 * 86_400_000).toISOString().slice(0, 10);
    if (!sort) params.sort_by = sortFields.get('oldest');
  }
  return mapPage(await get('/discover/movie', params), page, resolveImage);
}

import { readRuntimeConfig } from '../src/config.js';

const upstreamSearch = 'https://api.themoviedb.org/3/search/movie?query=Past%20Lives';
const movieId = 666277;
const filmmakerId = 7467;

class VerificationError extends Error {}

async function request(fetchImpl, url, label, headers) {
  try {
    return await fetchImpl(url, { headers, redirect: 'error', signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new VerificationError(label + ' could not be reached. Check the connection and retry.');
  }
}

async function json(fetchImpl, url, label, headers) {
  const response = await request(fetchImpl, url, label, headers);
  if (!response.ok) {
    await response.body?.cancel();
    throw new VerificationError(label + ' returned HTTP ' + response.status + '.');
  }
  try {
    return await response.json();
  } catch {
    throw new VerificationError(label + ' did not return valid JSON.');
  }
}

async function verifyImage(fetchImpl, value, label) {
  const url = typeof value === 'string' ? URL.parse(value) : null;
  if (!url || url.origin !== 'https://image.tmdb.org' || !url.pathname.startsWith('/t/p/')) {
    throw new VerificationError(label + ' is missing or is outside the TMDB image CDN.');
  }
  const response = await request(fetchImpl, url.href, label);
  try {
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
      throw new VerificationError(label + ' did not return an image (HTTP ' + response.status + ').');
    }
  } finally {
    await response.body?.cancel();
  }
}

export async function verifyLiveTmdb({
  config = readRuntimeConfig(),
  fetchImpl = fetch,
  authOnly = false,
  report = console.log
} = {}) {
  if (!config.tmdbToken) {
    throw new VerificationError('TMDB_READ_ACCESS_TOKEN is empty. The live check cannot run.');
  }
  await json(fetchImpl, upstreamSearch, 'TMDB authorization check', {
    Accept: 'application/json',
    Authorization: 'Bearer ' + config.tmdbToken
  });
  report('TMDB accepted the API Read Access Token.');
  if (authOnly) return;

  const origin = 'http://127.0.0.1:' + config.port;
  const read = (path, label) => json(fetchImpl, origin + path, label);
  const status = await read('/api/status', 'Cinema Lab status');
  if (status.catalog !== 'live') {
    throw new VerificationError('The running Cinema Lab instance is not in live mode. Check CINEMA_DEMO_CATALOG and restart it.');
  }

  const [search, trending, movie, filmmaker] = await Promise.all([
    read('/api/movies?q=Past+Lives', 'Movie search'),
    read('/api/movies?mode=trending', 'Trending movies'),
    read('/api/movies/' + movieId, 'Movie details'),
    read('/api/filmmakers/' + filmmakerId, 'Filmmaker details')
  ]);
  if (!search.items?.some(item => item.id === movieId)) {
    throw new VerificationError('Movie search did not return the expected title.');
  }
  if (!trending.items?.length) throw new VerificationError('Trending movies returned no titles.');
  if (movie.id !== movieId || !movie.cast?.some(person => person.name === 'Greta Lee')) {
    throw new VerificationError('Movie details did not return the expected title and cast.');
  }
  if (filmmaker.id !== filmmakerId || !filmmaker.filmography?.length) {
    throw new VerificationError('Filmmaker details did not return the expected filmography.');
  }

  await Promise.all([
    verifyImage(fetchImpl, movie.poster, 'TMDB poster'),
    verifyImage(fetchImpl, movie.backdrop, 'TMDB backdrop')
  ]);
  report('Live search, trending movies, movie details, cast, filmmaker filmography, poster and backdrop passed.');
}

if (import.meta.main) {
  try {
    await verifyLiveTmdb({ authOnly: process.argv.includes('--auth-only') });
  } catch (error) {
    console.error(error instanceof VerificationError ? error.message : 'The TMDB check could not run. Check the local runtime settings.');
    process.exitCode = 1;
  }
}

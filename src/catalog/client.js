const endpoint = 'https://api.themoviedb.org/3';
const maxCachedResponses = 200;

export class CatalogError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createTmdbClient({
  token = process.env.TMDB_READ_ACCESS_TOKEN,
  fetchImpl = fetch,
  timeoutMs = 5000,
  cacheMs = 300_000,
} = {}) {
  const cache = new Map();
  const pending = new Map();

  async function request(url) {
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        redirect: 'error',
        signal,
      });
      if (response.status === 404) throw new CatalogError(404, 'Catalogue item not found.');
      if ([401, 403, 429].includes(response.status)) {
        throw new CatalogError(503, 'The movie catalogue is temporarily unavailable.');
      }
      if (!response.ok) throw new CatalogError(502, 'The movie catalogue could not be loaded.');
      return await response.json();
    } catch (error) {
      if (error instanceof CatalogError) throw error;
      if (signal.aborted) throw new CatalogError(504, 'The movie catalogue took too long to respond.');
      throw new CatalogError(502, 'The movie catalogue could not be loaded.');
    }
  }

  return async function get(path, parameters = {}) {
    if (!token?.trim()) throw new CatalogError(503, 'TMDB is not configured on this server.');

    const url = new URL(endpoint + path);
    for (const [name, value] of Object.entries(parameters)) {
      if (value !== undefined) url.searchParams.set(name, value);
    }
    const key = url.href;
    const cached = cache.get(key);
    if (cached && cached.expires > Date.now()) return cached.data;
    cache.delete(key);
    if (pending.has(key)) return pending.get(key);

    const result = request(url).then(data => {
      if (cacheMs > 0) {
        if (cache.size >= maxCachedResponses) cache.delete(cache.keys().next().value);
        cache.set(key, { data, expires: Date.now() + cacheMs });
      }
      return data;
    }).finally(() => pending.delete(key));
    pending.set(key, result);
    return result;
  };
}

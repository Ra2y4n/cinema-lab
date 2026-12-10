import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTmdbClient } from '../src/catalog/client.js';

test('TMDB client uses a bearer header, encodes queries, and coalesces requests', async () => {
  let calls = 0;
  const get = createTmdbClient({
    token: 'example-token',
    fetchImpl: async (url, options) => {
      calls += 1;
      assert.equal(url.origin, 'https://api.themoviedb.org');
      assert.equal(url.pathname, '/3/search/movie');
      assert.equal(url.searchParams.get('query'), 'A & B');
      assert.equal(url.href.includes('example-token'), false);
      assert.equal(options.headers.Authorization, 'Bearer example-token');
      assert.equal(options.redirect, 'error');
      return Response.json({ results: [] });
    },
  });
  const params = { query: 'A & B' };
  await Promise.all([get('/search/movie', params), get('/search/movie', params)]);
  assert.deepEqual(await get('/search/movie', params), { results: [] });
  assert.equal(calls, 1);
});

test('TMDB client maps missing credentials and upstream failures safely', async () => {
  const missing = createTmdbClient({ token: '', fetchImpl: () => assert.fail('unexpected network request') });
  await assert.rejects(missing('/movie/1'), { status: 503 });
  for (const [upstream, expected] of [[401, 503], [404, 404], [429, 503], [500, 502]]) {
    const get = createTmdbClient({
      token: 'private-test-token',
      fetchImpl: async () => new Response('private-test-token', { status: upstream }),
    });
    await assert.rejects(get('/movie/1'), error => error.status === expected && !error.message.includes('private-test-token'));
  }
});

test('TMDB request timeouts are exposed as a gateway timeout', async () => {
  const get = createTmdbClient({
    token: 'example-token',
    timeoutMs: 5,
    fetchImpl: (_url, { signal }) => new Promise((resolve, reject) => {
      const keepAlive = setTimeout(() => resolve(Response.json({})), 1000);
      signal.addEventListener('abort', () => {
        clearTimeout(keepAlive);
        reject(signal.reason);
      }, { once: true });
    }),
  });
  await assert.rejects(get('/movie/1'), { status: 504 });
});

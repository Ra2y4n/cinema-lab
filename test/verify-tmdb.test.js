import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyLiveTmdb } from '../scripts/verify-tmdb.js';

const token = 'fixture-bearer';
const silent = () => {};
const poster = 'https://image.tmdb.org/t/p/w500/poster.jpg';
const backdrop = 'https://image.tmdb.org/t/p/w780/backdrop.jpg';
const config = { tmdbToken: token, port: 43115 };

function fixtureFetch(overrides = {}) {
  return async (input, options) => {
    const url = new URL(input);
    if (url.hostname === 'api.themoviedb.org') {
      assert.equal(options.headers.Authorization, 'Bearer ' + token);
      return Response.json({ results: [] }, { status: overrides.authStatus || 200 });
    }
    assert.equal(options.headers, undefined);
    if (url.hostname === 'image.tmdb.org') {
      return new Response('fixture', { headers: { 'content-type': overrides.imageType || 'image/jpeg' } });
    }
    assert.equal(url.hostname, '127.0.0.1');
    const data = {
      '/api/status': { catalog: overrides.catalog || 'live' },
      '/api/movies?q=Past+Lives': { items: [{ id: 666277 }] },
      '/api/movies?mode=trending': { items: [{ id: 123 }] },
      '/api/movies/666277': { id: 666277, cast: [{ name: 'Greta Lee' }], poster, backdrop: overrides.backdrop || backdrop },
      '/api/filmmakers/7467': { id: 7467, filmography: [{ id: 807 }] }
    }[url.pathname + url.search];
    assert.ok(data);
    return Response.json(data);
  };
}

test('live verification covers catalog endpoints and CDN images without forwarding credentials', async () => {
  const messages = [];
  await verifyLiveTmdb({ config, fetchImpl: fixtureFetch(), report: message => messages.push(message) });
  assert.match(messages.at(-1), /poster and backdrop passed/);
  assert.ok(messages.every(message => !message.includes(token)));
});

test('live verification distinguishes a missing credential, rejected authorization, and demo mode', async () => {
  await assert.rejects(verifyLiveTmdb({ config: { ...config, tmdbToken: '' }, fetchImpl: assert.fail, report: silent }), /TMDB_READ_ACCESS_TOKEN is empty/);
  await assert.rejects(verifyLiveTmdb({ config, fetchImpl: fixtureFetch({ authStatus: 401 }), report: silent }), /authorization check returned HTTP 401/);
  await assert.rejects(verifyLiveTmdb({ config, fetchImpl: fixtureFetch({ catalog: 'demo' }), report: silent }), /not in live mode/);
});

test('live verification fails for a wrong image host or a non-image response', async () => {
  await assert.rejects(verifyLiveTmdb({ config, fetchImpl: fixtureFetch({ backdrop: 'https://example.test/backdrop.jpg' }), report: silent }), /outside the TMDB image CDN/);
  await assert.rejects(verifyLiveTmdb({ config, fetchImpl: fixtureFetch({ imageType: 'text/html' }), report: silent }), /did not return an image/);
});

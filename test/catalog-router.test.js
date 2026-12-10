import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { createCatalogRouter } from '../src/catalog/router.js';

async function localCatalog(context, options) {
  const app = express();
  app.use('/api', createCatalogRouter(options));
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}/api`;
  return path => fetch(origin + path);
}

test('public indexes work without a token and network-dependent routes explain the missing configuration', async context => {
  const get = await localCatalog(context, { token: '', fetchImpl: () => assert.fail('unexpected network request') });
  for (const path of ['/genres', '/filmmakers', '/collections']) {
    const response = await get(path);
    assert.equal(response.status, 200);
    assert.ok((await response.json()).items.length > 0);
  }
  const movies = await get('/movies?mode=trending');
  assert.equal(movies.status, 503);
  assert.match((await movies.json()).error, /not configured/);
  assert.equal((await get('/movies?genre=1&genre=2')).status, 400);
  assert.equal((await get('/filmmakers/2x')).status, 400);
  assert.equal((await get('/collections/missing')).status, 404);
});

test('curated collection preserves editorial order when upstream omits an item', async context => {
  const get = await localCatalog(context, {
    token: 'fixture',
    imageResolver: path => path ?? null,
    fetchImpl: async url => {
      assert.match(url.pathname, /^\/3\/movie\/\d+$/);
      const id = Number(url.pathname.split('/').at(-1));
      if (id === 807) return new Response(null, { status: 404 });
      return Response.json({ id, title: `Fixture ${id}`, poster_path: '/images/programme/poster.jpg' });
    },
  });
  const response = await get('/collections/fractured-minds');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.deepEqual(data.movieIds, [77, 807, 11324, 44214]);
  assert.deepEqual(data.items.map(movie => movie.id), [77, 11324, 44214]);
  assert.equal(data.items.at(-1).poster, '/images/programme/poster.jpg');
});

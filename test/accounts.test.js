import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { connectCinemaDatabase } from '../src/accounts/database.js';
import { hashPassword, verifyPassword } from '../src/accounts/passwords.js';
import { accountRateLimit } from '../src/accounts/rate-limit.js';
import { createAccountsRouter } from '../src/accounts/router.js';

async function startAccounts({ context, ...options }) {
  const app = express();
  app.use('/api', createAccountsRouter(options));
  app.use((error, _request, response, _next) => {
    response.status(500).json({ error: error.message });
  });
  const server = app.listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port + '/api';
}

function browser(origin) {
  const cookies = new Map();
  let csrfToken;

  return async function call(path, { method = 'GET', body, skipCsrf = false, headers = {} } = {}) {
    const response = await fetch(origin + path, {
      method,
      headers: {
        Cookie: [...cookies.entries()].map(([name, value]) => name + '=' + value).join('; '),
        ...((!skipCsrf && csrfToken) ? { 'X-CSRF-Token': csrfToken } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const separator = pair.indexOf('=');
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    const json = response.status === 204 ? null : await response.json();
    if (json?.csrfToken) csrfToken = json.csrfToken;
    return { status: response.status, json, headers: response.headers };
  };
}

test('password hashes have individual salts and verify only the correct password', async () => {
  const password = 'a much better password';
  const first = await hashPassword(password);
  assert.notEqual(await hashPassword(password), first);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword('different password', first), false);
  assert.equal(await verifyPassword(password), false);
});

test('account rate limit expires its window', () => {
  let now = 1000;
  const limit = accountRateLimit({ max: 2, windowMs: 3000, clock: () => now });
  const request = { ip: '127.0.0.1' };
  const runs = [];
  const response = {
    set(name, value) { runs.push([name, value]); return this; },
    status(code) { runs.push(code); return this; },
    json() {}
  };
  const next = () => runs.push('pass');
  limit(request, response, next);
  limit(request, response, next);
  limit(request, response, next);
  now = 4000;
  limit(request, response, next);
  assert.deepEqual(runs, ['pass', 'pass', ['Retry-After', '3'], 429, 'pass']);
});

test('account API handles missing MongoDB configuration and secures cookies on HTTPS', async context => {
  const origin = await startAccounts({ context, secureCookies: true });
  const client = browser(origin);
  const state = await client('/auth/session');
  assert.equal(state.status, 200);
  assert.equal(state.json.user, null);
  assert.equal(state.json.accountsAvailable, false);
  assert.match(state.json.csrfToken, /^[\w-]{43}$/);
  assert.match(state.headers.get('cache-control'), /no-store/);
  const [csrf] = state.headers.getSetCookie();
  assert.match(csrf, /^__Host-cinema-csrf=/);
  assert.match(csrf, /; Path=\//);
  assert.match(csrf, /; HttpOnly/);
  assert.match(csrf, /; Secure/);
  assert.match(csrf, /; SameSite=Lax/i);
  assert.equal((await client('/me/cinema')).status, 503);
});

const testUri = process.env.CINEMA_TEST_MONGODB_URI;
test('registration, sessions and My Cinema work against local MongoDB', { skip: !testUri }, async context => {
  const dbName = 'cinema_lab_test_' + randomUUID().replaceAll('-', '');
  const connection = await connectCinemaDatabase(testUri, { dbName });
  context.after(async () => {
    try {
      assert.equal(connection.name, dbName, 'cleanup is restricted to this individual test database');
      await connection.dropDatabase();
    } finally {
      await connection.close();
    }
  });

  const origin = await startAccounts({ context, connection, publicOrigin: 'https://cinema.test' });
  const first = browser(origin);
  const second = browser(origin);
  const body = { name: 'Cinema Fan', email: 'First@example.test', password: 'some much better password' };
  const register = { method: 'POST', body };
  assert.equal((await first('/me/cinema')).status, 401);
  assert.equal((await first('/auth/register', register)).status, 403);
  await first('/auth/session');
  assert.equal((await first('/auth/register', { ...register, headers: { Origin: 'https://elsewhere.test' } })).status, 403);
  assert.equal((await first('/auth/register', { ...register, body: { ...body, password: 'short' } })).status, 400);

  const created = await first('/auth/register', register);
  assert.equal(created.status, 201, JSON.stringify(created.json));
  assert.deepEqual(Object.keys(created.json.user).sort(), ['email', 'id', 'name']);
  assert.equal(created.json.user.email, 'first@example.test');
  const originalCookie = created.headers.getSetCookie()
    .find(cookie => /^cinema-session=[\w-]{43};/.test(cookie)).split(';')[0];
  assert.deepEqual((await first('/auth/session')).json.user, created.json.user);
  assert.equal((await first('/auth/register', register)).status, 409);

  const movie = patch => first('/me/movies/123', { method: 'PATCH', body: patch });
  assert.equal((await movie({ rating: 11 })).status, 400);
  assert.equal((await first('/me/movies/123', { method: 'PATCH', body: { watchlist: true }, skipCsrf: true })).status, 403);

  const writes = await Promise.all([
    movie({ title: '$Literal Title', posterPath: '/film.jpg', watchlist: true, favourite: true }),
    movie({ watched: true, rating: 8, review: 'Loved the cinematography.' })
  ]);
  assert(writes.every(result => result.status === 200), JSON.stringify(writes.map(result => result.json)));
  const saved = await first('/me/cinema');
  assert.equal(saved.status, 200, JSON.stringify(saved.json));
  assert.equal(saved.json.entries.length, 1);
  assert.equal(saved.json.entries[0].title, '$Literal Title');
  assert.equal(saved.json.entries[0].review, 'Loved the cinematography.');
  assert.ok(saved.json.entries[0].watchedAt);
  assert.equal((await movie({ watched: true })).json.entry.watchedAt, saved.json.entries[0].watchedAt);
  assert.deepEqual(saved.json.stats, { watchlist: 1, favourites: 1, watched: 1, rated: 1, reviewed: 1, averageRating: 8 });

  const newList = await first('/me/lists', { method: 'POST', body: { name: 'Friday films' } });
  assert.equal(newList.status, 201);
  const listPath = '/me/lists/' + newList.json.list.id;
  const edited = await first(listPath, { method: 'PATCH', body: { name: 'Weekend films', movieIds: [123, 123] } });
  assert.deepEqual(edited.json.list.movieIds, [123]);

  await second('/auth/session');
  assert.equal((await second('/auth/register', { ...register, body: { ...body, email: 'Second@example.test' } })).status, 201);
  assert.deepEqual((await second('/me/cinema')).json.entries, []);
  assert.equal((await second(listPath, { method: 'PATCH', body: { name: 'Not mine' } })).status, 404);
  assert.equal((await second(listPath, { method: 'DELETE' })).status, 404);

  assert.equal((await first('/auth/logout', { method: 'POST' })).status, 200);
  assert.equal((await first('/me/cinema')).status, 401);
  assert.equal((await first('/me/cinema', { headers: { Cookie: originalCookie } })).status, 401);
  assert.equal((await first('/auth/login', { method: 'POST', body: { ...body, password: 'wrong' } })).status, 401);
  assert.equal((await first('/auth/login', { method: 'POST', body })).status, 200);

  const signedBackIn = await first('/me/cinema');
  assert.equal(signedBackIn.json.entries[0].rating, 8);
  assert.equal(signedBackIn.json.lists[0].name, 'Weekend films');
  assert.equal((await first(listPath, { method: 'DELETE' })).status, 204);
  const cleared = await movie({ watched: false, rating: null, review: '' });
  assert.equal(cleared.json.entry.watchedAt, null);
  assert.equal(cleared.json.entry.rating, null);
  assert.equal(cleared.json.entry.review, '');
});

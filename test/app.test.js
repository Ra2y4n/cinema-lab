import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

test('returns API health and a JSON response for unknown routes', async (context) => {
  const server = createApp().listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  const health = await fetch(`${origin}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });
  assert.equal(health.headers.has('x-powered-by'), false);

  const missing = await fetch(`${origin}/api/missing`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Not found' });
});

test('unconfigured services report unavailable while the approved homepage still loads', async (context) => {
  const server = createApp({ config: { tmdbToken: '' } }).listen(0, '127.0.0.1');
  context.after(() => server.close());
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  const result = await fetch(`${origin}/api/status`);
  assert.deepEqual(await result.json(), { catalog: 'unconfigured', accounts: false });
  const ready = await fetch(`${origin}/api/ready`);
  assert.equal(ready.status, 503);
  await ready.json();

  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /script-src 'self'/);
  assert.match(await home.text(), /<h1>The Art of Seeing<\/h1>/);
  const privateConfiguration = await fetch(`${origin}/.env`);
  assert.equal(privateConfiguration.status, 404);
  await privateConfiguration.json();
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readRuntimeConfig } from '../src/config.js';

test('local configuration defaults to loopback and no database or catalog', () => {
  const config = readRuntimeConfig({});
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.port, 3000);
  assert.equal(config.demoCatalog, false);
  assert.equal(config.mongoUri, '');
  assert.equal(config.proxyHops, 0);
});

test('production requires persistent storage and live catalog configuration', () => {
  const live = {
    NODE_ENV: 'production',
    MONGODB_URI: 'mongodb://database/cinema',
    TMDB_READ_ACCESS_TOKEN: 'server-side-only',
    PUBLIC_ORIGIN: 'https://cinema.example',
    TRUST_PROXY: '1'
  };
  assert.equal(readRuntimeConfig(live).proxyHops, 1);
  assert.throws(() => readRuntimeConfig({ ...live, MONGODB_URI: '' }), /Production requires/);
  assert.throws(() => readRuntimeConfig({ ...live, TMDB_READ_ACCESS_TOKEN: '' }), /Production requires/);
  assert.throws(() => readRuntimeConfig({ ...live, CINEMA_DEMO_CATALOG: '1' }), /Production requires/);
  assert.throws(() => readRuntimeConfig({ ...live, PUBLIC_ORIGIN: 'http://cinema.example' }), /must use HTTPS/);
});

test('Vercel uses its production domain and enables live discovery independently of accounts', () => {
  const env = {
    NODE_ENV: 'production',
    VERCEL: '1',
    VERCEL_PROJECT_PRODUCTION_URL: 'cinema-lab.example'
  };
  const config = readRuntimeConfig(env);
  assert.equal(config.demoCatalog, true);
  assert.equal(config.publicOrigin, 'https://cinema-lab.example');
  assert.equal(readRuntimeConfig({ ...env, TMDB_READ_ACCESS_TOKEN: 'fixture' }).demoCatalog, false);
  assert.equal(readRuntimeConfig({ ...env, MONGODB_URI: 'mongodb://database/cinema' }).demoCatalog, true);
});

test('Render uses its assigned HTTPS origin and respects an explicit custom domain', () => {
  const env = {
    NODE_ENV: 'production', RENDER: 'true', RENDER_EXTERNAL_URL: 'https://cinema-example.onrender.com',
    MONGODB_URI: 'mongodb://database/cinema', TMDB_READ_ACCESS_TOKEN: 'test-only'
  };
  assert.equal(readRuntimeConfig(env).publicOrigin, env.RENDER_EXTERNAL_URL);
  assert.equal(readRuntimeConfig({ ...env, PUBLIC_ORIGIN: 'https://cinema.example' }).publicOrigin, 'https://cinema.example');
  assert.throws(() => readRuntimeConfig({ ...env, RENDER_EXTERNAL_URL: 'http://cinema.example' }), /HTTPS/);
  assert.equal(readRuntimeConfig({ RENDER_EXTERNAL_URL: env.RENDER_EXTERNAL_URL }).publicOrigin, undefined);
});

test('invalid launch values fail before database or HTTP startup', () => {
  assert.throws(() => readRuntimeConfig({ PORT: '65536' }), /PORT/);
  assert.throws(() => readRuntimeConfig({ TRUST_PROXY: '-1' }), /TRUST_PROXY/);
  assert.throws(() => readRuntimeConfig({ MONGODB_URI: 'file:///tmp' }), /MONGODB_URI/);
  assert.throws(() => readRuntimeConfig({ PUBLIC_ORIGIN: 'https://cinema.example/path' }), /PUBLIC_ORIGIN/);
});

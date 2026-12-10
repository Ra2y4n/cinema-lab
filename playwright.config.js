import { randomUUID } from 'node:crypto';
import { defineConfig } from '@playwright/test';

const port = 43116;
const baseURL = `http://127.0.0.1:${port}`;
const channel = process.env.CINEMA_BROWSER_CHANNEL;
const databaseName = process.env.CINEMA_E2E_DB || `cinema_e2e_${randomUUID().replaceAll('-', '')}`;
if (!/^cinema_e2e_[a-f0-9]{32}$/.test(databaseName)) throw new Error('Invalid browser test database name');
process.env.CINEMA_E2E_DB = databaseName;
const source = process.env.CINEMA_TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
const [address, query] = source.split('?', 2);
const authority = address.match(/^mongodb(?:\+srv)?:\/\/[^/]+/)?.[0];
if (!authority) throw new Error('CINEMA_TEST_MONGODB_URI must start with mongodb:// or mongodb+srv://');
const mongoUri = `${authority}/${databaseName}${query ? '?' + query : ''}`;
process.env.CINEMA_E2E_MONGO_URI = mongoUri;

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  globalTeardown: './e2e/cleanup.js',
  use: { baseURL, channel, trace: 'retain-on-failure' },
  webServer: {
    command: 'node src/server.js',
    url: baseURL + '/api/ready',
    timeout: 25_000,
    env: {
      HOST: '127.0.0.1',
      PORT: String(port),
      NODE_ENV: 'test',
      MONGODB_URI: mongoUri,
      TMDB_READ_ACCESS_TOKEN: '',
      CINEMA_DEMO_CATALOG: '1',
      PUBLIC_ORIGIN: baseURL,
      TRUST_PROXY: '0'
    }
  }
});

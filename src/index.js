import express from 'express';
import { createApp } from './app.js';
import { connectCinemaDatabase } from './accounts/database.js';
import { readRuntimeConfig } from './config.js';

const server = express();
server.disable('x-powered-by');
const config = readRuntimeConfig();
const publicApp = createApp({ config });
let accountApp;
let retryAfter = 0;

// Only account and readiness requests need MongoDB. Browsing stays available
// while Atlas starts, and concurrent sign-ins share one connection attempt.
server.use(async (request, response) => {
  const needsDatabase = /^\/api\/(auth|me|status|ready)(\/|$)/i.test(request.path);
  if (!needsDatabase || !config.mongoUri || Date.now() < retryAfter) {
    return publicApp(request, response);
  }

  accountApp ??= connectCinemaDatabase(config.mongoUri)
    .then(connection => createApp({ config, connection }))
    .catch(() => {
      accountApp = undefined;
      retryAfter = Date.now() + 15_000;
      return publicApp;
    });
  const app = await accountApp;
  app(request, response);
});

export default server;

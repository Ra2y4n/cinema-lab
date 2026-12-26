import express from 'express';
import { createApp } from './app.js';
import { connectCinemaDatabase } from './accounts/database.js';
import { readRuntimeConfig } from './config.js';

const server = express();
server.disable('x-powered-by');
let application;

async function initialize() {
  const config = readRuntimeConfig();
  const connection = config.mongoUri ? await connectCinemaDatabase(config.mongoUri) : undefined;
  return createApp({ config, connection });
}

// Share the connection across requests on a warm Vercel instance.
server.use(async (request, response) => {
  application ??= initialize().catch(() => {
    application = undefined;
    throw new Error('Cinema Lab initialization failed');
  });
  let app;
  try {
    app = await application;
  } catch {
    response.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify({ error: 'Cinema Lab is temporarily unavailable.' }));
    return;
  }
  app(request, response);
});

export default server;

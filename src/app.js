import express from 'express';
import { fileURLToPath } from 'node:url';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.use(express.static(publicDirectory));

  app.use((_request, response) => {
    response.status(404).json({ error: 'Not found' });
  });

  return app;
}

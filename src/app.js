import express from 'express';
import { fileURLToPath } from 'node:url';
import { createAccountsRouter } from './accounts/router.js';
import { createCatalogRouter } from './catalog/router.js';
import { demoCatalogFetch, demoImageResolver } from './demo/catalog.js';
import { handleHttpError } from './http/errors.js';
import { securityHeaders } from './http/security.js';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));

export function createApp({ config = {}, connection, fetchImpl } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (config.proxyHops) app.set('trust proxy', config.proxyHops);
  app.use(securityHeaders(config.production));

  const catalog = config.demoCatalog ? 'demo' : config.tmdbToken ? 'live' : 'unconfigured';
  const databaseReady = () => connection?.readyState === 1;
  app.use('/api', (_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.get('/api/status', (_request, response) => {
    response.json({ catalog, accounts: databaseReady() });
  });

  app.get('/api/ready', (_request, response) => {
    const ready = catalog !== 'unconfigured' && databaseReady();
    response.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
  });

  app.use('/api', createCatalogRouter(config.demoCatalog ? {
    token: 'local-demo',
    fetchImpl: demoCatalogFetch,
    imageResolver: demoImageResolver,
  } : { token: config.tmdbToken, fetchImpl }));
  app.use('/api', createAccountsRouter({
    connection,
    secureCookies: config.production,
    publicOrigin: config.publicOrigin,
  }));

  app.use(express.static(publicDirectory, {
    setHeaders(response, path) {
      if (path.match(/\.(?:jpe?g|png|webp|svg)$/i)) response.set('Cache-Control', 'public, max-age=86400');
    }
  }));

  app.use((_request, response) => {
    response.status(404).json({ error: 'Not found' });
  });
  app.use(handleHttpError);

  return app;
}

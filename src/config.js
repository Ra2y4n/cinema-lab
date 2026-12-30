export function readRuntimeConfig(environment = process.env) {
  const host = environment.HOST?.trim() || '127.0.0.1';
  const port = Number(environment.PORT || 3000);
  const production = environment.NODE_ENV === 'production';
  const mongoUri = environment.MONGODB_URI?.trim() || '';
  const tmdbToken = environment.TMDB_READ_ACCESS_TOKEN?.trim() || '';
  const hostedPreview = environment.VERCEL === '1';
  const demoCatalog = environment.CINEMA_DEMO_CATALOG === '1' || (hostedPreview && !tmdbToken);
  const proxyHops = Number(environment.TRUST_PROXY || 0);
  const renderOrigin = environment.RENDER === 'true' ? environment.RENDER_EXTERNAL_URL?.trim() : undefined;
  const vercelOrigin = environment.VERCEL === '1' && environment.VERCEL_PROJECT_PRODUCTION_URL
    ? 'https://' + environment.VERCEL_PROJECT_PRODUCTION_URL
    : undefined;
  const publicOrigin = environment.PUBLIC_ORIGIN?.trim() || renderOrigin || vercelOrigin || undefined;

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  if (!Number.isInteger(proxyHops) || proxyHops < 0 || proxyHops > 5) {
    throw new Error('TRUST_PROXY must be a hop count from 0 to 5');
  }
  if (mongoUri && !/^mongodb(?:\+srv)?:\/\//.test(mongoUri)) {
    throw new Error('MONGODB_URI must use the mongodb or mongodb+srv scheme');
  }
  if (production && !hostedPreview && (demoCatalog || !mongoUri || !tmdbToken)) {
    throw new Error('Production requires MongoDB and a TMDB token. Demo mode is for development.');
  }
  if (publicOrigin) {
    const origin = URL.parse(publicOrigin);
    if (!origin || origin.origin !== publicOrigin || !['http:', 'https:'].includes(origin.protocol)) {
      throw new Error('PUBLIC_ORIGIN must be an HTTP origin without a path');
    }
    if (production && origin.protocol !== 'https:') {
      throw new Error('Production PUBLIC_ORIGIN must use HTTPS');
    }
  }

  return { host, port, production, proxyHops, mongoUri, tmdbToken, demoCatalog, publicOrigin };
}

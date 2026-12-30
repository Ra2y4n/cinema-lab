import { Router, json } from 'express';
import { createLibraryRouter } from './library.js';
import { getAccountModels } from './models.js';
import { hashPassword, verifyPassword } from './passwords.js';
import { accountRateLimit } from './rate-limit.js';
import { createSessionService } from './sessions.js';
import { credentials, InputError } from './validation.js';

function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

export function createAccountsRouter({ connection, secureCookies, publicOrigin } = {}) {
  const router = Router();
  const models = connection ? getAccountModels(connection) : {};
  const { User, Session } = models;
  const session = createSessionService(Session, { secureCookies, publicOrigin });

  router.use(['/auth', '/me'], json({ limit: '16kb' }), async (request, response, next) => {
    response.set('Cache-Control', 'no-store');
    request.cinemaSession = await session.read(request);
    next();
  });

  function requireDatabase(_request, response, next) {
    if (!connection || connection.readyState !== 1) {
      return response.status(503).json({ error: 'My Cinema is unavailable until the database is connected.' });
    }
    next();
  }

  function requireCsrf(request, response, next) {
    if (!session.validCsrf(request, request.cinemaSession)) {
      return response.status(403).json({ error: 'Request verification failed. Refresh the page and try again.' });
    }
    next();
  }

  function requireSignIn(request, response, next) {
    if (!request.cinemaSession) return response.status(401).json({ error: 'Sign in to access My Cinema.' });
    next();
  }

  const throttle = accountRateLimit();

  router.get('/auth/session', async (request, response) => {
    const active = request.cinemaSession;
    const user = active && await User.findById(active.owner).lean();
    if (user) return response.json({ user: publicUser(user), csrfToken: active.csrfToken });

    if (active) {
      await session.revoke(request, response);
      return response.json({ user: null, csrfToken: session.renewAnonymousToken(response) });
    }
    response.json({
      user: null,
      accountsAvailable: connection?.readyState === 1,
      csrfToken: session.anonymousToken(request, response)
    });
  });

  router.post('/auth/register', requireDatabase, requireCsrf, throttle, async (request, response) => {
    const { email, password, name } = credentials(request.body, true);
    const passwordHash = await hashPassword(password);
    let user;
    try {
      user = await User.create({ email, name, passwordHash });
    } catch (error) {
      if (error.code !== 11000) throw error;
      return response.status(409).json({ error: 'An account already exists for that email.' });
    }
    const csrfToken = await session.issue(request, response, user._id);
    response.status(201).json({ user: publicUser(user), csrfToken });
  });

  router.post('/auth/login', requireDatabase, requireCsrf, throttle, async (request, response) => {
    const { email, password } = credentials(request.body, false);
    const user = await User.findOne({ email }).select('+passwordHash').lean();
    if (!await verifyPassword(password, user?.passwordHash)) {
      return response.status(401).json({ error: 'Email or password is incorrect.' });
    }
    const csrfToken = await session.issue(request, response, user._id);
    response.json({ user: publicUser(user), csrfToken });
  });

  router.post('/auth/logout', requireDatabase, requireCsrf, async (request, response) => {
    await session.revoke(request, response);
    response.json({ user: null, csrfToken: session.renewAnonymousToken(response) });
  });

  router.use('/me', requireDatabase, requireSignIn, (request, response, next) => {
    if (request.method === 'GET' || request.method === 'HEAD') return next();
    requireCsrf(request, response, next);
  }, createLibraryRouter(models));

  router.use((error, _request, response, next) => {
    if (error instanceof InputError) return response.status(400).json({ error: error.message });
    if (error.type === 'entity.parse.failed') return response.status(400).json({ error: 'Invalid JSON body.' });
    if (error.type === 'entity.too.large') return response.status(413).json({ error: 'Request body is too large.' });
    next(error);
  });

  return router;
}

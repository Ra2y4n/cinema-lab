import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const lifetimeMs = 14 * 24 * 60 * 60 * 1000;
const tokenPattern = /^[\w-]{43}$/;

function token() {
  return randomBytes(32).toString('base64url');
}

function fingerprint(value) {
  return createHash('sha256').update(value).digest('hex');
}

function readCookie(request, name) {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const cookie = part.trim();
    if (!cookie.startsWith(name + '=')) continue;
    const value = cookie.slice(name.length + 1);
    if (tokenPattern.test(value)) return value;
  }
  return null;
}

export function createSessionService(Session, { secureCookies = false, publicOrigin } = {}) {
  const prefix = secureCookies ? '__Host-' : '';
  const authCookie = prefix + 'cinema-session';
  const csrfCookie = prefix + 'cinema-csrf';
  const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' };

  function anonymousToken(request, response) {
    const current = readCookie(request, csrfCookie);
    if (current) return current;
    return renewAnonymousToken(response);
  }

  function renewAnonymousToken(response) {
    const next = token();
    response.cookie(csrfCookie, next, { ...cookieOptions, maxAge: lifetimeMs });
    return next;
  }

  async function read(request) {
    const credential = readCookie(request, authCookie);
    if (!Session || !credential) return null;
    return Session.findOne({
      tokenHash: fingerprint(credential),
      expiresAt: { $gt: new Date() }
    }).lean();
  }

  async function revoke(request, response) {
    const credential = readCookie(request, authCookie);
    if (Session && credential) await Session.deleteOne({ tokenHash: fingerprint(credential) });
    response.clearCookie(authCookie, cookieOptions);
  }

  async function issue(request, response, owner) {
    await revoke(request, response);
    const credential = token();
    const csrfToken = token();
    await Session.create({
      owner,
      tokenHash: fingerprint(credential),
      csrfToken,
      expiresAt: new Date(Date.now() + lifetimeMs)
    });
    response.clearCookie(csrfCookie, cookieOptions);
    response.cookie(authCookie, credential, { ...cookieOptions, maxAge: lifetimeMs });
    return csrfToken;
  }

  function validCsrf(request, session) {
    if (request.get('Sec-Fetch-Site') === 'cross-site') return false;
    const origin = request.get('Origin');
    if (publicOrigin && origin && origin !== publicOrigin) return false;
    const expected = session?.csrfToken ?? readCookie(request, csrfCookie);
    const supplied = request.get('X-CSRF-Token');
    return Boolean(expected && supplied && tokenPattern.test(supplied) &&
      timingSafeEqual(Buffer.from(expected), Buffer.from(supplied)));
  }

  return { anonymousToken, renewAnonymousToken, read, revoke, issue, validCsrf };
}

const policy = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'frame-src https://www.youtube-nocookie.com',
  "img-src 'self' https://image.tmdb.org data:",
  "object-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'"
].join('; ');

export function securityHeaders(production) {
  return (request, response, next) => {
    response.set({
      'Content-Security-Policy': policy,
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    });
    if (production && request.secure) {
      response.set('Strict-Transport-Security', 'max-age=31536000');
    }
    next();
  };
}

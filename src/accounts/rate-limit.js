export function accountRateLimit({ max = 25, windowMs = 15 * 60 * 1000, clock = Date.now } = {}) {
  const counters = new Map();
  let nextCleanup = 0;

  return (request, response, next) => {
    const now = clock();
    if (now >= nextCleanup) {
      for (const [ip, entry] of counters) {
        if (now >= entry.reset) counters.delete(ip);
      }
      nextCleanup = now + windowMs;
    }

    const ip = request.ip;
    let entry = counters.get(ip);
    if (!entry && counters.size >= 10_000) {
      return response.set('Retry-After', String(Math.ceil(windowMs / 1000)))
        .status(429).json({ error: 'Too many account requests. Try again later.' });
    }

    if (!entry || now >= entry.reset) {
      entry = { count: 0, reset: now + windowMs };
      counters.set(ip, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      return response.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
        .status(429).json({ error: 'Too many account requests. Try again later.' });
    }
    next();
  };
}

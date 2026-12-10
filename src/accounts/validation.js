export class InputError extends Error {}

export function requireObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new InputError('Send a JSON object.');
  }
}

export function nonEmptyString(value, label, max) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > max) {
    throw new InputError(label + ' must contain between 1 and ' + max + ' characters.');
  }
  return value.trim();
}

export function credentials(body, registering) {
  requireObject(body);
  const email = nonEmptyString(body.email, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new InputError('Enter a valid email address.');
  }

  const { password } = body;
  if (typeof password !== 'string' || Buffer.byteLength(password) > 256 ||
      (registering ? password.length < 12 : password.length === 0)) {
    throw new InputError(registering
      ? 'Use a password of at least 12 characters and at most 256 UTF-8 bytes.'
      : 'Enter a valid password.');
  }

  return {
    email,
    password,
    name: registering ? nonEmptyString(body.name, 'Name', 80) : undefined
  };
}

export function movieId(value) {
  if ((typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) ||
      !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
    throw new InputError('Enter a valid movie ID.');
  }
  return Number(value);
}

export function moviePatch(body) {
  requireObject(body);
  const patch = {};
  for (const key of ['watchlist', 'favourite', 'watched']) {
    if (!Object.hasOwn(body, key)) continue;
    if (typeof body[key] !== 'boolean') throw new InputError(key + ' must be true or false.');
    patch[key] = body[key];
  }

  if (Object.hasOwn(body, 'title')) patch.title = nonEmptyString(body.title, 'Title', 300);
  if (Object.hasOwn(body, 'posterPath')) {
    if (body.posterPath !== null &&
        (typeof body.posterPath !== 'string' || !/^\/[\w.-]{1,150}\.(jpg|jpeg|png|webp)$/i.test(body.posterPath))) {
      throw new InputError('Enter a valid poster path.');
    }
    patch.posterPath = body.posterPath;
  }

  if (Object.hasOwn(body, 'rating')) {
    if (body.rating !== null && (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 10)) {
      throw new InputError('Rating must be a whole number from 1 to 10 or null.');
    }
    patch.rating = body.rating;
  }

  if (Object.hasOwn(body, 'review')) {
    if (typeof body.review !== 'string' || body.review.trim().length > 2000) {
      throw new InputError('Review must contain at most 2,000 characters.');
    }
    patch.review = body.review.trim();
  }

  if (!Object.keys(patch).length) throw new InputError('Supply at least one movie field.');
  return patch;
}

export function listPatch(body, creating) {
  requireObject(body);
  const patch = {};
  if (creating || Object.hasOwn(body, 'name')) patch.name = nonEmptyString(body.name, 'List name', 80);
  if (Object.hasOwn(body, 'movieIds')) {
    if (!Array.isArray(body.movieIds) || body.movieIds.length > 250) {
      throw new InputError('A list can contain up to 250 movie IDs.');
    }
    patch.movieIds = [...new Set(body.movieIds.map(movieId))];
  }
  if (!Object.keys(patch).length) throw new InputError('Supply a name or movie IDs.');
  return patch;
}

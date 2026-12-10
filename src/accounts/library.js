import { Router } from 'express';
import { InputError, listPatch, movieId, moviePatch } from './validation.js';

const entryFields = [
  'movieId', 'title', 'posterPath', 'watchlist', 'favourite', 'watched',
  'watchedAt', 'rating', 'review', 'updatedAt'
];

function publicEntry(entry) {
  return Object.fromEntries(entryFields.map(field => [field, entry[field]]));
}

function publicList(list) {
  return { id: String(list._id), name: list.name, movieIds: list.movieIds };
}

function statistics(entries) {
  const counts = { watchlist: 0, favourites: 0, watched: 0, rated: 0, reviewed: 0, averageRating: null };
  let ratingTotal = 0;
  for (const entry of entries) {
    if (entry.watchlist) counts.watchlist += 1;
    if (entry.favourite) counts.favourites += 1;
    if (entry.watched) counts.watched += 1;
    if (entry.review) counts.reviewed += 1;
    if (typeof entry.rating === 'number') {
      counts.rated += 1;
      ratingTotal += entry.rating;
    }
  }
  if (counts.rated) counts.averageRating = Math.round(ratingTotal * 10 / counts.rated) / 10;
  return counts;
}

function listId(value) {
  if (!/^[0-9a-f]{24}$/i.test(value)) throw new InputError('Enter a valid list ID.');
  return value;
}

const activityDefaults = {
  posterPath: null,
  watchlist: false,
  favourite: false,
  watched: false,
  rating: null,
  review: ''
};

async function writeActivity(Activity, owner, id, patch) {
  const now = new Date();
  const defaults = { ...activityDefaults, title: 'Movie #' + id };
  const setters = Object.fromEntries(Object.entries(defaults).map(([key, value]) =>
    [key, { $ifNull: ['$' + key, { $literal: value }] }]
  ));
  for (const [key, value] of Object.entries(patch)) setters[key] = { $literal: value };
  setters.createdAt = { $ifNull: ['$createdAt', now] };
  setters.updatedAt = now;

  if (patch.watched === true) {
    setters.watchedAt = { $ifNull: ['$watchedAt', now] };
  } else if (patch.watched === false) {
    setters.watchedAt = null;
  } else {
    setters.watchedAt = { $ifNull: ['$watchedAt', null] };
  }

  const filter = { owner, movieId: id };
  const update = [{ $set: setters }];
  const options = { returnDocument: 'after', timestamps: false, updatePipeline: true };

  try {
    return await Activity.findOneAndUpdate(filter, update, { ...options, upsert: true }).lean();
  } catch (error) {
    // Two first writes can race on the unique owner/movie index. Apply the losing patch to the inserted row.
    if (error.code !== 11000) throw error;
    return Activity.findOneAndUpdate(filter, update, options).lean();
  }
}

export function createLibraryRouter({ Activity, FilmList } = {}) {
  const router = Router();

  router.get('/cinema', async (request, response) => {
    const owner = request.cinemaSession.owner;
    const [entries, lists] = await Promise.all([
      Activity.find({ owner }).sort({ updatedAt: -1, movieId: 1 }).lean(),
      FilmList.find({ owner }).sort({ createdAt: 1, _id: 1 }).lean()
    ]);
    response.json({ entries: entries.map(publicEntry), lists: lists.map(publicList), stats: statistics(entries) });
  });

  router.patch('/movies/:id', async (request, response) => {
    const id = movieId(request.params.id);
    const entry = await writeActivity(Activity, request.cinemaSession.owner, id, moviePatch(request.body));
    response.json({ entry: publicEntry(entry) });
  });

  router.post('/lists', async (request, response) => {
    const list = await FilmList.create({ ...listPatch(request.body, true), owner: request.cinemaSession.owner });
    response.status(201).json({ list: publicList(list) });
  });

  router.patch('/lists/:id', async (request, response) => {
    const id = listId(request.params.id);
    const list = await FilmList.findOneAndUpdate(
      { owner: request.cinemaSession.owner, _id: id },
      { $set: listPatch(request.body, false) },
      { returnDocument: 'after', runValidators: true }
    ).lean();
    if (!list) return response.status(404).json({ error: 'List not found.' });
    response.json({ list: publicList(list) });
  });

  router.delete('/lists/:id', async (request, response) => {
    const id = listId(request.params.id);
    const result = await FilmList.deleteOne({ owner: request.cinemaSession.owner, _id: id });
    if (!result.deletedCount) return response.status(404).json({ error: 'List not found.' });
    response.status(204).end();
  });

  return router;
}

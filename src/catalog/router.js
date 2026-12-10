import { Router } from 'express';
import { CatalogError, createTmdbClient } from './client.js';
import { assertMovie, getFilmmakerDetails, getMovieDetails, validateCatalogId } from './details.js';
import { collections, filmmakers, genres } from './editorial.js';
import { browseMovies, imageUrl, movieSummary, parseMovieQuery } from './movies.js';

export function createCatalogRouter({ imageResolver = imageUrl, ...clientOptions } = {}) {
  const router = Router();
  const get = createTmdbClient(clientOptions);

  router.get('/genres', (_request, response) => response.json({ items: genres }));
  router.get('/movies', async (request, response) => {
    const query = parseMovieQuery(request.query);
    response.json(await browseMovies(get, query, imageResolver));
  });
  router.get('/movies/:id', async (request, response) => {
    response.json(await getMovieDetails(get, validateCatalogId(request.params.id), imageResolver));
  });
  router.get('/filmmakers', (_request, response) => response.json({ items: filmmakers }));
  router.get('/filmmakers/:id', async (request, response) => {
    response.json(await getFilmmakerDetails(get, validateCatalogId(request.params.id), imageResolver));
  });
  router.get('/collections', (_request, response) => response.json({ items: collections }));
  router.get('/collections/:slug', async (request, response) => {
    const collection = collections.find(entry => entry.slug === request.params.slug);
    if (!collection) throw new CatalogError(404, 'Collection not found.');
    const movies = await Promise.all(collection.movieIds.map(async id => {
      try {
        const movie = await get(`/movie/${id}`);
        assertMovie(movie, id);
        return movieSummary(movie, imageResolver);
      } catch (error) {
        if (error instanceof CatalogError && error.status === 404) return null;
        throw error;
      }
    }));
    response.json({ ...collection, items: movies.filter(Boolean) });
  });

  router.use((error, _request, response, next) => {
    if (error instanceof CatalogError) {
      response.status(error.status).json({ error: error.message });
    } else {
      next(error);
    }
  });
  return router;
}

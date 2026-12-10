# API

All application routes are served from the same origin. Errors use the JSON shape `{ "error": "message" }`.

## Catalog

| Route | Purpose |
| --- | --- |
| `GET /api/movies` | Search and discover movies with `q`, `genre`, `year`, `language`, `rating`, `sort`, `mode`, and `page` |
| `GET /api/movies/:id` | Film metadata, trailers, cast, crew and recommendations |
| `GET /api/genres` | Genre IDs and display names |
| `GET /api/filmmakers` | Featured filmmakers |
| `GET /api/filmmakers/:id` | Biography, filmography, highlights and related filmmakers |
| `GET /api/collections` | Editorial collection index |
| `GET /api/collections/:slug` | Single editorial collection with film summaries |

Movie results return `items`, `page`, `totalPages`, and `totalResults`. Use `sort=popular|rating|newest|oldest` and `mode=discover|trending|upcoming|popular|top-rated`. TMDB's text search and trending endpoints support fewer filters than Discover. When extra filters or sorting are used there, Cinema Lab processes up to ten upstream pages and reports `windowLimited` if more upstream pages exist. Collection details can omit entries that are no longer returned by TMDB.

## Accounts and My Cinema

Fetch `GET /api/auth/session` for `user` and `csrfToken`. Send `X-CSRF-Token` with state-changing requests and use the refreshed token after registration, sign-in or sign-out. Authentication is carried in an HTTP-only session cookie.

| Route | Request body or result |
| --- | --- |
| `POST /api/auth/register` | `name`, `email`, `password` |
| `POST /api/auth/login` | `email`, `password` |
| `POST /api/auth/logout` | Ends the current session |
| `GET /api/me/cinema` | Personal entries, lists and aggregate viewing statistics |
| `PATCH /api/me/movies/:id` | Update film `title`, `posterPath`, `watchlist`, `favourite`, `watched`, `rating` or `review` |
| `POST /api/me/lists` | Create a list with `name` |
| `PATCH /api/me/lists/:id` | Update `name` or `movieIds` |
| `DELETE /api/me/lists/:id` | Delete a personal list |

Film activity is unique per user and TMDB movie ID. Watching a film records a date. Set a rating of 1–10 or `null` to clear it, and an empty review to remove review text. All personal data queries are scoped to the current account.

## Service status

- `GET /api/health` confirms the HTTP service is running.
- `GET /api/ready` returns 503 until database and catalog configuration are ready.
- `GET /api/status` reports catalog mode and whether account storage is available.

# Project plan

## Minimum viable product

Visitors can discover cinema through the homepage, search and filter movies, explore film and filmmaker pages, and browse curated collections. Signed-in users can track films, rate and review them, keep custom lists, and view their history and basic viewing statistics.

| Route | Scope |
| --- | --- |
| `/` | Featured film, trending and acclaimed titles, curated collections, filmmakers and editorial sections |
| `/discover/` | Search, genre, year, language and rating filters, sorting, trending and upcoming films |
| `/movies/?id=…` | Film metadata, cast and crew, director, trailer, related films and personal actions |
| `/filmmakers/?id=…` | Biography, directing credits, selected highlights and related filmmakers |
| `/collections/` and `/collections/?collection=…` | Editorial index and individual collections |
| `/my-cinema/` | Profile, watchlist, favourites, watched films, ratings, reviews, lists, history and statistics |

The routes are provisional. Dedicated diary, social sharing, trivia, personalized recommendations and theme customization follow the core release.

## Technical architecture

- Serve HTML, CSS and vanilla JavaScript from the same Express origin as the REST API. Introduce shared UI modules after design approval.
- Route catalog requests through an Express service that validates options, adds the server-side TMDB credential, normalizes results, and handles failures. Use separate search and discover modes to reflect upstream filtering capabilities.
- Keep editorial collection definitions under version control with TMDB identifiers. Review TMDB attribution and image usage requirements before releasing the integration.
- Store users, film activity and personal lists in MongoDB through Mongoose. Enforce a unique user-and-movie index for activity, and scope each private query to the authenticated user.
- Use password hashing and server-side sessions with secure cookie settings, expiration, rate limits and CSRF protection for state changes. Calculate statistics from stored activity.
- Keep application creation separate from the process entry point so tests can start an isolated HTTP server. Use Node's test runner and deterministic fixtures for external API and persistence behavior.

## Phase gates

1. Initialize and verify the local project, repository and starter API.
2. Compare design concepts using the owner's references. Ask for approval before finalizing the homepage or visual identity.
3. Implement the approved responsive interface and shared components.
4. Integrate movie discovery through TMDB.
5. Add movie and filmmaker pages and curated collections.
6. Build My Cinema.
7. Integrate authentication and persistent data with My Cinema.
8. Test workflows, responsive layouts, accessibility, performance and security.
9. Prepare deployment and release. Deploy only after owner approval.

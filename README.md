# Cinema Lab

[Open Cinema Lab on Vercel](https://cinema-lab-eight.vercel.app/)

Cinema Lab is a film discovery and personal cinema platform with a poster programme on the homepage and an editorial focus on international, Indian and independent film.

## Run locally

Use Node.js 24 or later, npm, and a running MongoDB instance. Run these commands from the repository root on Windows PowerShell.

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Open <http://127.0.0.1:3000/>. Change `PORT` in `.env` if you need a different port.

For live discovery, add the **API Read Access Token** from your TMDB account to `TMDB_READ_ACCESS_TOKEN`. Express sends it to TMDB from the server. Keep `.env` outside version control. [TMDB authentication guide](https://developer.themoviedb.org/docs/authentication-application)

For a local preview without a token, set `CINEMA_DEMO_CATALOG=1` and use a separate database such as `mongodb://127.0.0.1:27017/cinema_lab_demo`. The sample catalog is small and includes a fictional upcoming title. Using a separate database keeps saved sample films out of your live library.

## Use the application

| Page | Features |
| --- | --- |
| Home | Cinema Lab's approved poster programme and site navigation |
| Discover | Title search, genre, year, language and rating filters, sorting, pagination, trending, upcoming and popular films |
| Movie details | Synopsis, metadata, cast, crew, filmmakers, on-demand trailers and related films |
| Filmmakers | Featured filmmakers, biographies, notable films and filmographies |
| Collections | Editorial selections for Indian cinema, world cinema, psychological thrillers and after-dark films |
| My Cinema | Registration, sign-in, watchlist, favourites, watched history, ratings, reviews, custom lists and viewing statistics |

## Verify

```powershell
npm test
$env:CINEMA_TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017'
npm test
$env:CINEMA_BROWSER_CHANNEL = 'msedge'
npm run test:e2e
```

The first run uses deterministic HTTP fixtures. The second also exercises a real MongoDB server. The browser suite uses the fixture catalog and a separate, randomly named MongoDB database. If Edge is unavailable, install Chromium with `npx playwright install chromium` and leave `CINEMA_BROWSER_CHANNEL` unset.

Run `npm run verify:tmdb -- --auth-only` to verify the saved TMDB credential before switching modes. After setting `CINEMA_DEMO_CATALOG=0` and restarting the local server, run `npm run verify:tmdb` to check live search, trending results, details, cast, filmography, and the poster and backdrop responses. The command keeps the token out of its output. To return to the sample catalog, set `CINEMA_DEMO_CATALOG=1` and restart with the demo database.

## Project documentation

For a public launch, the repository includes a single-service Render Free Blueprint and instructions for connecting MongoDB Atlas Free. The setup guide covers secret entry, verifying the assigned HTTPS URL, and publishing it on GitHub. [Render and Atlas setup](DEPLOYMENT.md#render-and-mongodb-atlas)

- [Production setup and deployment verification](DEPLOYMENT.md)
- [API and data behavior](API.md)
- [Project plan](PROJECT_PLAN.md)
- [Commit roadmap](COMMIT_ROADMAP.md)
- [Development log](DEVELOPMENT_LOG.md)
- [Changelog](CHANGELOG.md)
- [Credits page source](public/about/index.html)

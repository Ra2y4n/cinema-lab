# Cinema Lab

*Cinema beyond the screen.* (Provisional tagline.)

Cinema Lab is a movie discovery and personal cinema platform with an editorial focus on international, Indian and independent film.

## Local development

Use Node.js 24 or later and npm. Run these commands from the repository root.

```powershell
npm install
npm test
npm run dev
```

The Phase 1 API health check is at <http://127.0.0.1:3000/api/health>. It reports API process health. If port 3000 is occupied or unavailable, set PORT=43113 in .env and use http://127.0.0.1:43113/api/health. Open http://127.0.0.1:3000/ for the homepage layout. If you choose another port, use that port for both URLs. Copy `.env.example` to `.env` if you need to override the local server settings. MongoDB and TMDB credentials become relevant once their integrations are implemented.

- [Project plan](PROJECT_PLAN.md)
- [Commit roadmap](COMMIT_ROADMAP.md)
- [Development log](DEVELOPMENT_LOG.md)
- [Changelog](CHANGELOG.md)

# Deployment

Cinema Lab serves its frontend and API from the same origin. The public site is [deployed on Vercel](https://cinema-lab-ra2y4n-roan.vercel.app/).

## Vercel

1. Import `Ra2y4n/cinema-lab` on the Hobby plan, using the repository root and the `main` branch. Keep the default build commands. The repository's `vercel.json` publishes `public/` and routes API requests to `api/cinema.js`.
2. For accounts and persistent libraries, connect a dedicated MongoDB database to the Production environment as `MONGODB_URI`. The Atlas integration can supply this variable directly. Use a separate database for previews and tests.
3. For live film discovery, set `TMDB_READ_ACCESS_TOKEN` as a Production secret. Without a token the site labels the bundled sample catalogue. Leave `CINEMA_DEMO_CATALOG` unset to select live mode when a token is available.
4. Redeploy after changing environment variables. The server uses Vercel's production domain for origin checks. If you switch to a custom domain, set `PUBLIC_ORIGIN` to its HTTPS origin without a trailing slash.
5. Check `/api/status` for the catalog mode and account availability. Verify a real search and sign-in separately. The [deployment checks](#verify-the-deployment) cover a fully connected release.

## Render and MongoDB Atlas

1. Sign in to Atlas and select or create a Cinema Lab project. Choose a **Free (M0)** cluster in a region near your Render service and skip sample data. Create a database user with `readWrite` scoped to `cinema_lab`. Under **Connect → Drivers**, copy the SRV connection string, specify `/cinema_lab` before its query string and percent-encode any reserved characters in the database password. [Atlas Free setup](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/)
2. Sign in to Render and connect the **Ra2y4n/cinema-lab** GitHub repository. Select **New → Blueprint**, branch **main**, and review the single **Free** web service in `render.yaml`. Enter the Atlas connection string as `MONGODB_URI` and the TMDB API Read Access Token as `TMDB_READ_ACCESS_TOKEN` in Render's secret prompts. Keep credentials in the dashboard. [Render Blueprint reference](https://render.com/docs/blueprint-spec)
3. Applying the Blueprint starts the first deployment. Apply it only after the owner approves. From the service's **Connect → Outbound** tab, copy every listed CIDR to the Atlas project's IP access list. If the initial process failed before those entries took effect, trigger a manual deployment of the same commit. [Render outbound addresses](https://render.com/docs/outbound-ip-addresses)
4. Render supplies the port and public HTTPS URL. Cinema Lab uses that URL for account request origin checks. Set `PUBLIC_ORIGIN` explicitly if switching to a custom domain. The Blueprint disables automatic code deployments and runs the live catalog. Configure trusted proxy hops for per-client login throttling only after confirming the ingress path described below. [Render runtime variables](https://render.com/docs/environment-variables)
5. Open the assigned URL and run the deployment checks below. Confirm `/api/status` reports `catalog: live` and `accounts: true`. After the public checks pass, place the verified URL in the README and set the GitHub repository **About → Website** field to the same URL.

Render Free sleeps after 15 minutes of inactivity and can take about a minute to wake. Atlas stores account data across service restarts. This configuration suits a low-traffic public preview. [Render Free limits](https://render.com/docs/free)

## Set up production

1. Provision MongoDB with authentication, restricted network access and backups. Use a dedicated application database and a database user with permissions to read, write and create the required indexes.
2. Store environment values in the host's secret manager or service configuration. Set `NODE_ENV=production`, `HOST=0.0.0.0`, `MONGODB_URI`, and `TMDB_READ_ACCESS_TOKEN`. Set `PUBLIC_ORIGIN` to the exact public HTTPS origin, with no trailing slash.
3. Set `TRUST_PROXY` only if all traffic follows a known number of trusted proxy hops. Block direct public access to the Node process when relying on a proxy. Terminate TLS at the host or proxy. Serve the application and its API on the same HTTPS origin.
4. Start with `npm ci --omit=dev` and `npm start`, or build and run the container below. Production rejects sample catalog mode and fails startup when MongoDB is unreachable.
5. Route health checks to `GET /api/ready`. `GET /api/health` only confirms that the Node.js process is responding. Readiness checks MongoDB connectivity and the presence of catalog configuration. Run a catalog request separately to verify TMDB accepts the credential.

```powershell
docker build -t cinema-lab .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env.production cinema-lab
```

Keep that env file out of version control. For local container verification, MongoDB on the host is reached through `host.docker.internal` on Docker Desktop. In production use an address reachable from the application service. Secure cookies require HTTPS for production sign-in.

## Verify the deployment

- Confirm the approved homepage and all four main navigation destinations load on desktop and mobile.
- Confirm `/api/ready` returns HTTP 200. Search for a title through Discover and open film and filmmaker details to verify live upstream responses.
- Register a test account over HTTPS. Save a rating and review, sign out, sign in again, and confirm the data persisted.
- Confirm a second account cannot read the first account's saved data. Remove test accounts through your controlled database administration process.
- Review the artwork and attribution on the public site. The app includes the required TMDB notice and logo on its credits page. [TMDB attribution requirements](https://developer.themoviedb.org/docs/faq)

## Operate the service

Use separate databases for demo, tests, and production. The process handles shutdown signals and allows in-flight requests to finish before disconnecting from MongoDB. Pin a known Git commit for each release. On an application rollback, restart the previously verified commit and preserve the database.

The login throttle and catalog cache run per instance. For multiple replicas, enforce a shared authentication rate limit at the proxy or service perimeter.

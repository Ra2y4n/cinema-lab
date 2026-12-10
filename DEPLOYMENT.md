# Deployment

Cinema Lab runs as one Node.js service with a separate MongoDB database. The application serves its own frontend and API from the same origin.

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

# Production deployment

The recommended initial deployment is Vercel for Next.js, Neon for PostgreSQL and Vercel Blob for persistent media. The Docker image is also available for self-hosting. Hosting costs, credentials and domain configuration require owner approval before provisioning.

## Hosted deployment

1. Review the [release runbook](docs/release-runbook.md) and verify the exact commit in GitHub Actions.
2. Create separate preview and production databases and media stores. Check [Vercel plan eligibility](https://vercel.com/docs/plans), [terms](https://vercel.com/legal/terms) and [Neon pricing](https://neon.com/pricing) before choosing a plan.
3. Import the Git repository into Vercel. Use the Next.js preset and `npm run build`. Set Node.js 24.
4. Configure DATABASE_URL, AUTH_SECRET, SITE_URL and the public [Blob store](https://vercel.com/docs/vercel-blob) connection in each environment. Set DIRECT_DATABASE_URL when migrations need a direct connection. Use the hosting secret store for credentials.
5. Apply committed migrations in a controlled release job with `npm run db:deploy`. Review migration compatibility before changing production traffic.
6. Provision the owner account securely with `npm run admin:create` against the intended database. Publish verified content in the admin workspace.
7. Verify login, uploads, contact submissions, canonical URLs and /api/health. Configure DNS, external uptime monitoring and usage alerts.

GitHub Actions verifies pushes and pull requests. The connected Vercel Git integration can deploy changes to the production branch. Apply and verify schema migrations before pushing changes that require them.

## Self-hosting

Build the runner image with `docker build --target runner -t peter-port:release .`. The migration target retains the Prisma CLI and schema for a separate release job. Set DATABASE_URL and, when needed, DIRECT_DATABASE_URL on that job.

Run the application with DATABASE_URL, a unique AUTH_SECRET, SITE_URL set to its HTTPS origin, and AUTH_TRUST_HOST=true behind a trusted reverse proxy. Set MEDIA_STORAGE=local and mount persistent storage at /app/.local-media, writable by UID 1000. Alternatively configure a public Blob store. Terminate TLS at the proxy and restrict direct access to the app.

See [local containers and recovery](docs/release-runbook.md) for Compose, backups and restoration. The included Compose stack is intended for local use.

## Monitoring

Configure an external uptime monitor for /api/health. Review /admin/monitoring and structured application logs for errors and API response times. Retain a verified backup and the previous application release for recovery.

## Live deployment

Production is available at https://peter-port-pi.vercel.app. The Vercel project is connected to the GitHub repository, Neon Free and a public Vercel Blob store. The current production deployment uses Node.js 24.

Apply migrations before releasing schema changes. Preview environments need separate database and media configuration before they can exercise production-like features. Review usage limits and configure external uptime alerts.

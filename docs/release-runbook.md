# Release and recovery runbook

## Local containers

Install Docker with Compose and Node.js 24. Set a unique AUTH_SECRET of at least 32 random characters in an untracked .env file. The Compose stack uses a local-only PostgreSQL password by default. Set POSTGRES_PASSWORD to a URL-safe random value to override it. APP_PORT defaults to 3000.

```bash
docker compose up --build -d --wait
docker compose ps
docker compose run --rm migrate npm run admin:create
```

Open http://localhost:3000. The migration service applies committed migrations before the app starts. The administrator command prompts for an email and password. The database and uploaded media use named volumes. Stop with `docker compose down` to preserve them. The stack binds the app to loopback only.

For development seed data, use the existing compose.postgres.yml setup and the local Node workflow in README.md. The seed deliberately rejects container hostnames and production environments. Never seed production.

Run `npm run test:docker` to build and verify an isolated disposable stack. It checks database health, the homepage, static assets and admin protection, then removes only its own temporary resources.

## Production release

1. Review the passing Verify workflow for the exact commit and confirm a database backup and recovery plan.
2. Obtain owner approval for hosting, costs, domain and credentials. Provision separate preview and production environments.
3. Set DATABASE_URL, AUTH_SECRET, SITE_URL and media configuration in the hosting secret store. Use a direct connection in DIRECT_DATABASE_URL for migrations when required. Use HTTPS and a trusted reverse proxy for self-hosting. Set AUTH_TRUST_HOST only behind that proxy and configure AUTH_TRUST_PROXY only when it overwrites forwarded IP headers.
4. Apply migrations as a controlled release job with `npm run db:deploy` or the Docker migration target. Run this once before switching application traffic. Review migration SQL and compatibility with the previous release first.
5. Deploy the verified commit. For self-hosting build the runner target and mount persistent storage at /app/.local-media with MEDIA_STORAGE=local. For Vercel use a connected public Blob store. Keep media and database backups together.
6. Provision the owner through the protected administrator command in a secure environment. Publish verified content and check login, uploads, contact, public pages and /api/health.
7. Configure external uptime checks, error alerts and usage limits. Retain the previous application image or deployment for rollback.

The GitHub workflow verifies changes and does not deploy or provision infrastructure. Vercel Git integration can deploy after owner configuration. Production migrations remain an explicit release step.

## Backup and restore

Use the provider's managed backups and point-in-time recovery where available. For a portable PostgreSQL backup, use a compatible pg_dump client with a secure connection environment. BACKUP_DATABASE_URL and RESTORE_DATABASE_URL must be libpq-compatible URLs without Prisma-only parameters such as schema:

```bash
pg_dump --format=custom --no-owner --no-acl --file=peter-port.dump "$BACKUP_DATABASE_URL"
pg_restore --list peter-port.dump
```

Store encrypted backups outside the application host with restricted access and a retention policy. Back up the local media volume or export Blob objects separately. Database dumps contain contact and administrator data.

Restore into a new, empty database with a separate connection string. Never restore over the live database without an approved recovery procedure.

```bash
pg_restore --exit-on-error --no-owner --no-acl --dbname="$RESTORE_DATABASE_URL" peter-port.dump
```

Restore matching media, check migration status against the restored database, and run health and application checks in an isolated environment. Switch traffic only after verification. For rollback, revert the application when schema compatibility permits. Use a reviewed forward migration or a verified restore for incompatible schema changes.

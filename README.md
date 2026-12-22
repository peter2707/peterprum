# peterprum

A Linux-inspired portfolio platform with a desktop workspace and a database-backed administration interface.

## Development

Install Node.js 22.12 or newer and npm, then run:

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npm run lint
npx tsc --noEmit
npm run build
npm start
```

See TASKS.md for the roadmap, PROGRESS.md for verified work, ARCHITECTURE.md for decisions and DEPLOYMENT.md for the production release plan.

## PostgreSQL and Prisma

Copy `.env.example` to `.env` and adjust `DATABASE_URL` for your local database. The example credentials are for local development only.

```bash
docker compose -f compose.postgres.yml up -d
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Use `npm run db:migrate -- --name <name>` when developing schema changes. Use `npm run db:deploy` to apply committed migrations in deployment. Check migration state with `npm run db:status`.

The seed is idempotent, only accepts a local database outside production, and creates labeled development examples. It creates no administrator accounts. Replace example content before publishing. Public desktop views read published database content. Development without DATABASE_URL uses sample content.

To stop the local database without removing its data, run `docker compose -f compose.postgres.yml down`. Removing the named volume deletes its data.

For hosted PostgreSQL, set `DATABASE_URL` in the deployment environment and run migrations with `npm run db:deploy` during release. Keep credentials out of source control.

## Administrator authentication

Generate a unique `AUTH_SECRET` of at least 32 random characters and store it in your environment secret store. For local development, generate one with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set `AUTH_SECRET` and `DATABASE_URL` in your untracked `.env`, apply migrations, then run `npm run admin:create`. Enter the administrator email and a 12–128 character password. Password entry is hidden in an interactive terminal. The command creates an owner account and never prints the password.

To rotate an existing password and revoke its sessions, run `npm run admin:create -- --reset`. Automation can provide `ADMIN_EMAIL` and `ADMIN_PASSWORD` through a secure environment. Remove these variables after use.

Visit `/admin/login` to sign in. Sessions expire after eight hours and can be revoked in the database. Auth.js encrypts the session cookie. Login attempts are rate-limited in PostgreSQL. Configure `AUTH_TRUST_PROXY=true` only behind a proxy that overwrites forwarded IP headers. Vercel is detected automatically. Self-hosted production also needs `AUTH_TRUST_HOST=true` behind a trusted proxy.

## Content management

Sign in at `/admin/login` and open the content section from the sidebar. Create and edit entries, choose Draft or Published, and use the preview before saving. The list supports search, status filters, sorting, pagination and ordering. Deletion requires confirmation.

Profile settings include the contact email, image and resume references. Media uploads and the contact inbox are available in the administration sidebar. Website settings control desktop applications, shortcuts, wallpaper, default theme and search metadata. Analytics collection is scheduled for Phase 11.

Run the optional CMS integration test against an **empty, disposable local** PostgreSQL database named `peter_port_test` after applying migrations. Set `RUN_CMS_DB_TESTS=1` and `DATABASE_URL` for the command `npm run test:cms:db`. The test creates and removes test records.

## Articles, media and contact

Published articles are available at /articles and /articles/[slug]. The editor supports Markdown, code highlighting and a live preview. Drafts and future-dated articles remain private.

Use /admin/media for PNG, JPEG, WebP and PDF uploads up to 4 MB. Images require alternative text. Remove content references before deleting an asset. Development stores uploads in the ignored .local-media directory. Production defaults to Vercel Blob. Connect a **public** Blob store to the Vercel project using OIDC or BLOB_READ_WRITE_TOKEN. Public blobs are accessible to anyone with their URL, including assets not yet linked to published content. Avoid uploading confidential files. MEDIA_STORAGE can select local or blob for non-Vercel environments.

The contact form submits to /api/contact and stores messages in /admin/inbox. AUTH_SECRET is required for hashed rate-limit keys. The form uses a honeypot and a database-backed limit of five submissions per source per 15 minutes. Configure trusted proxy headers as described under authentication. Without a trusted proxy, local requests share a limit.

The Phase 10 database test can be run with RUN_PHASE10_DB_TESTS=1, AUTH_SECRET and DATABASE_URL against an empty disposable local peter_port_test database after migrations. Run npm run test:phase10. The optional npm run test:phase10:http requires RUN_PHASE10_HTTP_TESTS=1, TEST_BASE_URL and test administrator credentials against a disposable running instance.

## Analytics and monitoring

Enable analytics in the website settings under /admin. Collection is disabled by default. Events respect browser Do Not Track and Global Privacy Control. Visitor cookies expire after 24 hours. Analytics and service metrics are eligible for cleanup after 90 and 30 days respectively during subsequent traffic.

Visit /admin/monitoring for measured API response times, HTTP statuses, recent errors, failed sign-ins and administrator audit activity. The public /api/health endpoint returns a minimal database connectivity status. Configure an external uptime service to probe it after deployment. Database outages may prevent health samples from being stored, and process uptime only describes the current instance.

Apply the new Prisma migration with npm run db:deploy. Run npm run test:analytics:db with RUN_ANALYTICS_DB_TESTS=1, AUTH_SECRET and DATABASE_URL against an empty disposable local peter_port_test database. The optional test:analytics:http script requires RUN_ANALYTICS_HTTP_TESTS=1, TEST_BASE_URL and test administrator credentials on a disposable running instance.

## Public pages and security

The desktop links to conventional pages at /about, /projects, /articles, /education, /experience and /contact. Project and article details have shareable URLs. Set SITE_URL to the production HTTPS origin, such as https://example.com. Vercel can supply VERCEL_PROJECT_PRODUCTION_URL automatically. Without a production origin, indexing is disabled.

The application sends security headers and a CSP that permits inline Next.js hydration scripts and desktop styles. Production disables eval. External Markdown images are links and uploaded images can use /media/ URLs. Review the CSP when adding third-party integrations.

Run npm run test:seo for metadata checks. The optional test:phase12:http requires RUN_PHASE12_HTTP_TESTS=1 and TEST_BASE_URL. The browser smoke test requires Chrome and can use CHROME_PATH and TEST_BASE_URL. It checks keyboard window movement, dialog dismissal, mobile layout and CSP violations.

## Automated testing and performance

Run `npm test` for the default test suites and `npm run test:coverage` for core module coverage. Install Chromium with `npx playwright install chromium`, then run `npm run test:e2e` for desktop and mobile browser tests.

See [Testing and performance](docs/testing-performance.md) for database test limitations, browser options and production measurement results.

## Docker and release

For the full local stack, set AUTH_SECRET in an untracked .env file and run `docker compose up --build -d --wait`. Provision the administrator with `docker compose run --rm migrate npm run admin:create`.

Run `npm run test:docker` for an isolated container smoke test. GitHub Actions verifies application, database, browser and Docker checks on pushes and pull requests.

See [Deployment](DEPLOYMENT.md) and the [release and recovery runbook](docs/release-runbook.md) for hosting, migrations and backups.

## Branding

The logo source is [public/brand-mark.svg](public/brand-mark.svg). After editing it, run `npm run brand:generate` to refresh the favicon, app icon and social preview image.

The repository is [peter2707/peterprum](https://github.com/peter2707/peterprum). Existing local PostgreSQL database and Compose volume identifiers remain unchanged to preserve data.

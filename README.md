# Peter Prum — Portfolio Platform

<p align="center"><img src="public/brand-mark.svg" alt="Peter Prum portfolio mark" width="72" /></p>
<p align="center">A portfolio built as a Linux-inspired desktop: explore project case studies, browse a virtual terminal, and manage published content through a private CMS.</p>
<p align="center"><a href="https://peterprum.vercel.app">Live portfolio</a> · <a href="https://github.com/peter2707/peterprum">Source code</a> · <a href="ARCHITECTURE.md">Architecture</a> · <a href="DEPLOYMENT.md">Deployment</a></p>

---

## Overview

The public experience is an interactive desktop with movable app windows, a searchable project library, articles, a contact form, resume, music and GitHub activity. Conventional pages provide direct, shareable links for projects and articles. A separate authenticated admin workspace manages portfolio content, media, integrations, messages and operational metrics.

The public site reads published content from PostgreSQL. Development can use clearly labelled sample content when no database is configured. Production is hosted on Vercel, with PostgreSQL provided by Neon and public media stored in Vercel Blob.

**Live:** [peterprum.vercel.app](https://peterprum.vercel.app) · **Repository:** [peter2707/peterprum](https://github.com/peter2707/peterprum)

## Product features

- **Desktop portfolio:** movable app windows, keyboard-friendly navigation, light and dark themes, configurable wallpapers and reduced-motion support.
- **Project case studies:** searchable projects with technologies, architecture, challenges, solutions, media and repository or live links.
- **Public pages:** about, projects, education, experience, articles and contact pages with shareable detail routes and search metadata.
- **Virtual terminal and file browser:** a constrained in-browser environment for exploring portfolio content; commands cannot access the host operating system.
- **Live integrations:** public GitHub activity and a Spotify currently-playing view with a playlist option.
- **Earth Live:** an interactive 3D globe with optional Cesium World Terrain and OSM buildings, live aircraft positions and propagated station satellite orbits. Open `/earth`.
- **Content administration:** authenticated editing and publishing for profile, projects, experience, education, skills, certifications, articles, timeline, settings and social links.
- **Media and messages:** image and document library, public media routes, and an inbox for contact submissions.
- **Operations:** opt-in analytics, administrator audit history, service metrics, health endpoint, Docker packaging and CI checks.

## System design

```mermaid
flowchart LR
    Visitor[Visitor browser] --> Next[Next.js App Router<br/>React · TypeScript]
    Admin[Administrator browser] --> Next
    Next --> Desktop[Desktop shell<br/>Windows · apps · themes]
    Next --> Pages[Public pages<br/>Projects · articles · resume]
    Next --> CMS[Admin workspace<br/>Content · media · inbox]
    Desktop --> Repo[Server content repository<br/>Published content mapping]
    Pages --> Repo
    Repo --> DB[(PostgreSQL<br/>Neon in production)]
    CMS --> Actions[Server actions<br/>Auth · validation · audit]
    Actions --> DB
    CMS --> Blob[(Vercel Blob<br/>Public media)]
    Actions --> Blob
    Desktop --> API[Route handlers<br/>Contact · GitHub · Spotify · health]
    API --> DB
    API --> Spotify[Spotify Web API]
    API --> GitHub[GitHub REST / GraphQL API]
```

See [Architecture](ARCHITECTURE.md) for request flows, the data model, trust boundaries and deployment shape.

## Technology

| Area | Implementation |
| --- | --- |
| Web application | Next.js 16 App Router, React 19, TypeScript |
| UI and interaction | Tailwind CSS 4, Framer Motion, React Rnd, Zustand, Lucide |
| Content and data | PostgreSQL, Prisma 7, `@prisma/adapter-pg` |
| Authentication | Auth.js, encrypted JWT cookies, revocable database sessions, scrypt password hashes |
| Articles | React Markdown, remark-gfm, rehype-highlight |
| Integrations | Spotify Web API, GitHub REST and GraphQL APIs |
| Media | Local disk in development; Vercel Blob in production |
| Hosting and delivery | Vercel, Neon, GitHub Actions; optional Docker self-hosting |
| Verification | ESLint, TypeScript, Node tests, Vitest, Playwright, PostgreSQL and Docker smoke tests |

## Get started

### Requirements

- Node.js 22.12 or newer and npm. Deployment and CI use Node.js 24.
- Docker Desktop or another local PostgreSQL instance for database-backed development.

### Install

```bash
git clone https://github.com/peter2707/peterprum.git
cd peterprum
npm ci
```

Create a local environment file and generate an authentication secret:

```powershell
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Set the generated value as `AUTH_SECRET` in `.env`. Values in `.env.example` are local development defaults; do not reuse them in a deployed environment.

### Start PostgreSQL and the app

```bash
docker compose -f compose.postgres.yml up -d
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The local seed refuses production and non-local database hosts, creates labelled development examples, and does not create an administrator account. Without `DATABASE_URL`, development uses sample content in memory.

Earth Live works with a public OpenStreetMap basemap by default. To enable high-resolution terrain and 3D buildings, add a Cesium ion access token as `NEXT_PUBLIC_CESIUM_ION_TOKEN` in `.env`; enable the World Terrain and OSM Buildings assets for that token. Restart the dev server after changing the token. Flight positions come from OpenSky: add `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` for a two-minute refresh, or leave them blank for the rate-limited 15-minute public fallback. Satellite elements come from CelesTrak's station group and are cached for one hour.

Create an administrator locally with `npm run admin:create`. The command prompts for an email and password, then creates an owner account without printing the password. Sign in at `/admin/login`.

Stop PostgreSQL while preserving its data:

```bash
docker compose -f compose.postgres.yml down
```

### Run the full local stack in containers

With `AUTH_SECRET` set in `.env`:

```bash
docker compose up --build -d --wait
docker compose run --rm migrate npm run admin:create
```

The application binds to `127.0.0.1:3000` by default. PostgreSQL and uploaded local media use persistent Compose volumes. Review [Deployment](DEPLOYMENT.md) and the [release runbook](docs/release-runbook.md) before operating a production instance.

## Environment configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Persistent content | PostgreSQL connection string; required for CMS, auth, analytics and production content. |
| `DIRECT_DATABASE_URL` | Optional | Direct database connection for migration workflows that need one. |
| `AUTH_SECRET` | Authentication | Unique random secret used by Auth.js. Generate at least 32 random characters. |
| `SITE_URL` | Production recommended | HTTPS origin for canonical URLs and sitemap metadata. Vercel's production URL is a fallback. |
| `AUTH_TRUST_PROXY` | Optional | Enable only behind a trusted proxy that overwrites forwarded IP headers. Vercel is detected automatically. |
| `AUTH_TRUST_HOST` | Self-hosted proxy | Tell Auth.js to trust the configured reverse proxy host. |
| `MEDIA_STORAGE` | Optional | Select local or blob storage outside automatic production defaults. |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Optional | Spotify OAuth app credentials for the music integration. |
| `SPOTIFY_TOKEN_KEY` | Spotify integration | Dedicated encryption key of at least 32 characters for the stored refresh token. |
| `SPOTIFY_REDIRECT_URI` | Spotify integration | Exact OAuth callback URL registered with Spotify. |
| `GITHUB_USERNAME` | Optional | GitHub account to display. If unset, the published GitHub social link is used. |
| `GITHUB_TOKEN` | Optional | Public-read token for contribution calendar data and higher API limits. Do not grant private repository access. |

See `.env.example` for the full variable reference. Store production secrets in the hosting provider's secret store; never commit `.env` files or credentials.

## Database and content

The Prisma schema and committed migrations are in `prisma/`. Generate and validate the client/schema with `npm run db:generate`, `npm run db:validate` and `npm run db:status`. Create a development migration with `npm run db:migrate -- --name describe_change`; apply committed migrations in deployment with `npm run db:deploy`.

Public reads are mapped in `src/lib/content/public-content.ts`. Only published content is returned, and articles are filtered by publication date. CMS resources and validation are in `src/lib/cms/`. Run `npm run db:seed` for local examples. `npm run db:seed:portfolio` uses `scripts/seed-portfolio.ts`; review its target and content before running it.

## Verification

```bash
npm run lint -- .
npx tsc --noEmit
npm test
npm run build
```

Browser tests require Chromium: `npx playwright install chromium` followed by `npm run test:e2e`.

Additional commands include `npm run test:coverage`, `npm run test:docker`, `npm run test:editor` and `npm run perf:measure`. Database and HTTP integration suites are opt-in and require an empty, disposable local test database or a disposable test instance. Read the scripts and [testing notes](docs/testing-performance.md) before enabling them. Never point tests at production data.

GitHub Actions runs application and container verification on pushes to `main` or `master` and on pull requests. See [CI configuration](.github/workflows/ci.yml).

## Security and privacy

- Admin mutations are authorized on the server, validated, and recorded in an audit log.
- Passwords use salted scrypt hashes; sessions are revocable and login attempts are rate-limited in PostgreSQL.
- Contact submissions use server-side validation, a honeypot and database-backed rate limits.
- Analytics are opt-in in site settings and respect Do Not Track and Global Privacy Control. Visitor session cookies expire after 24 hours.
- The virtual terminal is an allowlisted simulation and has no host filesystem access.
- Vercel Blob objects use public URLs. Do not upload confidential files.
- Security headers and a Content Security Policy are configured in `next.config.ts`.

Report vulnerabilities privately to the repository owner. Do not include working secrets, access tokens or personal data in an issue.

## Repository map

```text
src/app/                 Public routes, admin routes, API handlers and metadata
src/components/desktop/  Window manager, launcher, wallpaper and desktop apps
src/components/portfolio/Portfolio views and content UI
src/components/admin/    CMS shell, forms, editors and media components
src/components/virtual/  Terminal and virtual file browser
src/content/             Typed sample content and public content contracts
src/lib/auth/            Authentication and authorization helpers
src/lib/cms/             CMS resources, validation and repositories
src/lib/content/         Server-side published content query and mapping
src/lib/integrations/    Spotify and GitHub integration helpers
src/lib/analytics/       Event validation, collection and server logic
prisma/schema.prisma     PostgreSQL data model
prisma/migrations/       Committed schema migrations
prisma/seed.ts           Guarded local development seed
public/                  Brand assets, wallpapers, documents and project media
scripts/                 Admin setup, asset generation and operational checks
tests/                   Unit, database, HTTP and browser tests
docs/                    Testing and release/recovery guidance
```

## Project documents

- [Architecture and diagrams](ARCHITECTURE.md)
- [Production deployment](DEPLOYMENT.md)
- [Release, backup and recovery runbook](docs/release-runbook.md)
- [Testing and performance notes](docs/testing-performance.md)
- [Task plan](TASKS.md) · [Progress log](PROGRESS.md)

## Branding

The source brand mark is `public/brand-mark.svg`. Regenerate the favicon, app icon and social preview after editing it with `npm run brand:generate`.

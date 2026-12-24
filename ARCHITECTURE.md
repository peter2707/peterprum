# System architecture

This document describes the application as it is implemented today. The web app uses the Next.js App Router, React Server Components for public routes and data access, and client components for interactive desktop and editing experiences.

## Deployment topology

```mermaid
flowchart TB
    Browser[Browser]
    Vercel[Vercel<br/>Next.js application]
    Neon[(Neon PostgreSQL)]
    Blob[(Vercel Blob<br/>public media objects)]
    Spotify[Spotify Web API]
    GitHub[GitHub REST and GraphQL APIs]
    Browser -->|HTTPS pages, actions and APIs| Vercel
    Vercel -->|Prisma 7 + PostgreSQL adapter| Neon
    Vercel -->|upload and serve public assets| Blob
    Vercel -->|OAuth and currently playing| Spotify
    Vercel -->|public repositories and activity| GitHub
```

GitHub Actions verifies pushes to `main` and `master` and pull requests. Vercel's Git integration builds and deploys the production branch. Apply committed database migrations with `npm run db:deploy` as a controlled release step. Hosting setup and recovery guidance are in [DEPLOYMENT.md](DEPLOYMENT.md) and [docs/release-runbook.md](docs/release-runbook.md).

## Application boundaries

```mermaid
flowchart LR
    subgraph Public[Public application]
      Desktop[Desktop shell]
      Apps[Portfolio apps]
      Web[Shareable public pages]
      Terminal[Virtual terminal and file browser]
      Integrations[Music and GitHub views]
      Desktop --> Apps
      Desktop --> Terminal
      Desktop --> Integrations
    end
    subgraph Server[Next.js server]
      Content[Published content repository]
      Proxy[Project and article publication checks]
      API[Validated route handlers]
      AdminActions[Authorized server actions]
    end
    subgraph Data[Persistent services]
      PostgreSQL[(PostgreSQL)]
      Media[(Media storage)]
    end
    Admin[Administrator] --> CMS[Admin workspace]
    Visitor[Visitor] --> Public
    Apps --> Content
    Web --> Content
    Content --> PostgreSQL
    Proxy --> PostgreSQL
    CMS --> AdminActions
    AdminActions --> PostgreSQL
    CMS --> Media
    API --> PostgreSQL
```

### Public experience

- `src/app/page.tsx` renders the desktop and loads the published content snapshot on the server.
- `src/components/desktop/` contains the desktop shell, app catalog, window state, launcher, wallpaper and desktop utilities. App views under `src/components/portfolio/` consume shared public content.
- `/about`, `/projects`, `/education`, `/experience`, `/articles` and `/contact` provide conventional routes. Projects and published articles also have slug-based detail pages.
- `src/components/virtual/` implements a virtual terminal and file browser from an in-memory portfolio model. Terminal commands are explicitly allowlisted and cannot read the host filesystem.
- `src/components/public/` contains public-page navigation, sections, scroll effects and project/experience views.

### Content access

`src/lib/content/public-content.ts` queries the database on the server and maps published records into the public content contract in `src/content/public.ts`. The query filters unpublished records, excludes future-dated articles, validates external links and maps media assets to public URLs. The client receives a shared content snapshot rather than direct database access.

When `DATABASE_URL` is absent, development uses labelled content in `src/content/development.ts`. A production deployment without a database gets an empty content response. Database failures do not expose connection details in public output.

### Administration

Admin routes live under `src/app/admin/`. The workspace layout hosts the shared `AdminShell`; section navigation changes the active route inside that shell. Forms use a resource allowlist from `src/lib/cms/resources.ts`, parse and validate data in `src/lib/cms/validation.ts`, and write through `src/lib/cms/repository.ts`.

Mutations run in server actions, authorize the active administrator, validate submitted fields, and record content changes in the audit log. Media and inbox operations use dedicated actions and routes. The owner role manages admin accounts and integrations; regular administrators can manage content.

## Request flows

### Public content read

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as Next.js route
    participant C as Public content repository
    participant D as PostgreSQL
    B->>R: Request desktop or public page
    R->>C: Load public content snapshot
    C->>D: Query published records and settings
    D-->>C: Profile, projects, experience, articles, media refs
    C-->>R: Validated public content contract
    R-->>B: Render page and shared client snapshot
```

Detail routes use `src/proxy.ts` to check that a matching project or article is published before continuing. Slugs are validated and missing content returns a not-found response.

### Admin content mutation

```mermaid
sequenceDiagram
    participant A as Admin browser
    participant S as Server action
    participant Auth as Auth and authorization
    participant V as CMS validation
    participant D as PostgreSQL
    A->>S: Submit content form
    S->>Auth: Require administrator / owner role
    Auth-->>S: Authorized identity
    S->>V: Parse allowlisted resource fields
    V-->>S: Validated values
    S->>D: Transaction: mutate content and append audit event
    D-->>S: Commit
    S-->>A: Return result and refresh view
```

## Data model

The schema is defined in `prisma/schema.prisma`; migrations are committed under `prisma/migrations/`.

```mermaid
erDiagram
    Administrator ||--o{ AuthSession : owns
    Administrator ||--o{ AuditLog : performs
    Profile o|--o| MediaAsset : portrait
    Profile o|--o| MediaAsset : resume
    Project ||--o{ ProjectMedia : includes
    ProjectMedia }o--|| MediaAsset : references
    Certification o|--o| MediaAsset : image
    SkillCategory ||--o{ Skill : groups
    ArticleCategory o|--o{ Article : classifies
    Article }o--o{ Tag : tagged
    VisitorSession o|--o{ AnalyticsEvent : groups

    Administrator {
      string id PK
      string email UK
      string passwordHash
      enum role
    }
    Profile {
      string key UK
      string name
      enum status
    }
    Project {
      string slug UK
      string title
      string technologies
      enum status
    }
    Experience {
      string title
      string organisation
      enum status
    }
    Education {
      string title
      string institution
      enum status
    }
    Article {
      string slug UK
      string title
      string body
      datetime publishedAt
      enum status
    }
    MediaAsset {
      string storageKey UK
      string mimeType
      int sizeBytes
      enum kind
    }
    ContactMessage {
      string email
      string message
      enum status
    }
    VisitorSession {
      string tokenHash UK
      datetime expiresAt
    }
    AnalyticsEvent {
      enum kind
      string subject
      datetime createdAt
    }
    SiteSettings {
      string key UK
      json values
    }
    ServiceMetric {
      string kind
      string route
      datetime createdAt
    }
```

Other content entities include social links, certifications and timeline events. Site settings are stored as validated JSON. Authentication rate limits, Spotify connection data and service metrics are persisted separately from published portfolio content.

## Authentication and security

- Auth.js issues encrypted JWT cookies. Revocable session records are stored in PostgreSQL and checked by server-side authorization helpers.
- Passwords are stored as salted scrypt hashes. Login rate-limit identifiers are HMAC hashed before persistence.
- CMS resources and fields are allowlisted. Inputs are validated on the server; database writes and related audit records share a transaction.
- Contact submissions use a honeypot and a database-backed rate limit. Origin checks are implemented in `src/lib/security/origin.ts`.
- Media uploads validate supported type and size. Production Blob storage uses public object URLs, so it is only for publishable media.
- `next.config.ts` defines Content Security Policy and other response headers. Admin and API routes receive noindex headers.
- Analytics collection is disabled until enabled in site settings; events use an allowlist and respect Do Not Track and Global Privacy Control.
- The terminal is a simulated interface with a constrained command parser, not a shell or remote execution endpoint.

## Integrations and observability

| Capability | Implementation |
| --- | --- |
| Spotify | OAuth connection is managed in admin integrations. The refresh token is encrypted with `SPOTIFY_TOKEN_KEY`; the public endpoint returns a minimal now-playing payload or an idle state. |
| GitHub | The endpoint resolves a public username from configuration or a published profile link. It returns public repositories and activity; an optional public-read token enables the contribution calendar. |
| Contact | `/api/contact` validates submissions, applies the honeypot and rate limit, then stores messages for the admin inbox. |
| Analytics | `/api/analytics` accepts allowlisted events when collection is enabled. Visitor identifiers are short lived and stored as hashes. |
| Health | `/api/health` performs a database connectivity check and returns only `ok` or `unavailable`. |
| Monitoring | API timing, errors, failed sign-ins, health samples and admin audit activity are available in `/admin/monitoring`. External uptime checks are needed to detect a total application outage. |

## Runtime and performance

The desktop is interactive, while route-level content queries and metadata generation run on the server. The public content snapshot is shared between desktop apps and the virtual filesystem. Heavy interactive views are loaded on demand, the terminal index is built lazily, and reduced-motion preferences are respected. These choices limit duplicate reads and avoid loading every app implementation up front.

`Dockerfile` uses a multi-stage build: dependencies, standalone Next.js builder, migration image and non-root runtime. `compose.yml` starts PostgreSQL, applies committed migrations, and then starts the app with persistent local media. Hosted production uses Vercel, Neon and Vercel Blob.

## Key locations

| Path | Responsibility |
| --- | --- |
| `src/app/` | Public and admin routes, route handlers and metadata |
| `src/components/desktop/` | Windowed desktop experience |
| `src/components/portfolio/` | Portfolio app views and content UI |
| `src/components/admin/` | Admin shell and CMS controls |
| `src/components/virtual/` | Virtual terminal and file browser |
| `src/lib/content/` | Published-content query and mapping |
| `src/lib/cms/` | CMS resources, validation, queries and mutations |
| `src/lib/auth/` | Authentication, password and authorization helpers |
| `src/lib/integrations/` | Spotify and GitHub API helpers |
| `prisma/` | Schema, migrations and development seed |
| `tests/` | Unit, database, HTTP and browser verification |

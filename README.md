# peter-port

A Linux-inspired portfolio platform. Phase 1 provides the Next.js foundation; desktop and backend features are scheduled in SPEC.md.

## Development

Install Node.js and npm, then run:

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

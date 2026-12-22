# Production deployment

Recommended initial hosting is Vercel for Next.js, Neon for PostgreSQL, and object storage for uploaded media. Vercel integrates with Git and Next.js. Neon provides managed PostgreSQL and connection pooling.

- [Vercel plans](https://vercel.com/docs/plans) and [Hobby terms](https://vercel.com/legal/terms) describe plan eligibility. Hobby is limited to personal or non-commercial use. Check eligibility for this portfolio and approve any paid plan before provisioning.
- [Neon pricing](https://neon.com/pricing) lists current quotas and usage charges. Free plans have usage limits.
- [Vercel Blob](https://vercel.com/docs/vercel-blob) is an option for persistent media. Configure a production storage adapter during Phase 10. Function filesystems cannot serve as durable upload storage.

## Release checklist

1. Complete administrator authentication, authorization, media storage, monitoring and security checks in the remaining phases.
2. Obtain owner approval for hosting plans, domain costs and production credentials.
3. Create a production PostgreSQL database and separate preview database. Set `DATABASE_URL` in each environment. Use the provider's pooled connection string for application traffic.
4. Run `npm run db:deploy` against the production database using a direct connection string in `DIRECT_DATABASE_URL` or `DATABASE_URL`. Keep credentials in the deployment secret store.
5. Import the Git repository into Vercel. Use `npm run build` as the build command. Configure required authentication, storage and application secrets for each environment.
6. Publish verified content through the protected dashboard. Never run the development seed in production.
7. Verify the production URL, authentication, published content, health checks, uploads, contact submissions and backup restoration. Configure domain DNS and usage alerts.

Production deployment requires explicit approval for any paid resources. No production resources have been provisioned.

## Monitoring after deployment

Configure an external uptime monitor to request /api/health. Stored probe statistics cannot capture outages when PostgreSQL is unavailable. Review /admin/monitoring and the hosting provider's structured logs for errors and API response times.

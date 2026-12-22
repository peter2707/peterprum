# Testing and performance

## Local checks

Use Node.js 22.12 or newer and run `npm ci`.

- `npm test` runs the existing Node tests and Vitest unit tests.
- `npm run test:coverage` runs Vitest with V8 coverage. Coverage applies to the selected core state, filesystem, command, security, analytics, SEO and CMS modules. The configured minimums are 65% lines and 50% branches.
- `npx playwright install chromium` installs the browser for `npm run test:e2e`. To use an installed Google Chrome instead, set `PLAYWRIGHT_CHANNEL=chrome` in the shell.
- `npm run lint -- .`, `npx tsc --noEmit` and `npm run build` check lint, types and the production build.

Playwright starts an isolated development server on port 3113 with sample content and no database. It covers desktop and mobile Chromium, window controls, the launcher, terminal and files, public navigation, protected routes and invalid contact requests. Reports are written to the ignored playwright-report and test-results directories.

Database and authenticated HTTP integration tests require a disposable PostgreSQL database and explicit opt-in. See the README for their environment variables. The default test run skips database-only cases.

## Measurement

Start a production build with `npm run build` and `npm start -- -p 3112`, then run `npm run perf:measure`. Set TEST_BASE_URL to measure another local instance. The script samples the homepage five times and reports median response timings, HTML gzip size and the total raw and gzip sizes of scripts referenced by the initial HTML.

On the same Windows machine with Node.js 26 and no database, the local production measurements were:

| Metric | Before | After |
| --- | ---: | ---: |
| Initial script files | 11 | 10 |
| Initial scripts, raw bytes | 1,175,276 | 810,846 |
| Initial scripts, gzip bytes | 363,206 | 257,398 |
| Median time to response headers | 3 ms | 2 ms |
| Median HTML response | 15 ms | 15 ms |
| HTML gzip bytes | 5,827 | 5,766 |

These measurements exclude scripts loaded on demand, browser rendering, network latency and database queries. Timings vary by machine. The gzip script total decreased by approximately 29%.

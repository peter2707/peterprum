# PortfolioOS — Full-Stack Portfolio Platform

## PROJECT VISION

Build an interactive Linux-inspired portfolio operating system.

Instead of a conventional scrolling portfolio website, visitors should enter a virtual desktop environment where they can open applications, move windows, browse files, execute simulated terminal commands and explore my professional background.

The website must also include a secure administration dashboard, content management system, database, analytics and application monitoring.

The finished product should demonstrate professional full-stack software engineering capabilities.

## TECHNOLOGY STACK

Use:

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Lucide React
- Zustand for desktop state
- react-rnd for draggable and resizable windows
- Framer Motion for animations
- xterm.js for the terminal
- PostgreSQL
- Prisma ORM
- Auth.js for authentication
- Zod for validation
- Recharts for analytics
- Docker
- Vitest
- Playwright
- GitHub Actions

Install dependencies only when required by the current implementation phase.

Use stable, compatible package versions.

Use official scaffolding tools whenever possible.

Do not manually invent a large package.json.

Do not use Express, Sequelize or additional backend frameworks unless there is a documented technical necessity.

## VISUAL DESIGN

Create a premium desktop interface inspired by:

- Kali Linux
- GNOME
- KDE Plasma
- Cyberpunk aesthetics
- Modern developer terminals

Design characteristics:

- Dark charcoal and navy backgrounds.
- Cyan, emerald and purple accents.
- Subtle glowing borders.
- Glass-like windows.
- Professional monospace typography.
- Modern icons.
- Smooth animations.
- Consistent spacing.
- High-quality desktop wallpaper.
- Professional visual hierarchy.

Avoid excessive neon effects and generic portfolio templates.

The website should feel like a genuine virtual operating system.

## DESKTOP ENVIRONMENT

Implement:

- Desktop wallpaper.
- Application shortcuts.
- Top system panel.
- Bottom dock.
- Application launcher.
- System clock.
- Notification centre.
- Search.
- Quick settings.
- Theme switching.
- Fullscreen mode.
- Keyboard shortcuts.
- Desktop context menu.
- Persistent desktop preferences.

Create a reusable window management system supporting:

- Open.
- Close.
- Minimise.
- Maximise.
- Restore.
- Drag.
- Resize.
- Focus.
- Dynamic z-index.
- Multiple open applications.
- Window snapping where practical.

Use centralised state management.

Do not duplicate window management logic across applications.

On mobile, use fullscreen or stacked application views.

## PUBLIC APPLICATIONS

### About

Display my profile, introduction, professional background, career interests, profile picture, resume and social links.

### Projects

Display projects with:

- Title.
- Description.
- Technologies.
- Screenshots.
- Architecture.
- Case studies.
- Challenges and solutions.
- GitHub links.
- Live demonstration links.
- Project status.
- Featured projects.

Support searching, filtering and detailed project views.

### Education

Display qualifications, institutions, study periods, majors, relevant coursework and achievements.

### Experience

Display professional experience, responsibilities, achievements, technologies and employment dates.

### Skills

Organise technical skills into categories including:

- Programming.
- Frontend.
- Backend.
- Cloud computing.
- DevOps.
- Databases.
- Networking.
- Cybersecurity.
- Data engineering.
- Machine learning.

### Timeline

Create a chronological interactive timeline containing education, experience, projects, certifications and achievements.

### Articles

Create a technical blogging platform supporting:

- Article listings.
- Article detail pages.
- Markdown or rich-text content.
- Syntax-highlighted code.
- Categories.
- Tags.
- Search.
- Reading time.
- Draft and published states.
- Related articles.
- Shareable URLs.

### Certifications

Display certifications, issuing organisations, dates, credential links and certificate images.

### Contact

Provide:

- Contact form.
- Email.
- GitHub.
- LinkedIn.
- Configurable social links.
- Form validation.
- Spam protection.
- Submission confirmation.

### Resume

Provide a resume preview and downloadable PDF.

### System Information

Display public information about PortfolioOS, its technology stack, version and safely available application status.

Never expose sensitive infrastructure information.

## VIRTUAL FILESYSTEM

Create a simulated Linux filesystem representing public portfolio content.

Example:

/home/visitor/
    about/
    projects/
    education/
    experience/
    skills/
    articles/
    certifications/
    resume/
    contact/

Implement a graphical file manager with:

- Directory navigation.
- Breadcrumbs.
- File icons.
- Grid and list views.
- Search.
- File previews.
- Opening applications.
- Downloading public documents.

The filesystem must eventually use published database content.

Never expose the actual host filesystem.

## TERMINAL

Create an interactive Linux-style terminal.

Implement a safe virtual command interpreter.

Support:

- help
- ls
- cd
- pwd
- cat
- clear
- tree
- whoami
- hostname
- date
- echo
- history
- man
- about
- projects
- education
- experience
- skills
- articles
- certifications
- resume
- contact
- github
- linkedin
- socials
- open
- search
- theme
- neofetch
- exit

Support:

- Command history.
- Arrow-key navigation.
- Tab autocompletion.
- Relative and absolute paths.
- Command arguments.
- Helpful error messages.
- Colour-coded output.
- ASCII art.
- Opening desktop applications.
- Theme switching.

Example:

visitor@portfolio:~$ ls

visitor@portfolio:~$ cd projects

visitor@portfolio:~/projects$ cat README.md

visitor@portfolio:~/projects$ open projects

The terminal must be sandboxed.

Never execute real shell commands, arbitrary code, server processes or database queries supplied by visitors.

## ADMINISTRATION DASHBOARD

Create a separate protected administration interface at /admin.

Use a professional dashboard layout with a sidebar, navigation, charts, tables and responsive components.

Implement secure administrator authentication.

Disable public administrator registration.

Protect every administrative API and operation with server-side authorisation.

### Dashboard Overview

Display:

- Total page views.
- Estimated unique visitors.
- Popular projects.
- Popular articles.
- Desktop application usage.
- Terminal usage.
- Resume downloads.
- Social link clicks.
- Contact submissions.
- Recent activity.
- Application health.
- Error summaries.

Provide date-range filtering.

### Content Management

Implement complete create, read, update and delete functionality for:

- Profile.
- Projects.
- Education.
- Experience.
- Skills.
- Timeline.
- Articles.
- Certifications.
- Social links.
- Contact information.
- Resume.
- Desktop settings.
- Website settings.

Support:

- Draft and published states.
- Featured content.
- Content previews.
- Searching.
- Filtering.
- Sorting.
- Pagination.
- Reordering.
- Form validation.
- Confirmation before deletion.

The administrator must be able to manage portfolio content without modifying source code.

### Media Management

Implement:

- Image uploads.
- Resume uploads.
- Document uploads.
- Media library.
- File previews.
- File deletion.
- File size limits.
- File type validation.
- Alternative text.
- Safe filenames.

Use local storage for development and a configurable persistent storage provider for production.

### Contact Inbox

Implement:

- Message listings.
- Read and unread states.
- Search.
- Filtering.
- Archive.
- Delete.
- Spam status.

### Settings

Allow administrators to configure:

- Website name.
- Profile information.
- Social links.
- Default theme.
- Wallpaper.
- Application visibility.
- Desktop shortcuts.
- SEO metadata.
- Analytics settings.
- Contact settings.

## DATABASE

Use PostgreSQL with Prisma.

Create appropriate models for:

- Administrators.
- Authentication sessions.
- Profile.
- Projects.
- Project media.
- Education.
- Experience.
- Skills.
- Skill categories.
- Articles.
- Article categories.
- Tags.
- Certifications.
- Timeline events.
- Social links.
- Media assets.
- Contact messages.
- Analytics events.
- Visitor sessions.
- Audit logs.
- Site settings.

Define appropriate relationships, indexes and constraints.

Use migrations.

Create clearly labelled development seed data.

Do not invent personal qualifications, employment history or achievements.

Make all placeholder content editable.

## ANALYTICS

Implement first-party, privacy-conscious analytics.

Track:

- Page views.
- Application opens.
- Project views.
- Article views.
- Resume downloads.
- Social link clicks.
- Contact submissions.
- Terminal command categories.
- Referrer information where appropriate.
- Device categories.

Provide charts and summaries in the admin dashboard.

Do not generate fake production analytics.

Do not collect unnecessary personal information.

Do not record sensitive raw terminal input.

## MONITORING

Implement:

- Application health endpoint.
- Database connectivity checks.
- Application uptime.
- Structured logs.
- API response times.
- Error tracking.
- Failed login attempts.
- HTTP status summaries.
- Administrator audit logs.

Create an administration monitoring page.

Display only actual measured information.

Do not expose private monitoring information publicly.

## SECURITY

Implement:

- Server-side validation.
- Secure authentication.
- Server-side authorisation.
- Secure session cookies.
- Rate limiting.
- Safe file uploads.
- Content sanitisation.
- Security headers.
- Appropriate Content Security Policy.
- Environment-based secrets.
- Protection against SQL injection.
- Protection against cross-site scripting.
- Protection against path traversal.
- Protection against broken access control.

Never commit passwords, API keys or private credentials.

Never expose the actual operating system through the virtual terminal.

## SEO AND ACCESSIBILITY

Provide conventional shareable pages in addition to the desktop interface:

- /about
- /projects
- /projects/[slug]
- /articles
- /articles/[slug]
- /education
- /experience
- /contact

Reuse components and database content.

Implement:

- Metadata.
- Open Graph.
- Sitemap.
- Robots.txt.
- Canonical URLs.
- Structured data.
- Responsive design.
- Keyboard navigation.
- Accessible dialogs.
- Screen reader labels.
- Reduced-motion support.

Exclude administrator pages from indexing.

## TESTING

Implement tests for:

- Window management.
- Terminal command parsing.
- Virtual filesystem.
- Authentication.
- Authorisation.
- Content management.
- Contact submissions.
- Analytics.
- Public navigation.
- Mobile layouts.

Run relevant tests after each development phase.

Run linting, TypeScript checks and production builds.

Do not disable tests to hide failures.

## DEVOPS

Provide:

- Dockerfile.
- Docker Compose configuration.
- PostgreSQL development container.
- Environment variable template.
- Database migration commands.
- Development seed commands.
- GitHub Actions CI workflow.
- Health checks.
- Deployment documentation.
- Database backup and restoration documentation.

Support local development, self-hosted Docker and compatible cloud deployment.

Do not deploy paid infrastructure without approval.

## DEVELOPMENT PHASES

Implement in this exact order:

Phase 1: Working Next.js foundation.

Phase 2: Visual design system and desktop layout.

Phase 3: Window management, dock and application launcher.

Phase 4: Public portfolio applications using temporary development data.

Phase 5: Virtual filesystem and interactive terminal.

Phase 6: PostgreSQL, Prisma and database migrations.

Phase 7: Connect public applications to database content.

Phase 8: Administrator authentication.

Phase 9: Admin dashboard and content management.

Phase 10: Articles, media management and contact inbox.

Phase 11: Analytics and monitoring.

Phase 12: Security, accessibility and SEO.

Phase 13: Automated testing and performance improvements.

Phase 14: Docker, CI/CD, documentation and final verification.

Complete and verify each phase before proceeding.

Do not attempt to implement every feature simultaneously.

## PROJECT DOCUMENTATION

README.md contains installation and usage guidance. ARCHITECTURE.md documents design decisions. TASKS.md and PROGRESS.md track project work.

## DEFINITION OF DONE

The completed project must have:

- A functional Linux-inspired desktop.
- Working desktop applications.
- Working window management.
- Working virtual terminal.
- Working virtual filesystem.
- Persistent database content.
- Secure administrator authentication.
- Functional content management.
- Functional articles and media management.
- Working contact submissions.
- Real supported analytics.
- Application monitoring.
- Responsive layouts.
- Security controls.
- Automated tests.
- Passing type checks.
- Passing lint checks.
- Successful production build.
- Validated Docker configuration.
- Complete documentation.

Do not claim production readiness until these requirements have been verified.

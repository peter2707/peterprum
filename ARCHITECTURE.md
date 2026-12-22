# Architecture

Phase 1 uses the Next.js App Router under `src/app`, React and strict TypeScript. Tailwind CSS is loaded through the global stylesheet. The root layout owns metadata and shared document markup.

The initial page is a foundation placeholder. Desktop state, application windows, persistence and authentication are scheduled for their respective phases in SPEC.md.

## Phase 2

The desktop shell is a client component with a shared application catalog. CSS custom properties provide theme tokens. The original SVG wallpaper is generated deterministically by scripts/generate-wallpaper.mjs. Application selection currently shows previews until window management is introduced.

## Phase 3

Zustand owns window geometry, focus and visibility. React Rnd renders movable windows, while Framer Motion provides reduced-motion-aware entry transitions. The launcher and dock share the application catalog. Mobile windows fill the available workspace.

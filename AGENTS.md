# AGENTS.md

This file provides guidance to the agents when working with code in this repository.

## Project overview

Portfolio for Forrest Wilkins, exploring audio-visual interactive art concepts. It includes animated home page backgrounds, a shared live drawing canvas, sound experiments, and a PIN-gated hidden page.

**Tech Stack**:

- Node 24.20.0
- TypeScript
- Express
- React/Vite
- Tailwind CSS and shadcn/ui, alongside MUI
- Redis
- WebSockets
- Tone.js
- Rust compiled to WebAssembly
- Playwright

Refer to `README.md` for setup and `DEPLOY.md` for deployment.

## Frontend architecture

The client lives under `view`:

- `pages` holds one component per route. Routes are registered in `routes/app.router.tsx`.
- `components/<feature>` holds components for a feature, `components/shared` holds reusable ones, and `components/ui` holds shadcn/ui components.
- `store` holds Zustand stores, `hooks` holds shared hooks, and `utils` holds helpers such as `cn()` in `shared.utils.ts`.
- `wasm` holds the generated WebAssembly packages. Do not edit them by hand.

Conventions:

- Prefer one React component per file. When a feature needs multiple related components, place them in a dedicated folder and split each component into its own file, with shared non-component helpers in separate utility files.
- Within React components, generally declare state hooks first, then other hooks, then derived state and values.
- Prefer Tailwind and shadcn/ui components for new UI (style `new-york`, see `components.json`). Some existing UI, such as the top nav and theme, still uses MUI.
- Add shadcn/ui components to `components/ui` in the same format as the existing ones. Theme colors are CSS variables in `styles/globals.css` with light and dark values.
- For animation, use Tailwind transitions and `tw-animate-css` utilities. Use canvas with `requestAnimationFrame` for visual pieces, as the existing canvas pages do. Do not add another animation library.
- `vite.config.ts` exposes `process.env` to the client, so never read secrets from view code. Check them on the server instead.

## Backend architecture

The Express server under `src` is organized into modules by feature, such as `auth`, `health`, `interactions`, and `slots`. When adding backend functionality, follow the structure of the existing modules:

- `<feature>.routes.ts` creates an Express router with thin handlers that read the request, call the service, and shape the response.
- `<feature>.service.ts` contains the business logic as a class, exported as a single default instance.
- Register each module's router in `app.routes.ts`, which is mounted under `/api`.
- Configuration comes from `.env`. Add new variables to `.env.example` as well.
- Text content kept out of git lives in the local `content/content.yaml`, with one top-level key per feature. Read it through `content/content.service.ts` with `getSection(key)`. The E2E stack mounts `e2e/lib/fixtures/content.yaml` in its place.

## Home page WebAssembly

The home page backgrounds are Rust crates under `crates`, compiled into the committed packages under `view/wasm`. After changing anything under `crates`, run `npm run wasm:build` to regenerate them.

## Deployment artifacts

The production Docker image only copies the committed artifacts in `deploy/artifacts`. After changes under `src` or `view`, those artifacts are stale until `npm run build:artifacts` is run. Do not rebuild them unless asked; mention that they need refreshing instead.

## Code comments

- Only add a comment when explicitly instructed to. Never add one on your own judgment, even where the code's intent seems unclear. Make it obvious through better naming or structure instead.
- Do not add a comment for every change. Most code should read clearly on its own.
- When a comment is explicitly requested, keep it minimal and compact: a short line, not a block.
- Do not end a comment with a period. Use periods only to separate sentences within a multi-sentence comment. This applies to every language in the repo, including Rust comments and TypeScript comments (`//`, `/** */`, `{/* */}`).

## Local-only documentation

- `.docs` is local only and is not committed. Never reference `.docs`, or any file inside it, from anywhere in the codebase, including code comments, documentation, commit messages, and test fixtures.
- When a note is worth keeping alongside the code, write it in the code itself or in a committed document instead.

## Required verifications

- After code changes (not documentation-only), run `npm run lint` and `npx tsc -b`, and fix any reported issues with code edits.
- After changes that affect user-facing behavior, run `npm run test:e2e`. It needs Docker running.
- After Rust changes, run `cargo fmt --check` and `cargo clippy` in the changed crate and do not introduce new warnings.
- Fix failures locally and rerun the checks until clean.

## E2E tests

Specs live in `e2e/specs` and run with Playwright against the app in Docker Compose (`e2e/docker-compose.e2e.yml`), built from the current source by the `e2e` target in `Dockerfile`. Tests run in dark mode.

- `npm run test:e2e` runs the suite.
- `npm run test:e2e:headed` runs it in a visible browser with one worker and slow motion.
- `npm run test:e2e:slow` runs it headless with extra slow motion.

Shared test values go in `e2e/lib`. Wrap custom timeouts in `scaleForSlowMo` from `e2e/lib/timeouts.ts` so they hold up in slow mode.

## Git command restrictions

- Only run read-only inspection commands like `git status` or `git diff` when absolutely necessary for context.
- Do not run git commands that stage, commit, amend, stash, or rewrite history (`git add`, `git commit`, `git reset`, etc.).

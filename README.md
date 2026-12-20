## Portfolio

Portfolio for Forrest Wilkins - Exploring audio-visual interactive art concepts

## Installation

Install [Rust](https://rustup.rs) with Cargo for the Axum server in `api`.
The Docker build uses Rust 1.94. Node runs Vite and the Playwright suite.

The required Node version is pinned in `.nvmrc` and `package.json` engines. `npm install` will refuse to run on any other version.

```bash
# Switch to the project's Node version
$ nvm install
$ nvm use
```

```bash
# Install project dependencies
$ npm install
```

## Running the app

Create `.env` and adjust the ports if anything else on your machine already
uses them. Redis runs in Docker; the rest runs on the host.

```bash
# Create local config
$ cp .env.example .env

# Start Redis on REDIS_PORT
$ docker compose up -d cache
```

```bash
# Start server for development
$ npm run start

# Start client for development
$ npm run start:client
```

Open the client at `http://localhost:$CLIENT_PORT` to view and interact with
the UI. The client proxies `/api` and the WebSocket to the server on
`$SERVER_PORT`, so both need to be running.

## Isolated Rust guide preview

With Docker running and the local `.env` in place, run `./dev/guide` from
the repository root. Open [Rust in the Age of AI](http://127.0.0.1:47381/rust-in-the-age-of-ai).
Run the same command again to rebuild after edits.

The preview builds the portfolio from source under the Compose project
`portfolio-rust-guide`. It publishes only the app on the loopback interface.
Redis uses a private network and a separate volume. The local content
directory is mounted read-only. The normal portfolio stack can stay up.

- `GUIDE_PORT=47382 ./dev/guide` selects a different host port.
- `./dev/guide ps` shows the running services and port.
- `./dev/guide logs` shows the preview logs.
- `./dev/guide down` stops and removes the preview containers while keeping their data volume.

## Installed and offline use

With Docker running and `.env` configured, run `npm run docker:local`.
This starts Redis and builds the Rust server and production client from
source for the local Docker architecture, including on Apple Silicon.
It uses your normal Redis volume and `content` directory. Stop any host
server using the same port first.

Visit `http://localhost:3300` (or the `SERVER_PORT` in `.env`). Rerun
`npm run docker:local` after source changes. Stop the stack with
`docker compose stop`. The Vite dev server leaves service workers disabled.
Deployed installations require HTTPS.

Choose **Install app** in the top-right menu to open the browser’s install
prompt or see instructions for your device. The installed app hides this option.
The menu offers **Reload to update** when a new worker is waiting.

After the first online load finishes caching, the home backgrounds, Color Grid,
Ripples and sound experiments work offline. Live Canvas and protected content
need a connection and reopen automatically when the browser comes online.
API responses stay out of the offline cache.

## Testing

Run `npm run lint` and `npx tsc -b` at the root. Run `cargo fmt --check`,
`cargo clippy` and `cargo test` in `api`. With Docker running, use
`npm run test:e2e:install` once and `npm run test:e2e` to test the Rust server,
Redis and production client together.

## Home page backgrounds

The home page has two animated backgrounds, switchable from the top-right menu.
Each is a small Rust crate compiled to WebAssembly into its own package:

- Starfield (default): `crates/stars`, which pulls in `crates/nebula`, built to
  `view/wasm/stars_pkg`
- Psychedelic: `crates/psych`, built to `view/wasm/psych_pkg`

The generated packages are committed, so neither the Vite build nor the
deployment image needs a Rust toolchain.

After changing anything under `crates`, regenerate them. This
needs [Rust](https://rustup.rs), the `wasm32-unknown-unknown` target, and
[wasm-pack](https://drager.github.io/wasm-pack/installer/):

```bash
# Rebuild both packages under view/wasm
$ npm run wasm:build
```

Commit the regenerated package along with the Rust change.

## Building for deployment

Deployment artifacts are built locally and committed to the repository, so the
Docker build on the server only copies files. Both scripts run the real build
inside Docker and require [Docker](https://docs.docker.com/engine/install).

```bash
# Compile the backend into deploy/artifacts/server
$ npm run build:server-artifact

# Build the frontend into deploy/artifacts/frontend-dist
$ npm run build:client-artifact

# Both of the above
$ npm run build:artifacts
```

Commit the refreshed artifacts alongside the source changes. See
[DEPLOY.md](./DEPLOY.md) for the deployment steps.

## Docker

Ensure that you have [Docker](https://docs.docker.com/engine/install) installed to use the following commands.

```bash
# Start app in a container
$ docker compose up -d

# Rebuild and restart the app from the current artifacts
$ docker compose up -d --build
```

# Deploy Portfolio

The repository contains the prebuilt Rust binary and the prebuilt Vite
frontend used by the Docker image. On the VPS, clone the repository, create
`.env` from `.env.example`, configure it, and start the Compose stack:

```bash
cp .env.example .env
docker compose up -d --build
curl --fail http://127.0.0.1:${SERVER_PORT}/api/health
```

The production Docker build checks the backend, frontend, and home page
WebAssembly artifacts against their sources. A stale or missing artifact stops
the build and prints the command to rebuild it. The runtime image packages the
verified files from `deploy/artifacts`.

Do not run `docker compose down --volumes`; Redis uses a named volume.

Text content that stays out of git lives in the local `content/content.yaml`
file in the repository root. Each top-level key holds the content for one
feature. Compose mounts `content` read-only at runtime.

To enable the slot machine, set `SLOTS_PIN` in `.env` and add a `slots` key to
`content/content.yaml`. The optional `title` sets the marquee and browser tab
after unlocking and defaults to `Slots`. The `reels` key is a YAML list of
three entries in display order. Each entry needs a text `label` and a nonempty
list of text `options`:

```yaml
slots:
  title: Sketch Session
  reels:
    - label: Style
      options:
        - Abstract
        - Realistic
```

## Refresh the Rust binary

After changing anything under `api`, rebuild and commit the backend artifact
from a machine with Docker/buildx:

```bash
npm run build:server-artifact
```

The Dockerfile’s `server-artifact` target compiles a Linux amd64 release
binary at `deploy/artifacts/server/portfolio-api`. Production runs it on
Debian Bookworm. Use an amd64 host for this artifact.

## Refresh the frontend build

After changing anything under `view`, rebuild and commit the frontend artifact:

```bash
npm run build:client-artifact
```

The output lands in `deploy/artifacts/frontend-dist` and is served as static
files by the backend. Serve the site over HTTPS and forward WebSocket
upgrades for `/ws`. Preserve revalidation headers on `/sw.js` and `/index.html`
so installed clients discover releases.

## Refresh the home page WebAssembly

The home page backgrounds are compiled from `crates/stars` (which pulls in
`crates/nebula`) and `crates/psych` into the committed packages at
`view/wasm/stars_pkg` and `view/wasm/psych_pkg`, which the frontend
artifact build consumes as ordinary source. It is the one artifact that needs a local
Rust toolchain rather than Docker:

```bash
npm run wasm:build
```

Run it before `npm run build:client-artifact` whenever the Rust changed;
otherwise the frontend artifact is built from the previously committed
WebAssembly.

## Refresh both

```bash
npm run build:artifacts
```

Both scripts run the real build inside Docker, so they produce identical
output regardless of the Node version installed on the machine running them.

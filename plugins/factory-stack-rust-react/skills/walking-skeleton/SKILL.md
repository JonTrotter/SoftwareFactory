---
name: walking-skeleton
description: Use when bootstrapping a new Rust/Axum + React (Vite, TypeScript, Tailwind v4, shadcn) project. Creates the smallest deployable end-to-end slice (API health and version, an SPA served by the API, one container image, Postgres in Compose) that the agent pipeline then builds on. Record it as a bootstrap ADR.
---

# Walking skeleton: Axum + React

The pipeline can't build its own starting point, so a skeleton is the one allowed exception to "agents only work from specs". Record it as ADR-0001 (see the `adr` skill).

## Layout

```
apps/api    Rust, Axum 0.8, tokio, tower-http (fs, trace), tracing-subscriber (json)
apps/web    Vite 6, React 19, TypeScript, Tailwind v4 via @tailwindcss/vite, shadcn-style ui/ (cva, clsx, tailwind-merge, Radix Slot, lucide-react)
design/     tokens.json (see the design-tokens skill)
Dockerfile  web (node) → api-deps (dependency cache) → api-build → api-test → runtime (distroless cc, nonroot)
compose.yaml  app + postgres, local-only credentials named *-local-only
```

## The API's must-haves

- `GET /api/health` returns `{"status":"ok"}`.
- `GET /api/version` returns name, version and commit (from the `GIT_COMMIT` build arg, or "dev").
- Serves the SPA with `ServeDir::new(dir).fallback(ServeFile::new(index.html))`. **Use `fallback`, not `not_found_service`**, or deep links return a 404 status.
- Takes its config from `PORT` and `STATIC_DIR`, logs in JSON, and shuts down gracefully.
- Has tests for health, the SPA deep link returning 200, and the version.

## Host requirements

- Rust is never installed on the host. Build and test with `docker build --target api-test .`
- Node is needed for the web app.
- Windows: Compose 2.24 can fail with "changes out of order" when building. Build the image with `docker build`, and have Compose run it by `image:`.

## Done when

- `docker compose up` serves the app on :8080.
- Health returns 200.
- A deep link returns 200.
- The web build passes the tokens check.
- Lint is clean.
- Every test passes.

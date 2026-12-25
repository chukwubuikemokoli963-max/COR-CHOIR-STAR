# COR CHOIR STAR

Mobile-first COR CHOIR app for Chapel of Redemption Choir, UNIZIK Permanent Site. This repository is independent of COR-CHOIR. The welcome page at `/` links to `/register` and `/sign-in`. These are placeholders until COR-04 and COR-03 respectively. The public shell remains at `/home`.

## Local development

Use Node 24, npm and Java 21. Run these commands from the repository root.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run dev
```

Run `npm run build` then `npm run preview` to check the installable app on localhost. The service worker runs in production builds only. It caches public build assets and supports offline navigation on registered routes. Use a fresh browser profile if testing across builds.

## Synthetic tests

- `npm run check` runs lint, unit tests, TypeScript, the PWA build, Chromium tests and local Auth/Firestore integration tests. CI runs the same sequence. First use downloads the Firestore emulator. Stop any manually running emulators first.
- For manual testing, start `npm run emulators` and run `VITE_USE_EMULATORS=true npm run dev` in a second terminal. The client connects to Auth on loopback port 9099 in this mode only. Firestore on port 8080 denies all client access. Use synthetic data only.
- The demo ID needs no cloud credentials. Regular dev and production builds stay signed out. No server, private media, push or deployment integration is configured.

Read [AGENTS.md](AGENTS.md), the [command registry](docs/PROMPT_REGISTRY.md), [specification](docs/SPECIFICATION.md), [free-tier policy](docs/FREE_TIER_POLICY.md) and [development status](docs/DEVELOPMENT_STATUS.md) before starting another stage.

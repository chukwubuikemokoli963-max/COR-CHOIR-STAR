# Architecture

The COR-01 shell uses React, TypeScript and Vite. See the [specification](SPECIFICATION.md) and [capacity assessment](COR-00.md) for the planned modules and unresolved infrastructure decisions.

- Register routes, navigation, optional pages, shortcuts and extension components in `src/app/registry.ts`. Flags filter the list consumed by navigation, routing and the offline fallback. Flags control presentation only. Keep modules independent of other modules' internals.
- Expose capabilities through `src/services/contracts.ts` and inject services through ServiceContext. Keep SDK imports in services. An identity never grants membership. Private storage and notification implementations are deferred. Version future data migrations and test backward compatibility and recovery.
- The dev-only Firebase adapter uses tab-scoped Auth persistence with an in-memory fallback. A single listener watches the current UID’s status document. The session observer drops late events after a user change. The production shell has no live backend and disables credential submission.
- Keep shared styles and components in `src/ui`. Workbox precaches public build output only. Never put private files in public assets. Use the root boundary for startup failures and the route boundary for page render failures.

## Members directory

The More menu links to `/more/members`. The directory service uses server-only reads and a 300 ms delay for name typing. Queries match the start of the stored full name, ignoring case and surrounding whitespace. A voice equality filter combines with the name range. The ordered key and document ID form a stable cursor even when several members share a name. The page keeps prior cursors in memory and fetches only the requested page. A filter change resets pagination. The voice and key composite index is declared in firestore.indexes.json. Emulator tests cannot confirm a live index is ready.

## Dashboard

Active accounts may fetch only the individual `dashboard/home` summary. The dashboard never scans profiles or member listings. A local trusted refresh tool computes the counts from active account status records, published scores and published upcoming events. It selects only display fields for the rehearsal, announcement and scripture. Firestore rules deny client writes. Before live use, a trusted refresh process needs approval and verification of production indexes, quotas and refresh frequency. The emulated job is intentionally separate from the application bundle.

# Architecture

The COR-01 shell uses React, TypeScript and Vite. See the [specification](SPECIFICATION.md) and [capacity assessment](COR-00.md) for the planned modules and unresolved infrastructure decisions.

- Register routes, navigation, optional pages, shortcuts and extension components in `src/app/registry.ts`. Flags filter the list consumed by navigation, routing and the offline fallback. Flags control presentation only. Keep modules independent of other modules' internals.
- Expose capabilities through `src/services/contracts.ts` and inject services through ServiceContext. Keep SDK imports in services. An identity never grants membership. Data, private storage and notification implementations are deferred. Version future data migrations and test backward compatibility and recovery.
- The dev-only Firebase Auth adapter connects to a local demo emulator and keeps identity in memory. The production shell has no live backend. Firestore rules deny every request until a later stage adds tested access policies.
- Keep shared styles and components in `src/ui`. Workbox precaches public build output only. Never put private files in public assets. Use the root boundary for startup failures and the route boundary for page render failures.

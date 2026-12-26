# COR-21 operator handover

Baseline is the [tested candidate](https://github.com/chukwubuikemokoli963-max/COR-CHOIR-STAR/pull/22) at 3d7df48. Main still contains only the starting point. No live environment or migration is configured. Use the candidate branch for reproduction.

## Local setup and recovery drill

1. Use a disposable checkout of this repository, Node 24, npm, Java 21 and Chromium dependencies. Run `npm ci --ignore-scripts` then `npx playwright install --with-deps chromium`. Use no credentials or member data.
2. Run `CI=true npm run check` with ports 4173, 5173, 8080 and 9099 free. The command builds the signed-out public shell, then runs independent guest and emulator tests. Expect 17 unit, 6 guest, 27 rule and 50 authenticated cases at baseline. Confirm both viewport projects and no skipped jobs. Never point tests at a retained emulator.
3. For interactive synthetic QA run `npm run emulators` in one terminal and `VITE_USE_EMULATORS=true npm run dev -- --host 127.0.0.1` in another. Only the development build loads the adapter. Self-registration creates pending status. Review and role fixtures are created by the isolated tests. Never relax rules to bootstrap an administrator. Stop both processes before running another test suite.
4. For a source recovery drill, check out the last reviewed commit in a separate directory, reinstall from its lockfile and repeat step 2. Compare the build, counts and guest/offline behavior. Rehearsing synthetic fixtures verifies code reproducibility only. No live backup or restore has been proven.

## Ownership and data flow

The maintainer owns [routes, adapters and data contracts](ARCHITECTURE.md). Follow registry entries through App, the session observer, service interfaces and the emulator implementation. Access checks belong in firestore.rules even for hidden routes. Status changes detach access and invalidate private downloads. Workbox stores public assets separately. Content administrators own publication, consent and role decisions. The repository owner appoints an independent reviewer and a recovery custodian before any pilot. Keep identities and credentials outside the repository.

## Change and maintenance procedure

- Before each merge follow the [Definition of Done](DEFINITION_OF_DONE.md). Compare rules, indexes, service calls and synthetic fixtures together. Keep the original logo intact. Record version, SHA, constraints and rollback in the changelog. Recheck dependency advisories weekly and after lock changes. Test CLI upgrades with the matching Java runtime.
- The local dashboard and notice helpers are manual. With an isolated emulator running, use `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run announcements:release` followed by `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run dashboard:refresh`. Validate due notices and aggregate counts against synthetic sources. No scheduled live operator exists.
- Before a schema change record affected collections and readers, version and expected row counts. Introduce optional fields first, support old records, test both rule shapes and rehearse bounded, restartable backfill twice on synthetic copies. Compare IDs, permissions, audit links and counts. Deploy no change until indexes are ready, restore is proven and the owner approves. Retire old fields only after the rollback window closes. No migration is needed for this documentation review.
- Review daily read/write/delete usage, index and media storage, transfer, authentication limits, failures and latency during any approved pilot. Use the [query inventory and budget](COR-21.md#firestore-access-inventory). Pause expansion at 80% of any verified allowance. Never enable billing to resolve a limit.

## Incident response

Stop rollout, record affected versions and time range without private payloads, preserve redacted evidence and notify the owner. For unauthorized access isolate affected sessions through approved controls and verify denial from another device. Offline copies cannot be remotely recalled immediately. For a code regression propose a reviewed revert and retest. For data damage freeze writes, preserve the source, restore an authorized snapshot into isolation and compare counts, representative relationships, privacy projections and administrator access. Reconcile changes after the snapshot before explicitly approved cutover. Never overwrite live data during diagnosis. No backup mechanism, recovery time or acceptable data loss has been approved. These remain launch blockers.

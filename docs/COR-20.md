# COR-20 validation

## Scope

These results cover synthetic data and local Auth and Firestore emulators. No live project was connected. There is no deployment approval or verified production capacity. The environment used two virtual CPUs, 8 GiB memory, Node 24.22.3, OpenJDK 21 and Chromium 156 on Linux.

The full local check passed all 98 tests. These included 15 unit, six guest browser, 27 emulator and 50 signed-in Chromium cases. Lint, type checking, the PWA build and the shell budget check passed. The Firebase CLI warns that a future version will require Java 25. This run used Java 21 with the locked CLI.

## Reproduce

Use the setup in the README. Run `npm run check` with emulator ports available and `npm audit --omit=dev` for current production package advisories. Run `npm run test:load` separately on an idle machine for comparable timing. The two emulator runs use the same loopback port and must not overlap.

## Capacity simulation

The harness seeds 600 active status records, 600 synthetic directory listings and 40 scores including ten drafts. It uses authenticated Firestore test contexts with the repository rules. It does not create real Auth accounts. Each client reads its status, concurrently requests the first 11 directory and 11 published score records, writes preferences, then reads them back from the server. It checks that email and drafts stay out of the results. The script fails on an incomplete operation, an unexpected record count or a mismatched write.

Each successful session returns 24 documents and verifies one write. Twenty clients and then 100 other clients start with fresh SDK contexts. The 100 clients repeat the workload with existing connections and changed preferences. Timings cover the session from context setup through preference verification. The 95th percentile uses the nearest rank. Payload size counts UTF-8 JSON of returned data, excluding protocol overhead, indexes, retries, rules and document identifiers outside the data.

| Clients | Successful | Median | 95th percentile | Maximum | JSON bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 20 fresh | 20/20 | 4.225 s | 4.432 s | 4.453 s | 47,430 |
| 100 fresh | 100/100 | 12.835 s | 13.460 s | 13.525 s | 237,150 |
| 100 reused | 100/100 | 6.488 s | 6.886 s | 6.927 s | 237,050 |

All 220 sessions succeeded in this run. They returned 5,280 documents and verified 220 preference writes. The earlier two-wave run measured 9.951 s at the 95th percentile for 100 fresh clients. The variation and the slower fresh wave warrant investigation. Before any rollout, repeat the workload with separate client and server resources and measure per-operation timings. Connection reuse, emulator warm-up and shared CPU load may all affect this comparison.

All clients and the emulator share the same machine. These timings include queueing and client overhead. They do not represent browser page latency, mobile network conditions, live Auth sign-in rates, media streaming, or billable operation counts. Run a separately approved pilot with real network measurements, rule dependencies, transfer and actual quota counters before claiming readiness for 100 concurrent members.

## Quota and performance checks

The [COR-00 assumptions](COR-00.md) use 50,000 reads and 20,000 writes per day, and 10 GB of monthly Hosting transfer. These are planning inputs. Verify current project limits before any pilot.

| Model | Result | Interpretation |
| --- | ---: | --- |
| 600 daily users × 40 reads + 2,000 overhead | 26,000 reads | 52% of the assumed limit |
| 600 daily users × 4 writes + 500 overhead | 2,900 writes | 14.5% of the assumed limit |
| 600 daily users × 80 reads + 2,000 overhead | 50,000 reads | No reserve |
| 600 installs + 600 daily warm visits at 50 kB for 30 days | 1.24 GB | Shell estimate only |
| 600 full cold loads daily for 30 days | 10.29 GB | Exceeds the assumed limit |

The built shell contains 571,462 bytes before compression including unique Workbox precache assets, the service worker and runtime. The build check enforces the 1 MB shell allowance and flags the baseline at 80% of assumed quotas. The PDF viewer remains a separate 1.73 MB chunk, about 517 kB gzipped, excluded from precaching. Count cold viewer loads, API traffic and media separately when estimating pilot transfer. The large chunk warning remains open. The read projection is sensitive to repeat visits. Two simulated sessions already return 48 documents per member before rule lookups. A full notification refresh can add up to 31 more returned documents.

## Security and usability

Firestore tests exercise approval, suspension, self-promotion prevention, directory privacy, protected media, notification isolation, catalogue drafts, bounded queries and audit integrity. The additional calendar tests check roles, invalid dates and types, unexpected fields, missing target links and deletion. The production dependency advisory scan reported zero known vulnerabilities at test time.

The browser suite checks phone and desktop layouts, keyboard focus and navigation. Automated axe scans use WCAG 2.0 and 2.1 A and AA tags on sign-in, Home, More, Settings, notification preferences and the event editor. An initial finding on notification buttons led to accessible names that include the visible read state and the action. Automated results cover the sampled states only. Physical phones, other browser engines, screen readers and manual contrast and zoom checks remain necessary before release.

Independent browser contexts exercise one account across phone and desktop viewports. The second context uses the America/New_York time zone. Preferences follow the account. Downloads stay on the device. A suspended session loses access online, and an offline session clears its files after reconnecting. An offline device cannot receive immediate revocation. A cold offline start cannot establish a new private session.

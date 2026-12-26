# COR-23 release decision

**No-go, including the 20-person pilot.** This review covers the COR-21 candidate and COR-22 focus repair. No pilot, live provisioning, deployment, invitation or billing action has been authorized. A green check verifies the local shell and synthetic development adapter. It cannot certify a working live choir application.

## Release gate register

| Gate | Evidence and decision | Evidence required to reopen |
| --- | --- | --- |
| Integration | Main 605f781 was unprotected at review. Draft #22 had no reviews. Its final 3d7df48 passed two [Actions attempts](https://github.com/chukwubuikemokoli963-max/COR-CHOIR-STAR/actions/runs/51940916359). | Repository administrator verifies enforcement. Independent reviewer and owner approve the integration route. Apply [Definition of Done](DEFINITION_OF_DONE.md) to every merge. Recheck exact SHAs after any base change. |
| Backend | src/services/auth.ts loads Firebase only for development with emulators enabled. Production returns signedOut. firebase.json has rules, indexes and local emulators only. No hosting target, release workflow or live account provisioning. | Owner approves a separate free-tier environment and implementation scope first. Demonstrate verified identity, password delivery, provider configuration, role enforcement, session expiry, suspension, authorized bootstrap and index readiness without production data. |
| Data recovery | Source can be rebuilt. No proven private backup, retention controls, restore drill or recovery objectives. | Owner and recovery custodian approve allowable loss and downtime. Rehearse controlled restore into isolation with synthetic records and verify counts, permissions and audit links. Record measured recovery time and rollback authority. See [handover](HANDOVER.md). |
| Media and jobs | Synthetic files and manual summary and legacy notice tools only. No approved live private delivery, scheduling or push sender. Offline revocation can be delayed. | Verify per-user authorization, withdrawal, cache expiry, CORS, range support, peak transfer and rights to distribute. Validate refresh and release ownership. Keep push deferred. Prohibit public links and paid dependencies. |
| Usability and security | [COR-22](COR-22.md) records 42 route samples and a focus fix. The earlier dependency review had 15 moderate development findings. | Physical devices, assistive technology, weak network, offline update and cross-device checks. Review advisories, privacy and permission matrix. Obtain design sign-off. |
| Capacity | [COR-21](COR-21.md) observed 440 successful synthetic sessions. At 100 concurrent fresh clients p95 was 9.74–10.21 seconds. No live latency target or usage counters. | Approve latency and error targets before observing a pilot. Reproduce on separate client/server resources. Verify current free limits, storage, identity limits, index reads and media transfer. Do not activate billing. |

Keep the follow-up draft separate while #22 awaits approval. If pursuing the combined integration route, review the delta against #22 now, then retarget the follow-up to protected main after #22 is authorized and verified there. Re-run checks and obtain fresh approval. Do not merge into an unprotected intermediate branch.

## Proposed rollout for approval

Each cohort size is the total active pilot population. The projected daily figures assume 40 reads and four writes per member plus 2,000 reads and 500 writes of overhead. They exclude costs beyond the original assumptions. See [capacity scenarios](COR-21.md#quota-scenarios).

| Cohort | Reads / writes per day | Operator checks before any increase |
| --- | ---: | --- |
| 20 | 2,800 / 580 | After every gate closes and explicit approval, stagger consenting participants. Verify sign-in, review, consent removal, role changes, reset, logout, offline behavior and private content. Exercise one rehearsal cycle and collect redacted support findings. |
| 100 | 6,000 / 900 | Obtain fresh approval. Observe a rehearsal peak with the agreed latency target and measured reads, writes, transfer, denials, errors and reconnects. Verify shared-network sign-up limits before invitations. A 100-person cohort does not itself prove 100 simultaneous sessions. |
| 500 | 22,000 / 2,500 | Require verified 100-client concurrency, recovery drill and fresh owner approval. Grow in bounded batches. Reconcile projections after each batch. At 80 reads per person, 42,000 reads exceed the proposed 80% review threshold. Daily cold shells alone project 8.57 GB per 30 days. |

The operator records candidate SHA, cohort count, time window, peak concurrency, p95, error counts, usage versus verified quotas, incidents, recovery evidence and owner decision. Do not log member identities, credentials, reset links or private media. No expansion to 1,000 is proposed.

## Stop and rollback

Pause new invitations and expansion for any authorization or privacy failure, data loss, failed required check, missing recovery evidence, missed service target or projected use at 80% of any verified free allowance. For an active incident contain access using approved controls, preserve redacted logs and notify the owner. The release lead must identify the previous verified artifact and compatible data shape before each pilot. Rehearse rollback and service worker update on an isolated device. If no known-good version exists, keep access closed. A code rollback cannot restore lost data or revoke a disconnected copy. Follow the separate data recovery process and require owner clearance before reopening.

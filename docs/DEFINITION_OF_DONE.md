# Definition of Done

Applies to every merge, including documentation, repairs and reverts. An unchecked item keeps the request open. Release approval is separate.

## Scope and traceability

- [ ] The owner has approved the scope and integration route. Each change maps to its stage or a recorded defect. Existing functionality, visual design and original assets are preserved unless separately approved.
- [ ] Record repository, base and head SHAs, dependent requests, reviewed diff, status, changelog, rollback steps and unresolved risks. Check the full diff for secrets, real member data, generated files and unapproved dependencies.
- [ ] Confirm free-tier implications and absence of billing, deployment or destructive changes. If a data migration is needed, require an approved recovery plan and tested restore first.

## Correctness and safety

- [ ] Reproduce the defect where possible. Add a regression that would detect it. Preserve prior assertions, denial tests and user-visible behavior. No focused or skipped coverage, retries to turn red jobs green, hard-coded waits or rule exceptions.
- [ ] Run a clean lockfile install with the CI toolchain and `npm run check`. Verify lint, unit tests, type check, build, shell budget, guest browser tests, emulator rules, authenticated phone and desktop tests. Use fresh loopback emulators and synthetic fixtures. Check all expected suites actually ran.
- [ ] Review authentication, status changes, stale callbacks, listener cleanup, least privilege, audit integrity, offline revocation, storage, inputs, accessibility and error paths. Test both authorized and denied access for changed operations. Review both runtime and tooling advisories and document any accepted residual risks.
- [ ] Review every changed query, rule dependency and index. Count operations and transfer at 500–1,000 members. Repeat isolated load tests if data access or performance changes. Investigate any 80% quota warning and block rollout on unverified capacity.
- [ ] Review keyboard and screen-reader behavior, responsive layouts and preserved visual appearance for affected flows. Record any remaining manual verification explicitly.

## Enforced merge gate

- [ ] Verify the target branch has active rules for required GitHub Actions `scaffold`, strict up-to-date checks, pull requests, one independent approving review after the latest push, stale-review dismissal and resolved conversations. Verify no bypass, force push or deletion. Do not rely on the UI showing a clean merge.
- [ ] Record current base, head, GitHub test merge SHA and successful job links. Every required check must finish successfully for the current candidate. Pending, cancelled, missing, skipped and stale results fail this gate. Investigate every failure. A later successful retry alone cannot resolve a failure.
- [ ] For COR-21 require two consecutive full passes on the same final candidate from independent clean runners. A confirmation run may follow a success. If a run fails, stop, diagnose and fix before starting a new verification sequence.
- [ ] An eligible reviewer other than the author and latest pusher has reviewed the full changes and approved the latest revision on GitHub. Resolve all review threads. Obtain explicit owner approval for the integration plan before any merge. Refresh checks and review after any change to the candidate or base.
- [ ] After an authorized merge verify the resulting main workflow, ancestry and recorded scope before advancing. On failure hold the stack and propose a reviewed revert through the same gates. Do not rewrite history, auto-merge or deploy.

See [the COR-21 audit and proposed integration plan](COR-21.md) and [proposed ruleset](COR-21-ruleset.json).

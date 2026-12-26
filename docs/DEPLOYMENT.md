# Deployment

Local emulator configuration and CI checks only. No hosting target, production credentials or deployment workflow. See README.md for local preview instructions and COR-00.md for unresolved feasibility issues. Any release requires explicit approval, verified quotas, recovery testing and a staged rollout. Never provision a project or enable billing without authorization.

## Proposed Spark target

The owner selected a new Spark project with ID `handelchoral`. The CLI creation attempt stopped at authentication. Availability and ownership remain unverified. No default project alias is set. Never use an existing project just because its name matches. If the ID is taken, obtain an alternative ID from the owner.

Use an authorized private terminal for Firebase CLI authentication. Run `npx firebase login --no-localhost` from this checkout and complete the device flow privately. Keep credentials, temporary codes and authentication URLs out of chat and logs. Confirm the intended owner account before project creation. Keep billing unlinked, verify the Spark plan and record the actual project ID. Confirm database location and recovery policy before provisioning data.

### Local Hosting rehearsal

Run `npm run build && npm run test:budget && npm run test:hosting`. The last command runs a disposable demo Hosting emulator on 127.0.0.1 port 5050 using firebase.hosting.json. It checks the public shell, deep links, query strings, JS bundle, worker, manifest, cache behavior and security headers. Only hashed assets get long-lived caching. The separate configuration keeps the regular emulators and Firestore rules unchanged.

A successful rehearsal tests delivery of static files only. The production bundle still has sign-in disabled. Do not publish it as a member service. Verify production authentication, domain authorization, effective rules, indexes, recovery, quota headroom, review and the [release gates](COR-23.md) first. No deployment script or automatic publishing is enabled.

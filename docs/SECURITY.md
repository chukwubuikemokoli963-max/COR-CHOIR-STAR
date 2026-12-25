# Security
Default-deny rules, role and account-status enforcement, no self-promotion, verified tokens, file containment, least privilege, private media, PII minimization, secure secrets, synthetic test data, audit logs and emulator tests. Never commit credentials. See SPECIFICATION.md.

## COR-03 session and status boundary

The app uses Firebase SDK session persistence and never stores a password or copies tokens into application state. The SDK handles the Google popup and sends password reset requests. Sign-in errors use fixed messages and reset confirmation does not disclose whether an address exists. Keep email enumeration protection enabled when configuring any future live project. Never log credentials or reset links.

Only a trusted writer may maintain `accountStatus/{uid}`. Keep this document limited to the status field because Firestore reads whole documents. The owner can fetch their own status even while suspended. No client may list or write status documents. All other documents remain denied. Server-side rules for any future private collection must check active status and the applicable permission independently of UI routing.

The client fails closed on missing, invalid, cached, pending-write or inaccessible status. Switching accounts or signing out detaches the listener. Workbox holds public assets only. Private offline downloads and their cleanup remain deferred. Tests use synthetic accounts with no live OAuth, delivery or production quota checks.

# Security
Default-deny rules, role and account-status enforcement, no self-promotion, verified tokens, file containment, least privilege, private media, PII minimization, secure secrets, synthetic test data, audit logs and emulator tests. Never commit credentials. See SPECIFICATION.md.

## COR-03 session and status boundary

The app uses Firebase SDK session persistence and never stores a password or copies tokens into application state. The SDK handles the Google popup and sends password reset requests. Sign-in errors use fixed messages and reset confirmation does not disclose whether an address exists. Keep email enumeration protection enabled when configuring any future live project. Never log credentials or reset links.

The client fails closed on missing, invalid, cached, pending-write or inaccessible status. Switching accounts or signing out detaches the listener. Workbox holds public assets only. Private offline downloads and their cleanup remain deferred. Tests use synthetic accounts with no live OAuth, delivery or production quota checks.

## COR-04 membership boundary

- Firebase Auth handles unique email accounts. The sign-up form normalizes email casing and whitespace. A failed or interrupted application can resume with the same sign-in. The application ID is the authenticated UID. This prevents duplicate requests per account but cannot identify one person using multiple addresses. Verify applicants against the choir roster before approval. An account email alone is not proof of identity.
- An authenticated applicant may create exactly one pair of documents in one batch. The rules require the account email from the Auth token, a full name, a supported SATB part, explicit consent, the membership-v1 notice version and the server submission time in `registrations/{uid}`. The paired `accountStatus/{uid}` must start pending. Existing statuses and applications cannot be replaced by a new submission.
- Each user can read only their own status record. Only a trusted provisioning process may assign the administrator role. The review query is restricted to active administrators and at most 20 pending records. Neither applicant data nor decision history is available to ordinary members.
- Only a different, active administrator can review a pending application. Both the immutable profile and original consent remain unchanged. A batch records the decision, reviewer UID and server time and either grants active member status or sets deactivated status with a rejection marker. Stale or repeated decisions fail. Rejected applicants are directed to an administrator. The client cannot delete or reopen records.
- The stored consent covers membership review and choir administration. Before using real data, establish retention and deletion procedures and review any future directory visibility policy. No private directory access is granted in this stage.

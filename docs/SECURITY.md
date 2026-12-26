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

## COR-05 directory visibility

- Membership consent and directory visibility are separate. The optional `listed` checkbox defaults to off. A missing value in a COR-04 registration is treated as false. Do not backfill older profiles without permission.
- Approval with opt-in atomically creates `directory/{uid}` (name, voice, lowercase name key) and `directoryContacts/{uid}` (email only). Rules compare these fields with the original application. Rejection, an unchecked box and an ordinary member cannot publish a listing. This adds two writes per listed approval.
- Only active accounts may query the directory. Queries are limited to 11 records, including one lookahead for a 10-member page. No application or contact fields appear in the listing. The client requests one email from the server only on demand. The owner and active administrators may read it while the listed account is active. Contact collection scans are denied. The UI clears the visible address on hide, filter or page change, role loss or sign-out.
- Listings are separate documents. A trusted operation changing a member to inactive or withdrawing consent must remove the listing and contact document in the same batch. A status-only change blocks new contact reads but does not remove a name from search. The current app does not expose those administrative operations. Private results are not added to the service worker cache.

## COR-06 private profiles

Approval initializes a private profile with the approved name, voice and initials. Only its active owner may retrieve or edit it. Rules restrict the fields and allow only built-in avatars. Role and status come from the separate account record, and email comes from Firebase Auth. Updates to a listed name or voice must agree with the directory in the same transaction. Editing cannot create a listing or change the original registration.

Legacy accounts without a profile can use their existing directory data or enter a name and voice on first edit. No background migration or profile photo upload is needed.

## COR-08 music

Only active accounts may query published score metadata, with a limit of 11. Client writes to the catalog are denied. Keep all member-visible metadata in a separate collection from private files and administrative fields. A favorite under `musicPreferences/{uid}/favorites/{scoreId}` contains only the flag `saved: true`. Server rules require active ownership and a published target for additions. Even administrators cannot read another account’s favorites. Only the active owner can remove a flag. The list rechecks publication on every page request. A cache hit provides a local indicator only and grants no access rights. Only the emulator adapter can save authorized synthetic media.

## COR-09 song access

Active members can get an individual published score and its matching song details. Details collection scans and all client writes are denied. Removing publication blocks new reads of both documents. Only active members can query published events in batches of up to ten. Keep private administrative content separate. The practice material identifiers are an allowlist, never remote URLs or file paths.

## COR-10 emulator media boundaries

Firestore rules require an active account, a published parent score, an allowed material name present in the corresponding details and a published material document. Clients cannot list the subcollection or alter flags. The download adapter requires an explicit offlineAllowed flag. This controls the app action only. A person able to view a file can potentially copy it.

A successful online membership check establishes access in memory. Offline fallback displays only that account’s local files in the existing tab and cannot open other member pages. Sign-out invalidates pending saves and deletes the account cache. Observed revocation also initiates deletion. If deletion fails, clear browser site data. Local browser storage is shared by the origin and is not a secure vault. Revocation cannot reach a disconnected device immediately or recover copies. Use synthetic fixtures only. A production storage and revocation policy still requires approval.

## COR-11 rehearsal access

Only active accounts may query published rehearsal documents. The maximum query limit is eleven. Client writes remain denied. Store only member-visible information in the rehearsal list documents. The app resolves linked music IDs against the published catalog, and opening a title checks song permissions again.

## COR-12 rehearsal plans

Active accounts may read an individual published rehearsal and the matching `rehearsalDetails` document. Rules deny plan queries, direct access to drafts and client writes. Only member-facing schedules and notes belong in a plan. Each linked song and file requires its own permission check. No participation records are collected.

## COR-14 event plans and exports

Only active accounts may retrieve a published event and its matching details. Unpublishing the event blocks new reads of the details. Collection scans of eventDetails and client writes remain denied. Calendar text is escaped before serialization. Programme entries, file references, private media, membership identifiers and credentials are excluded. A downloaded calendar file belongs to the member and survives sign-out. Revoking membership cannot recall an exported file.

## COR-15 announcements

Only active members can read released announcements. Firestore requires both published and released flags and a maximum query limit of eleven. Server rules verify the timestamp on creation so list authorization does not depend on the client clock. The app grants publishing and pinning to active administrators. New messages must have a nonblank title and body, at most 120 and 4,000 characters respectively, and a publication time within the previous five minutes. The emulator clock must be accurate. Overwrites and deletion of announcements are denied. The pin may reference a released record or be cleared. Use synthetic messages only.

## COR-16 private notification state

The active owner alone can access notificationSettings/{uid} and its bounded receipts query. Even other administrators are denied. Preferences contain only three booleans. Each receipt holds a read flag. Source access still requires the publication and membership rules for that source. Read receipts cannot publish a message, change permissions or reveal another member’s activity.

Push remains disabled because no trusted sending environment, token lifecycle or verified retry and recipient authorization process has been established. There are no browser notification permission requests or credentials in the client.

## COR-18 member privacy

An active owner can grant or withdraw directory visibility after approval. Publishing requires a matching private profile and authenticated email. Firestore verifies the post-write pair and denies partial removal. The original application records the choice at registration only. The directory row is the current visibility state. No changes are made to other members or private profiles.

Manual clearing invalidates pending saves and removes the current private cache while preserving media access. Revocation and sign-out additionally invalidate the verified session. These actions cannot retract copies saved outside the app or data already viewed by other users.

## COR-19 administrative operations

These permissions supersede the original provisioning-only and catalogue write restrictions above. The initial administrator still requires trusted provisioning. Active administrators may manage other reviewed accounts and read bounded pages of statuses, drafts and audit entries. Only the administrator role carries these powers. The other four roles retain ordinary member permissions. The portal uses existing optional directory names plus account IDs, without reading private profiles. Pending and rejected accounts cannot be activated through role edits.

Firestore requires a fresh audit ID on each decision, status edit, metadata change, announcement or pin. The write and a new adminAudit document are committed together. Rules verify the authenticated actor, server time, action, scope and target against the changed document in both directions. No client may rewrite or delete the log. Entries record identifiers and the resulting action, without names, contact details or message bodies. They are not backups or complete before-and-after copies. Protect access to identifiers and establish a retention policy before live use. Privileged server SDKs bypass these rules and must be secured separately.

An access change requires a different active administrator, a valid role and status, and removal of directory projections on suspension or deactivation. Rejected applications remain closed. Re-enabling a member does not recreate a listing. Metadata changes allow only the fields exposed in the editor, leaving other fields and file permissions intact. Prior app versions that omit the audit write cannot perform administrative changes under these rules. Existing documents remain readable without a backfill.

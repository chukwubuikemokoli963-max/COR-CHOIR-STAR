# Development status

COR-00 assessment complete against main at 605f781f6f019ce1c4feea6c2a5d3cfb26295e34. See [assessment](COR-00.md). Published limits reviewed and arithmetic checked. No application test suite exists. Live capacity, private media, trusted push and recovery remain unverified. Logo and reference supplied in chat, absent from repository.

## COR-01

Requested by the project owner after COR-00. Scaffold implemented at 762b3ad825cbdbc79561d036c85ca0219b2529f7 on feat/cor-01-scaffold, based on COR-00 commit e535e2e while PR #1 remains open.

Local npm run check passed with Node 24, Java 21 and Chromium. ESLint, TypeScript and Vite/Workbox succeeded. Three unit, four browser and three emulator tests passed. Production npm audit reported zero vulnerabilities. Browser checks covered routing and offline shell reloads. Synthetic tests verified sign-out and denial of guest and member reads and writes. No live data, provisioning, billing or deployment.

COR-00 service blockers remain open. All sections beyond the public shell are placeholders. The logo and reference were provided in chat only.

## COR-02

Approved by command and implemented at ad63a7befbbe21f22c80b0afb6c34cef3690168a on feat/cor-02-welcome, based on COR-01 at d037660. Welcome is now the launch screen. The repository contains the original logo from the provided Drive link. Its checksum matched the source and the built asset was byte-identical. The reference screenshot remains in chat.

Local npm run check passed with ESLint, TypeScript, Vite/Workbox, three unit tests, eight Chromium tests and three emulator tests. Checks included offline navigation, keyboard access, original logo delivery and existing shell routes. No live services, billing or deployment. No COR-02 blockers.

The registration and sign-in links currently lead to placeholders. COR-00 service limitations remain.

## COR-03

Approved by command and implemented at b77249836499c8f32ab6bf5ae066177cba84ea9d on feat/cor-03-auth, based on COR-02 at 630b256. Local Firebase Auth handles email/password, simulated Google popup and password reset requests. Only a confirmed active account can open member pages. Status changes take effect in the open tab. Public offline navigation remains available. No private content is cached.

Local npm run check passed with ESLint, TypeScript, Vite/Workbox and 23 tests. Five unit tests, six signed-out browser checks, four Auth/Firestore integration tests and eight emulator browser checks passed. The mobile emulator warning was moved out of the way of navigation. Tests cover tab reload, logout, status transitions, validation, reset code generation, Google popup and denied access.

No cloud project, live Google OAuth, email delivery, deployment or billing. Production credentials remain disabled. COR-00 service limitations remain open.

## COR-04

Approved by command and implemented at 1c9f88abffbaaf403c2aebf4a445980122ecfc78 on feat/cor-04-registration, based on COR-03 at 28545f3. Applicants can create or resume an account, provide their full name and voice part, consent to membership processing and submit one application per UID. Administrators review pending applications under More. Approval grants member access. Rejection records a declined application and deactivates access.

Local npm run check passed with lint, TypeScript, the production build and 33 tests. Six unit tests, six public browser tests, seven emulator integration tests and fourteen authenticated browser tests passed. Coverage included consent, duplicate protection, self-promotion denial, immutable decisions and live approval and rejection in separate browser sessions.

Only synthetic emulator accounts were used. Authentication and writes remain disabled in production builds. No provisioning, billing or deployment. Different email identities still require a roster check. Live administrator provisioning and privacy retention procedures remain open before release, alongside COR-00 limitations.

## COR-05

Approved by command and implemented at 88b672633f4178f90ee4a7b0ab8c29a06e873979 on feat/cor-05-directory, based on COR-04 at 4c641ac. More → Members includes case-insensitive full-name prefix search, SATB filtering and ten entries per page. Only explicitly opted-in applications create listings at approval. Active administrators and the listed member may request that member’s email. Existing registrations remain unlisted.

Local npm run check passed with ESLint, TypeScript, Vite/Workbox and 37 tests. Six unit tests, six public browser tests, nine emulator integration tests and sixteen authenticated browser tests passed. Tests covered duplicate names across pages, combined filtering, email permissions, publication and suspension of the browsing user.

No provisioning, billing, deployment or real data. The composite index is defined locally and needs verification in any future approved live project. Trusted changes to account status or listing consent must maintain the separate directory records as described in SECURITY.md. COR-00 service limitations remain.

## COR-06

Implementation commit 3f286edfeb1c95954b98f9d373ed062b94e424b4 on feat/cor-06-profile.

Active members can edit their name, voice part and avatar under More → My profile. Existing directory listings update atomically. Role and status remain read-only.

Local npm run check passed all 38 tests, including owner permissions, reload, directory synchronization and phone and desktop regression checks.

Avatars use initials or preset music icons. There is no photo upload. No live provisioning, billing or deployment. The owner also requested COR-07 in the same message.

## COR-07

Implementation commit 381e586a03a36226d57a3cf7f671e5595bb097f3 on feat/cor-07-dashboard.

Home shows the next rehearsal in West Africa Time, shortcuts, active members, published scores, upcoming events, the latest announcement and scripture. Active members read a single shared snapshot.

Local npm run check passed all 41 tests after narrowing a navigation assertion to the page heading. Coverage includes aggregate freshness, publication filters, access rules and mobile and desktop navigation.

Refresh manually using npm run dashboard:refresh in the demo emulator. Scheduling and live index verification remain open. No live provisioning, billing or deployment. The owner also requested COR-08.

## COR-08

Implementation commit d26cd828c19fea42607de1b0d53c939ec2ab38e5 on feat/cor-08-library.

Music includes case-insensitive title prefix search, category filters, private favorites and device download indicators. The catalog and favorites use bounded ten-item pages. Shared controls also serve the directory.

Local npm run check passed all 45 tests, including six unit tests, six public browser tests, thirteen emulator tests and twenty authenticated phone and desktop tests. Coverage includes access rules, duplicate titles, withdrawn favorites, reloads and account-specific device status. A separate 13-favorite browser check verified forward and backward paging.

Only synthetic metadata was used. Score publishers must include scoreId matching the document ID. Download status is read-only. Media delivery and downloads remain disabled. Live indexes and free-tier capacity remain unverified. No live provisioning, billing or deployment.

## COR-09

Implementation commit 1c1b42d9e14d11a69f5085728d96e33b05269b58 on feat/cor-09-song.

Members can open a published score from Music to read credits, lyrics, practice material availability and up to ten recent performances linked by event data.

Local npm run check passed all 48 tests, including denied reads, publication filters and phone and desktop navigation. Only synthetic fixtures were used.

This stage lists PDF, SATB and reference materials. Viewing and playback follow in COR-10. Live private delivery remains blocked under COR-00. No billing, provisioning or deployment. The owner also requested COR-10.

## COR-10

Implementation commit 4f6c48f6685c012e8aa75de664c0df9c13dcfbdf on feat/cor-10-media.

Added lazy PDF.js rendering with pagination and zoom, labeled native playback, permission-aware downloads, quota feedback and cache removal on sign-out or observed suspension. More → Downloads manages saved files.

Local npm run check passed all 55 tests including 28 authenticated phone and desktop checks. The tests exercised online-only restrictions, offline PDF and audio use, removal, low space and revocation. Production npm audit reported zero vulnerabilities. The large PDF chunk is excluded from initial precaching.

Synthetic emulator fixtures only. Offline use requires an already verified open tab. Cold offline launch, live media, Range delivery and immediate offline revocation remain unsupported. No paid services, provisioning or deployment. The owner also requested COR-11.

## COR-11

Implementation commit 9498d75f119f3caaeb293ceb1ffed1efc9b1eaac on feat/cor-11-rehearsals.

Rehearsals shows upcoming and past practices, WAT dates and times, venues and expandable links to published scores. The list uses stable ten-item pages. Linked music is loaded on demand in rehearsal order.

Local npm run check passed all 58 tests including 16 emulator checks and 30 authenticated phone and desktop checks. Covered same-time pagination, period changes, withdrawn music, access rules and navigation into song details. Reviewed the layout at 375px and 1200px.

Only synthetic data was used. Live indexes and quotas remain unverified. No live provisioning, billing or deployment.

## COR-12

Implementation commit 8bde8d2a1520f03158222802c2fa91e3d9e5dafd on feat/cor-12-rehearsal-details.

Open a published rehearsal to see its date, venue, schedule and notes. Open Practice Materials offers a song selector and the existing authorized playback, PDF and download controls. No attendance tracking was added.

Local npm run check passed all 61 tests, including 17 emulator and 32 signed-in phone and desktop checks. Coverage includes draft and suspended access, schedule order, playback and withdrawn plans.

Synthetic data only. The existing local media limitations remain. No billing, deployment or live provisioning. The owner also requested COR-13.

## COR-13

Implementation commit 8330d2f21b50021cb6aa3f15ad92428e5c4e9797 on feat/cor-13-events.

Events shows published dates, WAT times and venues. Type and month filters persist in the URL and apply before pagination. Shared date rows and period controls serve both lists.

Local npm run check passed all 67 tests including nine unit, six public browser, eighteen emulator and thirty-four signed-in browser checks. Tested Lagos month boundaries, equal-time paging, filter resets and suspension.

Synthetic fixtures only. New indexes are declared locally and need verification before any release. No live provisioning, billing or deployment. The owner also requested COR-14.

## COR-14

Implementation commit fcffa7ab9eb6c98685a715c1d4e71c208504fa18 on feat/cor-14-event-details.

Published event pages show the description, programme, venue and linked scores. Event lists retain their filters on return. Performance history links back to the recorded event. Members can download a private iCalendar snapshot without a calendar provider.

Local npm run check passed all 74 tests, including 13 unit, six public browser, 19 emulator and 36 signed-in phone and desktop checks. Also inspected a downloaded calendar file and verified the WAT and UTC times at phone and desktop widths.

Only synthetic data was used. Exports do not sync or receive later cancellations. No live provisioning, billing or deployment.

## COR-15

Implementation commit b28464e2c1eeab978711131c1fcbf946da3084c4 on feat/cor-15-announcements.

Active members can browse released announcements, open a message and page through older posts. Only active administrators can publish or change the single pinned announcement. A local command upgrades due legacy notices.

Local npm run check passed all 78 tests, including 21 emulator and 38 authenticated browser checks. The suite covers publication timing, pinning, administrator role loss, legacy upgrades and pagination.

The release flag is verified at publication time. Production indexes remain unverified. Synthetic fixtures only. No billing, deployment or live provisioning. The owner also requested COR-16.

## COR-16

Implementation commit 8d2c956794e8d105e9dcea787404bc92fcbb4319 on feat/cor-16-notifications.

More → Notifications shows up to five items per enabled category. Members can filter unread updates and manage their private read status. A rescheduled event becomes unread again. Pinning a notice leaves a single inbox entry.

Local checks covered 15 unit tests, six public browser tests, 22 emulator tests and 40 authenticated browser tests. The first run passed 82 of 83. The calendar test now waits for each filter change before paging and passed four repeat runs across phone and desktop. Lint and type checking passed again.

Push remains disabled pending trusted sender verification. The centre refreshes on demand. Synthetic data only. No live provisioning, billing or deployment. The owner also requested COR-17.

## COR-17

Implementation commit e3792c1a2aa3fe71e5dfbec8718355d17681a5fe on feat/cor-17-more.

More groups choir and personal tools. Settings links to existing profile, notification preferences and download controls. Active administrators now open More → Administration to review requests. Opening More alone no longer subscribes to applicant details. Losing the administrator role closes the queue.

Local npm run check passed all 85 tests, including 15 unit, six public browser, 22 emulator and 42 authenticated phone and desktop checks. Both calendar filter runs passed. Verified menu layouts at 320, 375 and 1200 pixels and rebuilt after adjusting the decorative notes. Vite still reports the large PDF viewer chunk.

Synthetic data only. No billing, deployment or live provisioning.

## COR-18

Implementation commit 3f71a680f5076689740e889dac2ba3352dd155a2 on feat/cor-18-settings.

Settings connects profile and notification editing with directory consent, confirmed removal of private downloads and sign-out. Active members can opt in or remove the listing and contact together. Manual clearing leaves the session usable.

Local lint and build passed alongside 15 unit, 23 emulator and 10 targeted phone and desktop tests covering access changes, storage, notifications and sign-out. Synthetic data only. No deployment or billing. The owner also requested COR-19.

## COR-19

Implementation commit c17cc0ed808ce382bf4c2fb5d08f6303a700e73e on feat/cor-19-administration.

Active administrators can review applications, manage other accounts and roles, and draft, publish or revise music and calendar metadata. Administration links to existing member and announcement tools. Suspension removes directory projections. Administrative writes require matching immutable audit entries. Private media and detailed programmes remain unchanged.

Local lint, type checking, build, 15 unit tests and 25 emulator checks passed. Eight of ten targeted browser cases passed initially. The two portal tests passed on rerun after selecting the role field by its accessible combobox name. The tests exercised role changes, drafting, publication, withdrawal, audit history and loss of access.

Only synthetic records were used. No billing, live provisioning or deployment. The owner also requested COR-20.

## COR-20

Implementation commit 14a124635da2117c8a93ac3bbd4ddfd5adde720c on test/cor-20-validation.

Local npm run check passed all 98 tests across 15 unit, six guest, 27 emulator and 50 authenticated Chromium cases. Automated accessibility checks led to corrected notification button names. Cross-device checks covered preference sync, device-local downloads and suspension during offline use. The production dependency audit reported zero known vulnerabilities.

The isolated load run completed 220 sessions across 600 synthetic member records. At 100 concurrent clients the 95th percentile was 13.460 seconds with new clients and 6.886 seconds with reused connections. See docs/COR-20.md for the workload, performance concerns, shell budget and quota risks.

These local results do not verify live capacity. Further performance testing, physical device checks and verified quotas remain necessary before release. No live data, billing or deployment. Awaiting approval before COR-21. COR-21 through COR-23 pending.

## COR-21 — Engineering stabilization in progress

The owner suspended feature work and requested an audit and remediation of COR-00 through COR-20. The [combined draft #22](https://github.com/chukwubuikemokoli963-max/COR-CHOIR-STAR/pull/22) on `fix/cor-21-stabilization` contains all 21 original heads. Their historical failures have not been reclassified. The [engineering audit](COR-21.md) records every job, source findings, verification, quota estimates and proposed integration plan.

GitHub Actions passed [c42cedc](https://github.com/chukwubuikemokoli963-max/COR-CHOIR-STAR/actions/runs/51939270756) and [57de2d6](https://github.com/chukwubuikemokoli963-max/COR-CHOIR-STAR/actions/runs/51940245526). These are separate revisions. Require repeat success on the final candidate and follow the [Definition of Done](DEFINITION_OF_DONE.md). Applying branch protection was blocked by GitHub HTTP 403 on both supported API paths. The [proposed ruleset](COR-21-ruleset.json) is pending administrative application and verification. An independent reviewer and owner approval are required.

No merge, deployment, billing or live member access. The broader registry handover, COR-22 and COR-23 remain pending.

## COR-21 checkpoint

Document local setup, data changes and incident recovery in [handover](HANDOVER.md). Both final Actions attempts on 3d7df48 passed 100 tests. Protection, independent review and owner approval remain open.

## COR-22 checkpoint

Review 21 routes at two widths and fix keyboard focus hidden behind navigation. See [screen comparisons](COR-22.md). Physical-device checks and design sign-off remain pending.

## COR-23 checkpoint

Record the release hold and staged pilot conditions in [release assessment](COR-23.md). No deployment or pilot started. Protection, recovery, live service feasibility, device verification, quota checks and owner approval remain open.

## Firebase deployment preparation

The owner authorized a new free Spark project named `handelchoral`. Authentication blocked creation before availability could be determined. Hosting can be rehearsed independently using [local instructions](DEPLOYMENT.md). No live project, release or billing change was confirmed. The COR-23 technical and review gates remain open.

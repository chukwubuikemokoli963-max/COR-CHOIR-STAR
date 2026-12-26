# COR CHOIR STAR

Mobile-first COR CHOIR app for Chapel of Redemption Choir, UNIZIK Permanent Site. This repository is independent of COR-CHOIR. The welcome page at `/` links to `/register` and `/sign-in`. Sign-in and password recovery use the local emulators. The member shell at `/home` requires active status. Registration and administrator review run against local emulators.

## Local development

Use Node 24, npm and Java 21. Run these commands from the repository root.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run dev
```

Run `npm run build` then `npm run preview` to check the installable app on localhost. The service worker runs in production builds only. It caches public build assets and supports offline navigation on registered routes. Use a fresh browser profile if testing across builds.

## Synthetic tests

- `npm run check` runs lint, unit tests, TypeScript, the PWA build, quota and asset budget checks, Chromium tests and local Auth/Firestore integration tests. CI runs the same sequence. First use downloads the Firestore emulator. Stop any manually running emulators first.
- For manual testing, start `npm run emulators` and run `VITE_USE_EMULATORS=true npm run dev` in a second terminal. The client connects to Auth on loopback port 9099 in this mode only. Firestore on port 8080 enforces the membership rules described in [SECURITY.md](docs/SECURITY.md). Use synthetic data only.
- The demo ID needs no cloud credentials. Regular dev and production builds stay signed out. No server, private media, push or deployment integration is configured.

## Account flows

For a local walkthrough, use the two emulator commands above. Open `/sign-in`, choose **Continue with Google**, and generate a synthetic account in the emulator popup. Choose **Complete registration** to provide a name, SATB voice part and consent. Alternatively, begin at `/register` with a synthetic email and password. An interrupted application can resume after sign-in. Pending accounts stay outside the member area until approval. Use **Sign out** to switch accounts. The password recovery screen requests a Firebase reset email. Only the emulator generates a test link, with no email delivery.

Run `npm run test:rules` with the manual emulators stopped for the full synthetic sign-in tests. The suite creates throwaway accounts and trusted status fixtures, checks password recovery and Google popup handling, and uses separate browser sessions to test registration, duplicate protection, approval, rejection and suspension. It starts and stops its own emulators and Vite server. No test account or privileged writer ships in the app.

An active administrator sees **More → Administration → Membership requests**. The queue shows up to 20 pending applications and refills after each decision. Check the applicant against the roster, then choose **Approve** or **Reject** and confirm. The automated tests seed a synthetic administrator in the emulator only. There is no public administrator signup or automatic first-user promotion.

Read [AGENTS.md](AGENTS.md), the [command registry](docs/PROMPT_REGISTRY.md), [specification](docs/SPECIFICATION.md), [free-tier policy](docs/FREE_TIER_POLICY.md) and [development status](docs/DEVELOPMENT_STATUS.md) before starting another stage.

## Members

In emulator mode, opt into the directory when submitting a choir profile. Once approved, open **More → Members**. Search by the beginning of a full name and combine it with any SATB voice filter. Pages show up to ten members. Select the envelope to show or hide your own email. Active administrators can also request another listed member’s email. Earlier registrations and applicants who leave the optional checkbox unchecked stay unlisted.

## My profile

An active member can open **More → My profile** and edit their name, SATB part and avatar. Choose initials or one of three built-in music icons. Profile changes also update an existing directory listing. They never opt an unlisted member in. Email, role and account status are read-only.

## Home dashboard

With the demo Firestore emulator running, use Node 24 and `npm run dashboard:refresh` to update the shared summary. Run it again after membership or content changes. The utility connects only to the local demo project. It reads aggregate counts and the nearest published future rehearsal, the latest released announcement and optional scripture. It writes one snapshot with a refresh timestamp. There is no live or scheduled refresh job.

The preparation tool expects UTC epoch milliseconds in `startsAt` and `publishedAt`. Rehearsals need a title and venue. Announcements need a title and body. To override the default verse, supply `reference` and `verse` in `dashboard/verse`. Missing totals show as dashes until refresh. Display times use Africa/Lagos.

## Music library

In the local emulator, sign in as an active member and select **Music**. Search by the beginning of a title, optionally choose a category, or use the heart on a score to add it to your private Favorites. Both lists use ten entries per page. Favorites persist across sessions. The download indicator checks only this account on this device. Open a title for practice and download controls.

For a synthetic demo, use a trusted emulator context to add documents under `scores`. Supply `scoreId` (the document ID), `title`, `key` (the trimmed lowercase title), `composer`, `published` (boolean) and `category` (Anthem, Hymn, Gospel, Classical, Contemporary or Other). Keep files, URLs and private fields out of these documents. Refresh the dashboard separately after changing demo content.

## Song details

Select a title in Music to open its detail page. A trusted demo writer can add a matching `songDetails/{scoreId}` document with optional `arranger`, `voicing`, plain-text `lyrics` and a `materials` list. Accepted identifiers are PDF, Soprano, Alto, Tenor, Bass and Reference. Use only synthetic content in development. No public file links are accepted.

To record a performance, include the score ID in the event's `performedScoreIds` array. This is separate from a planned programme. The ten most recent published events with that ID and a past `startsAt` time appear with their titles, dates and venues.

## Practice files in the emulator

On a song page, use View for PDF pages or Listen for a recording. Use the download button to save an allowed file and **More → Downloads** to open or remove it. When the browser goes offline, a previously verified, still-open tab shows Downloads. Keep that tab open. A cold offline launch cannot authenticate. Sign-out clears the account’s cache. If a device reports insufficient space, remove saved files and retry.

The tests use two PDF pages with simple rectangles and a one-second silent WAV. The local fixture format under `scores/{scoreId}/materials/{kind}` is `published` and `offlineAllowed` booleans, Firestore `bytes` and a `contentType` of application/pdf, audio/wav, audio/mpeg or audio/ogg. Keep synthetic fixtures well below the document size limit. Production authentication and private media remain disabled. No Drive or paid storage integration is configured.

## Rehearsal list

Select **Rehearsals** to switch between Upcoming and Past. Dates and times use West Africa Time. Expand Linked music to see the published scores in rehearsal order. Select a title to open the song.

Use trusted synthetic emulator fixtures under `rehearsals/{id}` with a `title`, `venue`, `published` boolean, `startsAt` in UTC epoch milliseconds and optional `scoreIds` array. Use catalog IDs with matching scoreId fields. Refresh the dashboard separately for its cached next rehearsal.

## Rehearsal details

Select a rehearsal title to view the plan. A trusted emulator writer can supply `rehearsalDetails/{id}` for the matching published rehearsal. Optional fields are plain-text `notes` and `schedule`, an array of objects with a `title` and `startsAt` in UTC epoch milliseconds. Times display in West Africa Time.

**Open Practice Materials** loads the published songs referenced by the rehearsal. Choose a song to use its practice controls or follow its title for lyrics and performance history. The panel is available when the rehearsal has linked music.

## Event list

Open **Events** to browse Upcoming or Past, choose an event type and optionally set a month. Clear filters resets both filters within the current period. The URL preserves the selected filters. Dates, times and month boundaries use West Africa Time.

Use trusted synthetic emulator entries under `events/{id}` with `title`, `venue`, `published`, `startsAt` (UTC epoch milliseconds) and `type`. Supported types are Service, Concert, Outreach, Wedding, Meeting and Other. Existing entries without a type appear under All types.

## Event details and calendar export

Open an event title to see the description, programme and repertoire. The event's back link returns to the selected period, month and type. Song titles open the music library detail screen. A recorded performance links from the song back to the event.

Use the matching `eventDetails/{id}` document for optional plain-text `description`, ordered `programme` and `scoreIds`. Programme entries may be plain titles or objects with a title and optional UTC epoch millisecond startsAt. Include optional endsAt on the parent event for a known finish. If scoreIds is absent, the app uses the event's recorded performedScoreIds. Planning a song alone never adds a performance to its history.

**Export calendar file (.ics)** downloads a private event for import in a calendar app. The file includes the event title, start, optional finish, venue and description. Keep it private. The file is a snapshot and does not receive subsequent changes or cancellation notices.

## Announcements

Open **More → Announcements** or **All announcements** on Home. An active administrator can publish a title and message and pin one released announcement at the top of the first page. Pinning another replaces it. The announcement list reads the current board. Home continues to display the most recent announcement as of the last local dashboard refresh.

For pre-COR-15 synthetic records, run `npm run announcements:release` with the local emulator running and no concurrent editing. This sets the release flag only for due, published notices without that flag. Rerun for legacy notices once due. It leaves explicitly held messages alone. A trusted writer must only set released to true once a notice is due. The board requires both published and released flags.

## In-app notifications

Open **More → Notifications** to review up to five recent announcements and the next five rehearsals and events per enabled category. Select a title to open its source and mark it read. The read status button toggles between read and unread. Use **Unread** to focus on new items and **Refresh notifications** to check for changes.

Use **Preferences** to choose categories, then save. Preferences affect the notification centre only. Rescheduled dates appear unread again. The centre is a short list. Use the original pages for the full history. Push notifications remain disabled.

## More menu

Open **More** for choir updates, the member directory and personal tools. **Settings** links to profile editing, notification preferences and saved files. On Settings, **Sign out** appears below the storage controls.

Active administrators can open **More → Administration** to review membership requests, look up members or open the announcements board to publish and pin notices. Leaving Administration closes the membership queue.

## Settings and privacy

Under **More → Settings**, choose **My profile** or **Notification preferences** to edit your account. **List me in Members** publishes your name and voice part to active members. You and active administrators can also see your directory email. Uncheck the box to remove both directory records. Your application and private profile are retained.

**Clear downloads** asks for confirmation before removing all saved practice files for this account on this device. You stay signed in and can download permitted files again. **Sign out** at the bottom of Settings also clears these files.

## Administration

Open **More → Administration** with an active synthetic administrator. The page opens on **Approvals**. **Members** and **Announcements** open the existing directory and publishing board.

- **Members & roles** lists reviewed accounts by role. Check the account ID against the choir roster, especially for unlisted members. Choose **Edit**, review the proposed role and status, and confirm. You cannot edit your own access. Suspension and deactivation remove directory visibility. A reactivated member must opt in again.
- **Music**, **Rehearsals** and **Events** support creating and editing catalogue entries. Check **Published to active members** to release an entry or uncheck it to return to draft. Dates use West Africa Time. This editor manages metadata and visibility. It preserves linked scores, programmes and private media. It cannot upload recordings or alter media permissions.
- **Audit trail** shows the latest administrative actions first. Use the page controls for older records. Use **Refresh** after another administrator makes a change.

The dashboard remains a snapshot. Use the existing emulator refresh command after changing its sources.

## Local validation

Run `npm run check` for the regression suite. The budget check reads the built files and projections from the COR-00 model. After checking out a different commit, rebuild before running `npm run test:budget` separately.

With other emulators stopped, run `npm run test:load` separately on an idle machine. It starts a fresh local Firestore emulator for demo-cor-choir. The script seeds 600 synthetic member records, runs 20 and 100 simultaneous client sessions, then repeats the 100-client session with the same connections. It refuses a non-loopback target or populated test collections. It never clears a database. See [validation results](docs/COR-20.md) for the measured workload, quota assumptions and remaining limits.

# Architecture

The COR-01 shell uses React, TypeScript and Vite. See the [specification](SPECIFICATION.md) and [capacity assessment](COR-00.md) for the planned modules and unresolved infrastructure decisions.

- Register routes, navigation, optional pages, shortcuts and extension components in `src/app/registry.ts`. Flags filter the list consumed by navigation, routing and the offline fallback. Flags control presentation only. Keep modules independent of other modules' internals.
- Expose capabilities through `src/services/contracts.ts` and inject services through ServiceContext. Keep SDK imports in services. An identity never grants membership. Private storage and in-app notifications are emulator-only. Trusted push is deferred. Version future data migrations and test backward compatibility and recovery.
- The dev-only Firebase adapter uses tab-scoped Auth persistence with an in-memory fallback. A single listener watches the current UID’s status document. The session observer drops late events after a user change. The production shell has no live backend and disables credential submission.
- Keep shared styles and components in `src/ui`. Workbox precaches public build output only. Never put private files in public assets. Use the root boundary for startup failures and the route boundary for page render failures.

## Members directory

The More menu links to `/more/members`. The directory service uses server-only reads and a 300 ms delay for name typing. Queries match the start of the stored full name, ignoring case and surrounding whitespace. A voice equality filter combines with the name range. The ordered key and document ID form a stable cursor even when several members share a name. The page keeps prior cursors in memory and fetches only the requested page. A filter change resets pagination. The voice and key composite index is declared in firestore.indexes.json. Emulator tests cannot confirm a live index is ready.

## Dashboard

Active accounts may fetch only the individual `dashboard/home` summary. The dashboard never scans profiles or member listings. A local trusted refresh tool computes the counts from active account status records, published scores and published upcoming events. It selects only display fields for the rehearsal, announcement and scripture. Firestore rules deny client writes. Before live use, a trusted refresh process needs approval and verification of production indexes, quotas and refresh frequency. The emulated job is intentionally separate from the application bundle.

## Music library

The catalog combines a publication filter, optional category equality and a case-insensitive title prefix. The cursor uses the normalized title followed by document ID to handle duplicate titles. The directory and catalog share search and pagination controls. Search waits for 300 ms of idle typing. The composite indexes in firestore.indexes.json still need verification before any live use.

Each page requests up to 11 records including lookahead, then joins up to ten IDs in one bounded query. Browsing the catalog retrieves matching favorite flags. Browsing Favorites pages by score ID and retrieves only still-published metadata. The trusted publisher must set `scoreId` to the document ID. Filtering on this indexed field lets Firestore exclude withdrawn scores without evaluating a direct lookup for each saved document path. An unpublished item can leave a page short or empty. Page navigation stays available. There is no persistent listener. For 100 simultaneous first page loads, budget up to 2,100 returned documents plus rule dependencies, minimum query charges and any applicable index reads. Each favorite toggle changes one document.

The library checks Cache Storage for a PDF or recording saved for this user and score. Blocked storage shows “Status unavailable”. Browsing never requests file bytes from the server.

## Song details

The Music route accepts a single score ID. The details adapter retrieves the published catalog entry and its optional companion document from the server. A missing companion leaves the title and credits usable. Denied requests show a retry option. Performance history reads the events collection using an array membership filter, publication flag and descending start time. A failed events query does not block the score. Only member-visible fields belong on published event documents. Each performance now links to the matching event.

## Media in local development

The loopback emulator supplies small whole-file fixtures on demand. PDF.js loads only on view or save, with its worker code in the same lazy module so already-open tabs can render while disconnected. The PDF chunk is excluded from Workbox installation. Rendering uses a bounded canvas, one page at a time. Labeled native audio controls use a temporary blob URL that is revoked on unmount. Neither player accepts external URLs.

The download adapter uses Cache Storage named `cor-scores-v1-{encodedUid}`. Keys are `/offline/scores/{encodedScoreId}` for PDF and the same path with a kind suffix for recordings. The cache entry holds its own display metadata. The app checks the available quota when reported and handles a failed cache write. Workbox does not serve these keys. Opening from Downloads while online requests current permission and content again. These emulator reads deliberately do not implement streaming. The live bandwidth, Range, CORS, file access and identity requirements in COR-00 remain unresolved.

## Rehearsal list

Upcoming includes the current instant. Past uses a strict earlier-than comparison. The client fixes the cutoff at mount or period change so that it does not drift between pages. Reload for a new cutoff. The cursor uses the start time and document ID in the same direction. Ascending and descending composite indexes are declared locally and require live verification. Display dates use Africa/Lagos.

The list requests up to eleven documents for each ten rows. Expanding Linked music queries up to ten score IDs per page using the catalog's publication and scoreId index. The adapter restores rehearsal order and skips missing, duplicate and unpublished scores. Collapsed rows do not request music. A hundred members each viewing one page and expanding one row could return up to 2,100 documents before rule dependencies or retries.

## Rehearsal details

The detail route retrieves the published rehearsal and its optional plan in parallel. Schedule entries sort by start time. A missing plan still permits access to linked scores. Expanding practice materials resolves ten score IDs at a time and loads the selected song using the existing song and media adapters. Closing the panel unmounts the player and viewer. The list and detail routes use the same rehearsal navigation item.

## Events

Events and rehearsals share period buttons, date stamps and venue rows. Event URLs store non-sensitive filter values only. Each filter change resets the timestamp cutoff and cursor. Calendar months start at 00:00 WAT and end at the start of the next month. Upcoming includes the cutoff instant. Past excludes it. An empty interval requires no Firestore request.

Published event queries combine an optional type equality with a start-time range. The cursor orders by start time and ID. Each page shows nine rows with a tenth document for lookahead under the existing event rule. A hundred first-page requests can return up to 1,000 documents before rule lookups, index charges or retries. The new composite indexes need verification before live use.

## Event details

The Events route fetches one published event and its optional matching details document. Missing optional fields have empty states. Rehearsals and events share the lookup of up to ten published scores at a time, preserving the supplied order. Only performedScoreIds drives song performance history.

The client builds a UTF-8 iCalendar file with a stable UID derived from the event ID, UTC timestamps, CRLF separators, escaped text and lines folded at 75 octets. Calendar export omits DTEND when a later finish is unavailable. The export link uses a temporary blob URL revoked on unmount. No calendar provider, third-party API or background job is involved.

## Announcements

The existing announcements collection retains millisecond publication times and adds a release flag and composite index. A separate optional announcementBoard/pin document references a single announcement ID, so no pin fields are needed on old messages. The first page shows the pin separately. The chronological cursor uses publication time and document ID. Eleven rows allow for nine regular items, a possible duplicate of the pin and lookahead. Later pages also skip the pinned ID. Each page reads the pin pointer. An older pin can require one extra detail read on page one. The board does not start a listener.

## Notification centre

The in-app centre reads the active member’s preference document and queries each enabled source directly, with a five-item limit. The announcement query ignores pin order to avoid a second copy. The schedule queries use upcoming publication-filtered dates. No global message copies, polling, new listeners or push tokens are needed. Opening or refreshing rebuilds the list. Each source type and document ID has one current row. Receipt IDs also include the publication or start time. This keeps reads stable across title changes and resets them on rescheduling.

The adapter joins up to fifteen IDs against the member’s receipts in a single query. With all sources enabled, one open returns up to 31 documents plus rule lookups, minimum query charges and possible index reads. A hundred opens could return 3,100 documents. Measure actual use in a future pilot, including storage retention for older receipts. Each read toggle or preferences save writes one document.

## More menu

The route registry includes `/more/settings` and `/more/administration`. Opening More or Settings renders links from the available services without loading member records, an inbox count or pending applications. The notification preferences link opens `/more/notifications?preferences=1`. Saving or closing the panel removes the query parameter.

The administration route mounts the review queue only for an active administrator with a registration service. Role loss unmounts the queue, detaches its listener and redirects an active member to More. Inactive accounts follow the shared session redirects. Firestore rules independently enforce access to registrations, contacts and announcement changes. These links reuse existing operations and grant no new permissions.

## Administration

Management pages load on demand, nine rows and one lookahead per query. A roster page joins up to nine directory names. Other sections do not subscribe to the application queue. Cursors use the last visible Firestore snapshot. Audit ordering uses the server timestamp. Server transactions compare the prior audit ID for stale edits and preserve unrelated fields on catalogue records.

Include one additional audit write for each administrative mutation, plus rule lookups and transaction retries in pilot estimates. A listed approval costs six document writes. Suspension can add two directory deletes. The member and administrator areas share the same collections, announcements board and approval service.

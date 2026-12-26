# COR-22 visual and accessibility review

The original mobile montage gives composition and color guidance. The reference contains no desktop frames. The small labels cannot support exact text or pixel comparisons. This assessment uses the supplied choir identity and the approved v1 scope. It excludes attendance, finance, payments and AI. The emulator warning is deliberate.

## Method and results

At 3d7df48, a temporary Playwright capture harness used the local Auth and Firestore emulators with synthetic membership, dashboard, directories, repertoire, rehearsal, event and notice records. It traversed the 21 route templates in the registry, including pending and active administrator states. I inspected full-page Chromium captures at 375 × 812 and 1280 × 800. Each of the 42 samples had zero excess horizontal document width and zero axe violations under wcag2a, wcag2aa, wcag21a and wcag21aa. These results describe one state per route. The persistent keyboard and accessibility suite remains in tests/shell.auth.spec.ts.

| Route | Phone comparison with the supplied reference | Desktop observation |
| --- | --- | --- |
| Welcome | Centered brand, ivory background, gold music decoration and primary action. Official black-backed COR image replaces the sample identity. | Full logo centered with staff spanning edges. |
| Sign in | Serif title, labeled inputs, recovery and Google action. Session policy omits persistent sign-in. | Compact centered card. |
| Reset password | No dedicated frame. Reuses the entry form and back link. | Single-field card. |
| Register | No dedicated frame. Account step and choir profile progress shown. | Form stays narrow. |
| Account status | No dedicated frame. Pending explanation and sign-out only. | Centered panel without private navigation. |
| Home | Burgundy rehearsal, three counters, shortcuts, notice and scripture. Choir name replaces personalized photograph header. | Top navigation and paired lower cards. |
| Music | Search, category and favorites. Note symbols replace cover art. | Search and filter share a row. |
| Song details | Burgundy title, lyrics, material controls and history. No portrait artwork. | Lyrics and materials side by side. |
| Rehearsals | Schedule list uses reference date tiles and segmented periods. | Centered list with date and venue. |
| Rehearsal details | Schedule, practice controls and notes. Attendance excluded. | Separate schedule and notes panels. |
| Events | Date tiles and periods plus explicit type and month filters. | Paired filters and wider cards. |
| Event details | No dedicated frame. Programme and calendar action follow rehearsal styling. | Banner above stacked detail panels. |
| More | Five approved destinations in bottom navigation. Choir and personal groups replace unrelated sample modules. | Two columns and top navigation. |
| Members | Voice tabs, prefix search and initials preserve privacy. No phone-number list. | Wide rows, contact action and cursor controls. |
| My profile | Initials and approved account fields replace portrait and extra personal information. Long test email wraps. | Centered definition list. |
| Settings | Grouped profile, notification, privacy, offline and session controls. | Single column and separated session action. |
| Notifications | No dedicated frame. Topic groups, unread marks and preferences. | Bounded inbox and toolbar. |
| Announcements | Reference notice content becomes a board with administrator publication control. | Centered post list. |
| Announcement detail | Serif heading, date, body and authorized pin action. | Reading panel with pin below. |
| Administration | No dedicated frame. Approvals and role tools are restricted. | Three-column tool selector. |
| Downloads | No dedicated frame. Session warning and empty state. | Wide empty-state panel. |

The official JPEG is unchanged since COR-02. Its SHA-256 is `f882919091d23bb75d25864e823dadef037deee0f5e057f9767db5b16945793b`. The existing palette, heading and body fonts remain in place. Separate launcher icons remain provisional. No desktop fidelity claim is made.

Before approval, check physical devices, screen readers, zoom, virtual keyboards, long translated content, PDF alternatives, nested admin editors and errors. Synthetic route coverage does not establish full WCAG compliance.

## Regression found and fixed

Keyboard traversal exposed a focus visibility problem outside the static scans. The bottom of a focused dashboard link extended 65.16 CSS pixels behind the phone navigation and 0.44 pixels beyond the desktop viewport. The page had bottom padding, but browser focus scrolling did not account for the fixed bar. App.tsx now scrolls the keyboard-focused descendant to the nearest visible position. Shared CSS reserves space for the outline, fixed bar and safe area. No branding or layout changes were needed.

The home test in tests/shell.auth.spec.ts now tabs through every main link, asserts focus order and measures each bottom edge against the fixed navigation or viewport. Both projects failed before the change and both passed afterward, with lint and TypeScript checks also passing. Reproduce within the isolated authenticated suite using `npm run test:rules`.

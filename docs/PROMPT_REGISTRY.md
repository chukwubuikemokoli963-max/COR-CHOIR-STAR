# Development commands
Read SPECIFICATION.md and DEVELOPMENT_STATUS.md first. For every stage preserve existing behavior, use shared components and services, enforce server-side authorization, run available tests, report actual results and blockers, update status and changelog, and stop for approval. Never create another repo or Firebase project without approval.
- COR-00: Assess free-tier feasibility: Firebase Auth, Firestore, Hosting, FCM, Drive and Apps Script quotas, private media streaming/range requests, browser CORS, token verification, background jobs, 500+ accounts and 100 concurrent users. Estimate daily reads/writes and peak bandwidth. Compare alternatives where blocked. No code or provisioning.
- COR-01: Scaffold React/TypeScript/Vite PWA, design tokens, app shell, module registry, feature flags, typed service interfaces, auth adapter, routing, error boundaries, emulator and CI setup.
- COR-02: Welcome screen with official logo, choir name, elegant reference styling, sign-in and registration navigation.
- COR-03: Email/password and Google sign-in, password reset, accessible validation, safe session handling, status-aware routing.
- COR-04: Registration, pending approval, duplicate protection, profile fields, privacy consent, admin approval and rejection.
- COR-05: Searchable paginated members directory, voice-part filters, permission-aware contact visibility.
- COR-06: Member profile, avatar, voice part, role and account status, authorized edits.
- COR-07: Home dashboard: active members, scores, upcoming events, shortcuts, next rehearsal, announcement and scripture. Cache aggregate counts.
- COR-08: Music library with search, categories, favorites, download status and pagination.
- COR-09: Song details with metadata, lyrics, PDF score, SATB and reference recordings, event-linked performance history.
- COR-10: PDF.js viewer, accessible audio player, offline authorized downloads, quota handling and cache purge on sign-out.
- COR-11: Rehearsals listing, upcoming/past, date and location, linked music.
- COR-12: Rehearsal details, schedule, notes and Open Practice Materials action; no attendance.
- COR-13: Events list with upcoming/past, filters, dates and venue.
- COR-14: Event details, description, programme, linked repertoire and calendar export.
- COR-15: Announcements list/detail, publish permissions, pinning and pagination.
- COR-16: Notification centre, read state, preferences, deduplication; push only after trusted sender feasibility verified.
- COR-17: More menu with members, announcements, settings, notifications and authorized administration.
- COR-18: Settings for profile, privacy, notifications, offline cache and sign-out.
- COR-19: Responsive admin portal for approvals, roles, members, music, rehearsals, events and announcements; audit trail and secure mutations.
- COR-20: Security, quota and performance tests, emulator rules tests, load simulation, accessibility, offline and cross-device checks.
- COR-21: Document architecture, setup, migrations, maintenance, recovery, quotas and handover.
- COR-22: Compare each screen with original references at mobile and desktop widths; report differences, fix regressions, verify accessibility.
- COR-23: Release readiness and staged rollout 20 then 100 then 500; deploy only after explicit approval, verified quotas and recovery plan.
Additional commands: COR-NEXT (first incomplete stage), COR-STATUS (read status), COR-CHECK (verify checkpoint), COR-AUDIT (comprehensive review), COR-FIX (scoped remediation), COR-BACKUP (verify recovery), COR-ROLLBACK (inspect options; approval required to execute), COR-UPDATE (propose independent module), COR-REGISTRY (show commands).
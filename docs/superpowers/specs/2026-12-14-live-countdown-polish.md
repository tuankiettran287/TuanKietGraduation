# Continue invitation polish and live countdown

User asks to continue the no-3D invitation work, then explicitly requests the pictured countdown to stream/live-update. Treat the latter as priority steering of the active task.

- Preserve current v5 layout, real portrait, ceremony facts, personalized invitations/exports and local RSVP. No 3D or public deployment.
- Add visible seconds and tick every second, deriving each display from actual current time against `2026-12-20T09:30:00+07:00`. Recompute on returning to tab/pageshow, clamp at start, and keep four units readable on narrow mobile and the ceremony ribbon. Do not announce updates every second to screen readers. A client timer is sufficient; no streaming server dependency.
- Apply only additional mobile/composer/RSVP improvements supported by actual rendered review. Previous v5 tests and acceptance passed; avoid an unrequested wholesale redesign.

## Ownership

- Antigravity implementation: task_88d0a78f5017 / ctx_2c26af9efaed; owns product UI and relevant tests.
- Independent Antigravity reviewer: task_f7d077075d84 / ctx_e73532a93fd6; owns only `.qa/polish-v6/review-*`.
- Codex coordinates, routes findings and reviews final renders. Both workers are visible and the implementation terminal is selected.

## Acceptance

- [x] Live seconds visibly tick, preserve fixed ceremony instant and handle returning to the tab and zero boundary. Implementer controlled checks and25 tests pass; root directly observed ticking.
- [x] Four units fit mobile and laptop; no flashing animation, reduced-motion still updates text each second. Actual renders inspected.
- [x] Bounded mobile/dialog/form/export fixes implemented and reviewed in screenshots;320px masthead follow-up fixed with non-overlap verified.
- [x] 25 tests/build passed and independent final acceptance on frozen assets completed.
- [x] Local page/API200, exact build hash verified, real RSVP data untouched, workers settled/released and reclaimable list empty.

## Evidence-based continuation scope

Both workers identified mobile dialog close/actions scrolling away and weak form focus/error feedback. Independent review additionally found a 320px masthead overlap, feedback hidden behind native-dialog top layer, and preview autofocus scrolling past its header. Implementer found truncated long recipient/body exports. These are bounded fixes alongside the explicit live countdown priority; decorative changes and another redesign are out of scope.

## Live implementation checkpoint

Coordinator directly observed localhost countdown at1024px showing seconds46→45→44 across1.1-second samples, with no horizontal document overflow. Screenshot: `.qa/polish-v6/coordinator-countdown-draft.png`. Source now derives seconds from current time and re-syncs on visibility/pageshow. Controlled boundary/resync tests and final frozen-build acceptance remain pending.

Core implementation settled successfully (msg_057a78f11d75):25 tests/build and browser checks pass, including normal/reduced-motion ticking and exact-zero/subsecond cases; new modal and long-card renders inspected by coordinator. Independent reviewer still observed320px masthead overlap, so same Antigravity terminal immediately reused for minimal CSS-only fix task_c78408cc1b8e / ctx_2aa3748d28db. Final acceptance waits for that rebuilt/frozen asset set; no broad retest requested for the CSS change.

Header fix settled successfully (msg_3deab1037e14), inspected and terminal released. Final frozen build19:54:42 has index.html SHA prefix `dd7210519ddad8ec`, CSS `index-C_am9D_U.css`, JS `index-DsF8mtuS.js`. Independent final QA authorized on this asset set. Coordinator opened localhost5173/#ceremony and confirmed page/API200, matching dist hash, and no real RSVP data created.

## Final independent acceptance

Accepted msg_a16c4aedda13 from review task_f7d077075d84 / ctx_e73532a93fd6. Exact frozen hashes stayed unchanged throughout review. Live seconds ticked in normal/reduced-motion modes, visibility/pageshow caught up immediately, zero boundary clamped, four units fit320/360/390/1024 without width shift. Header/dialog/export/changed RSVP fixes passed visual and functional checks with zero console errors. Evidence: `.qa/polish-v6/review-report.md` and `review-final.json`. Reviewer cleaned owned temporary resources and was released; no material defects remain. Local server stays running.

# Graduation invitation redesign — remove 3D

User explicitly rejects all 3D and asks for a prettier UI with rearranged components. Earlier authorization delegates design choices to Codex and product implementation to Antigravity. No new confirmation gate applies.

## Direction

Replace the bordered folio/full-body-plate composition with a lighter personal invitation: an unboxed greeting/name and closer real portrait, a concise ceremony strip, balanced venue/map area, short personal note and clear RSVP. Keep restrained academic orange, strong ink typography and readable Vietnamese body text. Avoid repeated panels, heavy frames and toolbars.

Preserve original identity photograph, confirmed ceremony information, personalized links and formal/friends/family card templates, PNG/SVG/ICS, Maps and real local RSVP with guest isolation. Remove all 3D buttons, dialogs, runtime imports, downloads, dead styles and active dependencies. Preserve old uncommitted model assets reversibly in an ignored archive rather than destroying prior work.

## Implementation and acceptance

1. Antigravity implementation: task_50acc2670d5b / ctx_138843b4c4c5. Owns UI, dependency cleanup, relevant tests and product docs; server/data out of scope.
2. Independent Antigravity review: task_049066278261 / ctx_c98c3a42dadf. Owns only `.qa/redesign-v5/review-*`. Initial critique runs in parallel; final acceptance waits for a frozen current build.
3. Codex coordinates, inspects real desktop/mobile renders and routes fixes. No product implementation by coordinator.

- [x] Remove active 3D feature and dependencies; historical source/assets archived reversibly under ignored `.qa/archive-3d-v5`.
- [x] Render visibly different layout at 1440, 1024 and 390; coordinator inspected actual desktop/mobile/full-page images.
- [x] Verify personalized long text, composer PNG/SVG/ICS exports, live map pin and isolated RSVP success/update/retry.
- [x] Run remaining tests (24/24 pass) and build; product files frozen.
- [x] Independently inspect final desktop/laptop/mobile renders, all four responsive fixes and absence of 3D in active source/dependencies/bundle/network.
- [x] Keep localhost5173 running; page/API both200, real data untouched; both workers released and reclaimable list empty.

## Review checkpoint

Initial implementation reports 24 tests/build and interactive checks passing. Independent review accepts the overall visual direction but requires four bounded fixes before final freeze: desktop key-facts visibility, 1024px RSVP control width, mobile manual-links order, and a visible loading state for the lazy map. These were routed to the implementation owner; final QA must wait for updated READY.

## Final delivery

All four fixes applied and independently accepted. Product task settled successfully (msg_8de5ab38ca80); independent review settled successfully (msg_08664e7c3738). Evidence: `.qa/redesign-v5/review-report.md`, rendered screenshots and isolated interaction results. Frozen `dist/index.html` SHA-256 prefix `adde614da03483c3` matches the independently reviewed build; coordinator rechecked it at handoff. Local page and API remain live, with no QA records in real `.data`. Both worker terminals released, inbox acknowledged, no reclaimable workers remain.

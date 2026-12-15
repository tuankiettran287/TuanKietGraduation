# Invitation-first graduation redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a polished recipient-first graduation invitation with a genuine portrait hero, clear component hierarchy and a separately reviewed better 3D experience.

**Architecture:** Keep Vite vanilla modules, the working Node RSVP server, existing personalized links and exporters. Move the viewer out of the hero and lazy-load it on an explicit open action. Replace the rejected procedural character using a licensed anatomical mesh/photo-texturing or an actually connected image-to-3D workflow, with an independent visual gate.

**Tech Stack:** Vite 7, vanilla JavaScript/CSS, Three.js, Node HTTP/fs, Playwright/system Chrome for review.

**Spec:** `docs/superpowers/specs/2026-12-14-invitation-first-design.md`

## Global Constraints

- User delegates approach choice and implementation; continue without another confirmation round.
- Product implementation belongs to Antigravity Orca workers; Codex coordinates and reviews.
- Keep localhost5173 running, preserve all RSVP data, ceremony information and personalization behavior.
- The hero uses the real portrait; no fake 3D label on raster imagery; no rejected model in the first screen.
- No public deployment, paid API purchase, email or chat sends.

## Review Focus

- Long Vietnamese guest names and 500-character custom messages wrap without losing hierarchy.
- Fresh guest B must not inherit guest A's UUID, draft or saved result.
- Failure/cancellation of API, clipboard or native share must not fabricate success.
- No-WebGL/reduced-motion/mobile devices still receive the complete invitation and working RSVP.
- Visual polish is assessed with rendered images and the original portrait, not just passing tests or numerical body proportions.

### Task 1: Asset and design feasibility review

**Files:** Read spec, plan, existing UI/model; create only reviewer findings under `.qa/invitation-v4/`.

**Interfaces:** Consumes spec and existing `mountGraduateScene(container,{reducedMotion})` contract; produces concise feasibility questions/rulings and implementable asset recommendation.

- [x] Check whether the spec requires an unavailable service or changes an existing working interface.
- [x] Identify only material design/asset ambiguities; settle minor implementation choices without asking the user again.
- [x] Return findings before final product integration; UI hierarchy work proceeded independently under coordinator ruling.

### Task 2: Invitation-first layout and guest flow

**Files:** Modify `index.html`, `src/style.css`, `src/main.js`, focused UI modules if needed; UI tests, README and PLAN. Do not change model files or server API.

**Interfaces:** Consumes `invitation` config and existing template/RSVP helpers. Preserves DOM IDs needed by current handlers, or updates all references together. Produces a secondary collapsed viewer trigger and container compatible with existing `mountGraduateScene`.

- [x] Record a screenshot baseline, then replace hero composition with portrait + addressed invitation + date band.
- [x] Give hero portrait the original `/images/graduate.jpg`, with descriptive alt text. Generated cutout rejected by final identity ruling.
- [x] Move the 3D container and controls to an explicitly opened secondary experience, with viewport-aware fit and accessible close/focus restoration.
- [x] Keep Maps, personal composer, PNG/SVG/ICS downloads and RSVP behavior; remove redundant content/controls and update all component spacing and type rules.
- [x] Add focused checks asserting no 3D initialization before open, portrait/recipient visible on mobile, long-name wrapping, and fallback behavior.
- [x] Run existing tests and production build. Render desktop/laptop/mobile and inspect the personal composer and recipient view before reporting ready.

### Task 3: Replace the rejected character asset

**Final feasibility ruling:** Build an anatomical photo-textured portrait bust (head/shoulders, cap and hood), not a forced crossed-arm full body. Preserve the original hero portrait. This explicit ruling supersedes earlier full-body references in the candidate checklist below. Add lightweight `src/figure-settings.js` with `FIGURE_MODEL_URL` and `FIGURE_MODEL_LABEL` as specified in the design; no Three imports there. Load the same GLB in runtime and download paths, asynchronously.

**Files:** Own `src/figure.js`, `src/figure/*`, model scripts, new `public/models/graduate-v3.glb`, model attribution and model-only tests/artifacts. No UI shell/server edits.

**Interfaces:** Preserve `mountGraduateScene(container,{reducedMotion}) => {reset,celebrate,downloadModel,dispose,setView?,toggleRotate?}` and ready/fallback events. UI must not need a specific asset internals layout.

- [x] Establish a genuinely different source pipeline using verified MakeHuman CC0 mesh/texture assets; no paid service or credentials used.
- [x] Render a candidate using anatomical topology and direct original-photo UV projection; no image billboard or raster inpainting.
- [x] Inspect front and three-quarter bust closeups against the source photo; correct observed face, hair/cap, chin UV, neck and hood defects.
- [x] Export `/models/graduate-v3.glb`; verify structure, embedded textures, loader round trip, rotation, fit, disposal and matching runtime/download bytes.
- [x] Deliver screenshots/provenance and pass coordinator plus independent visual review before runtime acceptance. Clearly label the artistic half-body approximation.

### Task 4: Independent acceptance and localhost delivery

**Files:** QA-only `.qa/invitation-v4/` scripts/screenshots/report. No product edits; route fixes to their owners.

**Interfaces:** Uses current dist with `createProductionServer({dataDir:temporaryDir,distDir})` on an isolated port for real writes; leaves live5173 and `.data` untouched.

- [x] Run UI acceptance independently, then model acceptance after candidate/runtime readiness and a current build.
- [x] Verify first-screen visual hierarchy at 1440/1024/390, long recipient names, visible map/pin, API success/update/fail-retry, guest isolation, template PNG and personalized links.
- [x] Verify lazy 3D, improved artistic bust, rotation, identical valid textured GLB download, no-WebGL/reduced-motion/fetch-failure fallbacks and delayed-load cancellation.
- [x] Inspect exported/rendered artifacts visually; 35 unique acceptance checks pass. Coordinator reconfirms affected Escape/reopen cases on the final rebuilt chunks. Temporary servers/browsers stopped; worker deliveries settled and terminals released.
- [x] Coordinator opens http://localhost:5173, confirms page200 and APIhealth, and leaves the local server running. See progress ledger for exact evidence and honest scope.

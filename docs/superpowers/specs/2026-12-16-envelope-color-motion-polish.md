# Envelope color and motion refinement

User accepts the opening-envelope concept and requests better colors and smoother motion. Keep the accepted structure, portrait, personalization and existing functions. Antigravity implements; Codex coordinates, visually reviews and publishes via the existing GitHub/Vercel connection.

## Visual direction

Replace hard saturated orange/flat black with restrained warm copper, champagne gold and warm ink. A possible family: dark cocoa/ink #191514, raised #26201D, ivory text #F5EEE5, copper #C87943/#D9915E, champagne #E7C898. Choose actual contrast-safe values. Envelope folds should resemble warm satin paper with subtle lighting, softer shading and fine champagne trim; use dark warm ink on the light envelope. Remove loud orange button glow/double decorative outlines (retain accessible focus ring). Use consistent color tokens for all folds, SVG trim, seal, CTAs, countdown, programme, map/dialog and template variants, rather than leaving hard-coded neon-orange pieces. Keep a warm FPT cue and the existing portrait. Do not restore the rejected cream/serif full-page design.

## Motion direction

The main current defect is the reveal handoff: the envelope fades while the underlying invitation stays invisible, then the page appears abruptly at timer completion. Coordinate flap lift, emerging card, cover fade and invitation fade/translation as one gentle sequence. Reveal the underlying page visually during the final part while keeping it inert/aria-hidden until completion. Avoid abrupt flap z-index swaps, hover/animation transform conflicts, unnecessary blur/filter animation and full-screen layout animations. Use transform/opacity and consistent easing/timing. Keep keyboard/focus, cancellation, repeat/reopen, instant scroll reset and reduced-motion fixes. A longer timer alone does not make movement smoother. Reuse the current ~1000ms total if practical; any duration changes must keep CSS and JS synchronized and verify actual completion.

## Ownership and constraints

Implementation worker owns src/style.css, src/ui/envelope.js and minimal index.html/main.js changes only if needed for theme metadata or clean motion hooks. No dependencies, image edits, backend/data/config changes, new features, RSVP/3D/composer or restored timing warning. Preserve all confirmed dates/venue/calendar targets, long/full recipient layout and XSS safety. Do not commit/push in worker.

## Acceptance

Save concise evidence under .qa/envelope-polish-v13/. Inspect closed, intermediate frames and opened desktop/mobile, including 320 width and long name. Measure actual frame handoff: underlying invitation visible before cover fully disappears, no blank interval/pop, and focus/inert only released at completion. Verify repeated open/reopen and reduced motion with current controller and real CSS. Run existing invitation tests/build after final changes, reuse .qa/bold-fpt-v12/coordinator-recheck.mjs for envelope regressions (copy/update output paths to v13; do not overwrite prior evidence). No new font/color-pinning tests or unrelated broad reruns. Coordinator inspects actual previews and final browser evidence, then pushes and verifies Vercel.

## Accepted result

Antigravity implemented champagne satin-paper folds, warm copper accents and warm cocoa surfaces across the existing layout. Shared duration hooks synchronize the 1000ms flap/card/cover sequence with the underlying page reveal; the page stays inert until completion and no longer restarts its entrance animation afterwards. Existing long-name, keyboard, reduced-motion and scroll-reset behavior is preserved. Metadata/SVG trim colors and README were updated to match.

The worker's 12 invitation tests, production build and browser checks passed (`.qa/envelope-polish-v13/report.md`). Coordinator visually inspected the desktop/mobile closed, intermediate and opened screenshots, then independently accepted the frozen build: 11 envelope regressions passed (`coordinator-recheck-results.json`), and per-frame measurement at 1440/390 found 39 visible crossfade frames, no blank interval, underlay inert during blending and heading focus after completion (`coordinator-motion-results.json`). All supervised worker resources were released. Result accepted for the previously authorized GitHub/Vercel update.

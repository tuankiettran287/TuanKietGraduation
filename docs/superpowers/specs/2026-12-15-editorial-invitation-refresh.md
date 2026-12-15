# Graduation invitation editorial refresh

User request: remove the highlighted “Lưu ý khung giờ” notice, research graduation invitations and invitation websites, redesign the page, then push to the existing GitHub repository for Vercel redeployment. No approval gate remains.

## Direction

A personal printed invitation translated into a website: warm ivory paper, restrained FPT orange and muted gold rules, large Vietnamese serif display typography, generous whitespace, a meaningful portrait beside the greeting, a compact date/time/location line, and understated interactive controls. Remove the dashboard-like nested panels, neon gradients, grid stage, repeated warning-like metadata and excessive uppercase labels. Keep the existing orange FPT portrait unchanged.

Research viewed through web search and image search:

- https://www.zazzle.com/boho_terracotta_arch_photo_graduation_invitation-256858993837534567 — terracotta/cream, portrait frame, personal name hierarchy.
- https://www.zazzle.com/modern_class_of_2026_orange_graduation_party_vellum_invitations-256045882563161985 — orange ink, large year, restrained photo and invitation typography.
- https://www.etsy.com/listing/4475644378/2026-graduation-party-invitation-website — responsive cream invitation website with typographic hierarchy.
- https://www.paynelia.com/en/graduation-invitations/ — photo, personal salutation, date and venue as the invitation essentials.
- Original heejoon-graduation-2026.vercel.app reference could not be fetched by web tool; do not claim to have inspected it this turn.

Use design principles only; no external template assets or code copied. No envelope gate, autoplay, RSVP or composer.

## Scope and invariants

- Antigravity owns implementation: index.html, src/style.css, src/main.js if needed, directly related UI modules and necessary existing test updates. Coordinator owns this brief, review and Git push. Independent QA writes only .qa/editorial-v11/ artifacts.
- Remove .official-ceremony-note / “Lưu ý khung giờ” block and orphan CSS; do not replace it with another disclaimer box.
- Redesign all four sections and ordinary share dialog coherently. Invitation first, programme second, venue/map third, personal note/footer last. Reduce duplicate details; official programme retains correct time slots.
- Preserve name Trần Tuấn Kiệt, FPT Quy Nhơn, AI major, 20/12/2026, personal appointment 09:30–11:30 GMT+7, official ceremony 08:00–11:30, venue and exact address.
- Keep programme 06:30–07:30 / 08:00–09:20 / 09:20–11:20 / 11:20–11:30, countdown including seconds, embedded map and fallback, ICS and Google calendar, sharing/copy, safe incoming personalization. Preserve all existing JS-dependent IDs unless updating consumers correctly.
- Do not restore composer, RSVP, figures, backend calls or image exports. No edits to originals, public/images assets, outputs, .data, API/server/storage, dependencies or deployment settings unless a real defect demands it and is reported.
- Portrait is public/images/graduate-hero-v5-sash-layout.jpg. Preserve recognizable cap, face, sash and diploma in desktop/mobile crop; mobile portrait must remain a meaningful image, not a tiny avatar.
- No horizontal overflow at 1440/1024/390/320 widths; accessible contrast, focus indicators, keyboard and reduced motion, readable Vietnamese accents.
- Do not commit or push in workers. Coordinator pushes after acceptance.

## Acceptance

Distinct before/after visual change, complete removal of requested notice, npm test and npm run build pass, real Chromium browser checks at desktop and mobile widths, no page errors or broken fragment links, ticking countdown, valid ICS dates, Google calendar URL, map, copy/share dialog and personalization/XSS smoke. Save screenshots and factual report under .qa/editorial-v11/. Independent review must inspect actual screenshots before accepting. No cloud changes beyond authorized final Git push.

## Implementation and review record

- Antigravity completed the redesign of all four sections, navigation, footer and sharing dialog. The notice and unused technology-stage styling were removed; the existing portrait and event configuration were preserved.
- An independent reference task inspected Greenvelope Graduate Waves and Editorial Collage, Greetings Island Minimalist Cream, and invitation website previews. Research and source images are saved locally in `.qa/editorial-v11/design-review.md` and `references/`; no external template assets were copied into the website.
- Coordinator visual review requested earlier mobile date/time and correction of map rendering. Antigravity moved the single event summary before the portrait on mobile, fixed stable iframe geometry and below-fold loading/timeout behavior, retained an offline fallback, and removed the redundant calendar footnote for the confirmed end time. Navigation touch targets are at least 44px; date/countdown digits use lining tabular numerals.
- Final implementation evidence: `.qa/editorial-v11/implementation-followup-report.md`, `followup-qa-results.json` and screenshots. All 26 existing tests and the production build passed. Coordinator inspected the corrected mobile and map screenshots and the source diff.
- README and deployment guide were updated to describe the resulting paper invitation design and existing GitHub-to-Vercel connection. Independent final browser verification is required before the authorized push.
- Independent final verdict: **ACCEPTED**, `.qa/editorial-v11/review-report.md`. Frozen build hashes matched; 1440/1024/390/320 layouts, real map tile coverage, offline fallback, both ICS downloads, Google Calendar, sharing/copy/keyboard, countdown seconds and safe personalization passed. No browser errors, horizontal overflow, broken fragment links or removed UI returned. Coordinator accepted the evidence for the authorized GitHub push.

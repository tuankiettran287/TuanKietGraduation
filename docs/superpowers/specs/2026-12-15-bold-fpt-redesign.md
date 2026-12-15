# Bold FPT graduation invitation redesign

The user rejected the deployed cream editorial design as ugly and explicitly requests a complete redesign, then chose an animated opening envelope. Prior authorization to use Antigravity, coordinate agents, and push to GitHub for Vercel updates remains applicable. Proceed without a confirmation gate.

## Explicit user choice — overrides initial poster-first entrance

User chose **“Thiệp mở phong bì, có chuyển động”**. Build the experience around a beautiful orange FPT envelope opening into the invitation. The cover should display an elegant folded envelope with believable fold geometry and shadows, the personalized recipient, and a clear native button to open. A tap/click/keyboard activation lifts the flap and brings out the card, then transitions into the invitation in a controlled 0.8–1.2 second sequence. The resulting invitation retains bold warm orange/dark art direction and a prominent graduate portrait. An optional small return-to-envelope control is appropriate.

Use CSS transforms/opacity and light vanilla JS; no animation library or autoplay audio. Progressive enhancement: without JS, the underlying invitation remains usable. With the cover open, move focus to the invitation heading; unopened content must not be keyboard reachable. Respect reduced motion with immediate/short-fade reveal. User-provided recipient stays textContent only. Date, countdown, map, calendar, sharing, mobile layout and all previous removals remain requirements. The envelope and both closed/open states must be inspected on desktop/mobile, including repeated opening and keyboard use. This explicit choice was sent to the implementation agent before preview delivery.

## Art direction

Use a bold contemporary graduation event poster as the website: near-black/charcoal canvas, rich FPT orange focal areas, warm-white text, restrained small gold accents. Strong Vietnamese sans-serif typography, confident scale, a large portrait integrated into the composition. No cream paper, Cormorant/old-style serif, framed stationery, generic luxury wedding aesthetic, brown dashboard cards, neon grids or sci-fi Orbitron. The new result must be visibly different from BOTH previous iterations.

Concrete composition:
- Minimal dark navigation with personal name/2026 and a useful orange CTA.
- Hero as a cohesive asymmetric poster: oversized graduate name and clear “Lễ tốt nghiệp” hierarchy, a warm invitation, compact date/time/venue, 1–2 useful actions on the left; large edge-to-edge portrait in an orange composition on the right. No thin picture mat or nested cards. Aim for a polished 1440px first screen with the guest immediately understanding who/what/when/where.
- Mobile is deliberately composed, not just stacked desktop: concise heading and date/time before a substantial portrait; compact readable spacing, no microscopic avatar or multi-screen intro.
- A bold orange countdown strip, four live units including seconds. Make this a celebratory visual moment instead of a secondary ticket widget.
- A concise four-slot programme. School bullet details may move into accessible native details disclosures to reduce density. Keep every confirmed fact and all original programme text available, while making the default page shorter and easier to scan.
- Cohesive venue/map section and a short warm closing; sharing dialog matches the dark/orange visual system. Give every button and text color a deliberate contrast choice.

References researched this turn (principles only, no assets/code copied):
- https://www.zazzle.com/graduation_personalized_orange_black_graduate_invitation-256266615846461935 — orange/black graduation graphic design.
- https://www.zazzle.com/black_modern_typography_photo_graduation_party_invitation-256471512435192583 — bold photo/type graduation invitation.
- https://www.behance.net/gallery/206087113/Graduation-Ceremony-Branding — event identity reference.
- Official orange/gold FPT graduation image supplied by user earlier remains the brand context.

## Scope and invariants

Antigravity design worker owns index.html, src/style.css and main.js wiring. A parallel Antigravity interaction worker owns ONLY new src/ui/envelope.js, exporting setupEnvelope({recipient, salutation}). Coordinator owns this brief/docs and Git operations. QA owns only .qa/bold-fpt-v12/. Do not commit/push in workers.

Envelope contract: #envelope-cover hidden by default with dialog semantics; native #envelope-open-btn, safe text slots #envelope-recipient and #envelope-salutation; #invitation-shell wraps existing masthead/main/footer/dialogs; native #envelope-close-btn returns to cover; #hero-heading receives focus on reveal. Controller uses body.envelope-active, body.invitation-open, cover.is-opening (1000ms unless reduced motion), cover.hidden and shell.inert/aria-hidden. Design CSS owns visual states; controller owns lifecycle/focus/timing. No shared-file ownership between workers.

Keep approved portrait public/images/graduate-hero-v5-sash-layout.jpg unchanged; no new photo manipulation. Preserve name Trần Tuấn Kiệt, FPT Quy Nhơn, AI major, 20/12/2026, personal appointment 09:30–11:30 GMT+7; official programme/check-in slots and exact Gia Lai venue/address. No return of “Lưu ý khung giờ”, Học vị, 3D, creator/composer, RSVP or frontend API calls.

Keep working live countdown, both ICS exports/Google Calendar, real embedded map and its corrected lazy-loading/fallback behavior, copy/share and safe incoming personalized links. Preserve JS-dependent IDs or update all consumers correctly. Backend, data, originals, dependencies, deployment settings and image assets are out of scope.

## Delivery and verification

First produce a tangible desktop/mobile hero preview quickly; send coordinator a preview-ready message with actual screenshot paths before spending time on long reports. Root will give visual feedback while you complete remaining sections. Read and acknowledge ALL queued deliveries at checkpoints so newer feedback is not hidden by FIFO replay.

Use existing .qa/node_modules/playwright and Chrome. Verify 1440/1024/390/320 widths and actual interactions; inspect screenshots. No new low-value tests pinning fonts/colors/layout implementation. Only update obsolete assertions in existing tests when they conflict with this authorized design. Run existing tests and build once after final product changes, then only repeat focused checks as needed. Short factual report under .qa/bold-fpt-v12/implementation-report.md; no lengthy research or screenshot archaeology. Independent review follows, then coordinator pushes the accepted result.

## Implementation record

- Antigravity design worker completed the orange folded-envelope cover, flap/card reveal, return control and coherent black/orange invitation, countdown strip, compact programme disclosures, venue and sharing dialog. Coordinator inspected actual desktop/mobile closed/opening/opened screenshots and source wiring.
- A separate Antigravity interaction worker implemented `src/ui/envelope.js`. After the user closed that worker and requested reopening it, the coordinator verified operator-close, reopened the same task and preserved the saved module/QA files. The replacement finished the work; all 7 isolated interaction checks passed, including keyboard, focus/inert, safe recipient text, repeated open/reopen and reduced motion.
- The design worker integrated the controller and confirmed all 26 existing tests, production build and browser interaction checks at 1440/1024/390/320 passed. Approved portrait, event facts, backend, deployment configuration and original files remain unchanged.
- Evidence: `.qa/bold-fpt-v12/implementation-report.md`, `envelope-report.md`, `qa-results.json` and screenshots. Product is frozen for independent QA; README now describes the chosen envelope experience.
- Independent browser review confirmed the main experience and existing functions, then found three envelope defects: long recipient/seal overlap, reduced-motion focus timing, and smooth-scroll interference during reopen. A focused Antigravity task corrected only envelope CSS/controller behavior; build, 12 invitation tests and 7 controller checks passed. Full recipient text remains readable without truncation.
- Coordinator independently rechecked the final built site using `.qa/bold-fpt-v12/coordinator-recheck.mjs`: **ACCEPTED**, all 11 focused cases passed, including normal/reduced-motion keyboard focus, immediate scroll reset and default/long/120-character names at 320/390/1440. Evidence and final build hashes: `coordinator-recheck-results.json`; visual evidence: `fix-*.png` and `coordinator-recheck-*.png`. The earlier review's blockers are resolved. All worker resources were released and the result accepted for the authorized GitHub/Vercel update.

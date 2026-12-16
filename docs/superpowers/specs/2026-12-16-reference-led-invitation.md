# Reference-led tactile graduation invitation

The user continues to reject visual quality and explicitly asks for better external references. Keep the accepted opening-envelope interaction. Prior Antigravity delegation and GitHub/Vercel authorization persist. Root has asked a concrete preference question (Wedvite embossed paper / WaxInvite navy-gold / Greenvelope photo); no answer yet. Begin the recommended embossed-academic direction as a reviewable preview, incorporate any later user preference.

## Actually inspected references

- https://wedvite.net/demo-royal — root captured and viewed real full-screen embossed ivory envelope, visible paper fibers, physical fold shadows and gold dimensional embellishment. `.qa/reference-v14/coordinator/wedvite-royal.png`.
- https://waxinvite.com/invite.html?demo=savethedate — root captured and viewed navy envelope with tactile gold seal and ambient light scene. `.qa/reference-v14/coordinator/wax-save-date.png`.
- https://www.occavia.com/templates/preview/swan-court and /ravello — marketing previews visibly show richly textured envelope illustrations in phone frames; not proof of opened layouts. Direct live route for Ravello: https://www.occavia.com/s/demo-ravello?envelope=1.
- https://www.greenvelope.com/designs/invitations/graduation/photo-grid-grad — source describes photo-led graduation stationery. Apply photo hierarchy with our single real portrait; do not invent extra student photos. Some marketing captures were obstructed by promotions and must not be presented as inspected layouts.
- https://www.paperlesspost.com/cards/category/graduation_announcements?photo_counts=1 — the research worker captured the actual single-photo graduation card grid. Coordinator viewed the capture: generous photo mats, thin serif headings and restrained school metadata offer a useful graduation-specific hierarchy.
- The research worker subsequently captured the opened Ravello preview and its countdown/location content; coordinator viewed `.qa/reference-v14/research/occavia-ravello-card-detail.png`. The marketing frame remains visible around it, so this is evidence of the preview content rather than an independent full-screen experience.

Take material, spacing, typography and interaction principles only. No third-party template code/assets copied into the public site.

The graduation wax seal was generated originally for this project. Its source is preserved locally under `outputs/imagegen/v14-originals/`; the public WebP is a format conversion preserving original dimensions and alpha. Commercial reference artwork is not distributed with this site.

## Concrete new design

The problem is now broader than palette: current flat CSS triangle envelope, app-like seal, dense heavy labels, and a long dark poster page still feel generic. Produce a materially different stationery composition.

- Opening scene: fine ivory cotton-paper envelope with believable fold lighting and subtle embossed academic laurel details, on a softly lit neutral linen/paper background. Use the new ORIGINAL photorealistic transparent gold graduation wax seal at `/assets/invitation-v14/graduation-gold-wax-seal.webp` (471KB, generated specifically for this project). It replaces the plain circle/icon seal. Keep native-button accessibility and full personalized recipient. Minimal front typography; avoid repeating entire host/date/venue in three bold lines. A small date/city and refined recipient are enough before opening.
- Use deep ink/navy typography, restrained antique gold, ivory surfaces, FPT orange in the real portrait and small school accents. This is graduation stationery: academic cap/laurel motifs, no wedding flowers/hearts/swans or copied wedding graphics.
- Opened view: a refined PERSONAL INVITATION CARD, not the existing full-width black/orange poster. Main visual is one printed invitation spread on a light neutral ground: substantial portrait, restrained serif display name (Vietnamese-capable Lora is an option) and clear personal salutation, event time/place, short invitation copy. Body sans is regular readable Be Vietnam Pro. Main date/time before portrait on mobile. Avoid huge shouty uppercase headings, thick offset orange photo frames, orange countdown slabs, excessive pills, nested dashboard panels or gold glow.
- Countdown should be a quiet four-number strip including seconds. Programme remains 4 concise timeline rows with accessible optional school details. Map/calendar/share and warm closing remain easy to find. Keep the page compact and intentional.
- Preserve the previously fixed synchronized flap/card/underlay reveal, inert/focus/reduced-motion/cancellation/instant-top behavior and full 120-character guest names. No new autoplay/audio, RSVP, creator, 3D or timing notice. Existing portrait and all real event data stay unchanged.

## Ownership and delivery

Research agent writes only .qa/reference-v14/research* evidence. Antigravity implementation owns frontend HTML/CSS and minimal modules/wiring if necessary; no backend/data/dependencies/config/Git changes. Coordinator owns generated material asset, this brief, review and publishing.

FIRST deliver an actual desktop/mobile closed/open preview promptly and send preview-ready; do not spend 15 minutes writing a final report before visual review. Root is evaluating a visibly different composition, not color substitutions. Then finish coherent sections, run existing invitation tests/build and appropriate browser checks using .qa Playwright. Save short report and screenshots under .qa/reference-v14/implementation/. No new font/color-pinning tests. Root independently reuses current envelope motion/regression checks and publishes after acceptance.

## Delivered and verified

Antigravity completed the reference research and frontend implementation in separate supervised tasks. Coordinator reviewed both desktop/mobile previews and requested a second composition pass: remove the navbar and duplicate headings, combine countdown and programme, reduce venue repetition, and leave the closing note unboxed. The resulting page has three paper surfaces; the mobile capture shortened from 4490px to 3036px at 390px width.

The production build and existing 26-test suite passed. Existing markup assertions were minimally updated for sentence-case programme headings and the surviving venue/envelope controls. Coordinator independently verified 11 recipient/focus/reopen cases, continuous cover-to-invitation blending on desktop/mobile with no blank interval, and the full feature flow: live seconds, programme details, both ICS downloads, Google Calendar, share/copy/focus restoration, safe personalized text, no-JavaScript content, loaded embedded Google Maps and offline fallback. No page errors, horizontal overflow or frontend API calls were observed at 320px, 390px and 1440px. The approved portrait hash remains unchanged. Evidence is preserved locally under `.qa/reference-v14/`.

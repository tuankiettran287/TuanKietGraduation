# Invitation redesign with an explicit, complete gratitude letter

The user rejects v14's aesthetics and asks why the gratitude disappeared. Coordinator shortened the original two-paragraph gratitude into a generic closing; restore the original content and make it prominent. This is a content requirement, not optional decoration. User already delegates visual choices, asks Antigravity to implement, and authorizes GitHub/Vercel updates. No preference or approval question is needed.

## Design direction

Keep the accepted animated envelope and original gold academic seal. Improve the opened invitation materially: it currently resembles a beige document with two-column data and generic rectangular buttons. Use a printed invitation spread with stronger typographic hierarchy, a substantial portrait, and an intentional gratitude letter. Existing source/reference captures are in `.qa/reference-v14/`; no new broad research is needed.

- Palette: warm ivory paper, deep muted wine/mulberry ink for principal accents, restrained antique gold. The real portrait supplies the FPT orange. Avoid an all-beige document, a full-width dark conference poster, and a dashboard of identical boxes.
- Desktop hero: portrait on the left, refined printed invitation on the right, clearly composed as an invitation rather than an information dashboard. Give “Lễ tốt nghiệp” an expressive Vietnamese-safe serif heading; keep Trần Tuấn Kiệt prominent. Keep the salutation and full personalized recipient, concise invitation copy, date/time and venue carefully spaced. A subtle year/academic ornament can add visual interest without overwhelming text. Remove the nested double photo mat and repeated school/name caption. Keep the approved photo, natural aspect ratio, no filters/zoom/warping.
- Mobile: compact invitation heading/personal salutation and main date/time before the portrait, then warm invitation body and actions; avoid a long stack of repeated labels. Body text remains readable (roughly 15–16px), controls touch-friendly.
- Make “Lời cảm ơn” visible as a real anchor action from the hero (`href="#note"`). Place the full gratitude section directly after the main invitation and before programme/map so it is a meaningful part of the experience. It should have a clearly visible heading “Lời cảm ơn”, an expressive secondary line, complete two-paragraph text, and signature. Design it as a personal letter with strong contrast/adequate spacing, not a small grey footer. A deep muted wine panel with ivory text and fine gold ornament is an option; avoid gratuitous nested panels or ornamental wedding flowers/hearts.
- Keep countdown/4-row programme and embedded map useful, visually quieter and coherent with the new spread/letter. Do not delete information to reduce page height. No arbitrary two-screen cap on the whole page.

## Gratitude content to restore verbatim

Heading/secondary line: “Lời cảm ơn” / “Cảm ơn bạn đã đồng hành trên chặng đường này”.

“Khép lại những năm tháng tại Đại học FPT Quy Nhơn, điều mình trân quý nhất không chỉ là bài học hay những đêm làm đồ án, mà là sự yêu thương của gia đình, sự dẫn dắt của thầy cô và tình bạn bền chặt suốt thời gian qua.”

“Dù bạn có thể đến chung vui trực tiếp hay gửi một lời chúc từ xa, tình cảm của bạn luôn là món quà ý nghĩa nhất trong ngày đánh dấu cột mốc này.”

Signature: “Hẹn gặp bạn trong ngày vui,” / “Trần Tuấn Kiệt”; retain JS signature IDs. Do not shorten the paragraphs or hide them in accordions, opacity-zero/reveal effects, or a modal. They must be in normal page flow and readable with JavaScript disabled.

## Invariants

- Trần Tuấn Kiệt; Đại học FPT Quy Nhơn; Trí tuệ nhân tạo; Sunday 20/12/2026; guest appointment 09:30–11:30 GMT+7, official 08:00–11:30, four programme ranges 06:30–07:30 / 08:00–09:20 / 09:20–11:20 / 11:20–11:30. Venue Trung tâm Hội nghị tỉnh Gia Lai, 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai.
- Approved portrait `/images/graduate-hero-v5-sash-layout.jpg`, SHA256 `5b9119a75cebbe1239f6a2a4770af970cd8480b40f6f84cea86adf5f2e042abd` unchanged.
- Keep current envelope controller, synchronized 1000ms crossfade, inert/focus/keyboard/reduced-motion/cancellation/reopen instant-top behavior and full 120-character recipient. Preserve safe URL personalization and no-JS invitation. No backend/dependencies/data/Git/config changes.
- Calendar downloads, Google Calendar, live seconds, programme details, share/copy/focus restore, real embedded map/lazy loading/offline fallback must still work.
- Do not restore removed features: Học vị, timing warning, 3D, creator/export, RSVP/wishes form, audio.

## Ownership and evidence

Antigravity owns frontend HTML/CSS and minimal UI wiring if needed. Coordinator owns this brief, independent QA, docs and publishing. Existing tests can be minimally aligned with changed semantic markup, but do not weaken real behavior/data assertions or introduce style snapshot tests. No new unit tests for visual styling.

First produce actual closed/open desktop/mobile previews under `.qa/gratitude-v15/implementation/` and send preview-ready. Inspect the result yourself. Run build, existing tests, and targeted browser checks including both full gratitude paragraphs visible on desktop/mobile and no-JS, a visible hero gratitude anchor, readable body contrast, portrait geometry, and preserved envelope behavior. Send a short report and freeze source for coordinator QA; do not commit or push.

## Delivery evidence

Antigravity restored both original paragraphs verbatim and implemented the portrait-left invitation spread and contrasting gratitude letter. After coordinator visual review, the gratitude action was moved to its own grid position before the portrait on mobile and the countdown switched to full-height Lora figures. The gratitude letter body uses regular-weight Lora for a printed-letter feel.

Build and all 26 existing tests passed. Antigravity browser checks passed 14 cases. Coordinator independently verified full gratitude text, visible working anchor, section order and no horizontal overflow at 390px and 1440px with JavaScript enabled and disabled (four cases); the mobile anchor sits before the portrait. Continuous desktop/mobile envelope handoff had no blank interval, retained inert until completion and restored heading focus. The broader browser review also passed calendar downloads, Google Calendar, live seconds, programme disclosures, share/copy/focus, safe personalization, long recipients, no-JS content, real embedded maps and offline fallback at 320px, 390px and 1440px. The approved portrait hash is unchanged. Evidence is retained under `.qa/gratitude-v15/`.

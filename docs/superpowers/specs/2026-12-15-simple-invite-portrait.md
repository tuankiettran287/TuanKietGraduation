# Simplify invitation and edit hero portrait

Latest user screenshots explicitly request removing (1) the owner invitation composer and (2) RSVP/wishes form, then improving (3) the hero portrait background and pose. This supersedes the previous creator/RSVP UI requirements. Continue Antigravity implementation with Codex coordination; no 3D or public deployment.

## Product changes

- Remove the entire composer dialog, all owner creation entrypoints, compose=1 auto-open, image export actions that reopen it, and RSVP/wishes section with its receipt/manual-reply UI. Remove or retarget navigation/CTAs so no orphan #rsvp, creator or reply-preview controls remain. Remove frontend API health/submission calls and associated bootstrap wiring. Keep incoming personalized URL text if useful, event facts, official programme, live seconds countdown, embedded map, calendar downloads and ordinary sharing.
- Retarget prominent invitation actions to ceremony/date/location/map/calendar, keeping the FPT orange/amber theme. Rebalance layout/footer after removal instead of leaving gaps.
- Root uses built-in imagegen to edit the original public/images/graduate.jpg: preserve recognizable face, glasses, hair, cap and orange/green graduation attire; arms uncrossed, natural diploma-holding portrait against tasteful orange/gold graduation-stage background. Original files remain untouched. Root will provide a new versioned project asset after visual inspection; product owner must not independently generate another portrait or edit photo pixels. Prepare image framing first; wait for root asset-ready before final build/review.
- Preserve optional existing API/storage code, user source ZIP, original photo and any real RSVP data. No destructive backend/data cleanup. Update deployment docs briefly: current visible invitation no longer depends on RSVP/Supabase; old APIs can remain optional. Do not claim removed functionality is still available.

## Ownership and checks

Antigravity product owner edits frontend/styles/docs/relevant existing tests; root owns edited photo asset and plan. Independent Antigravity QA owns .qa/simple-invite-v10/review-* evidence. Check desktop1440 and mobile390/320 rendered hero, face/pose/background quality, no composer/RSVP entrypoints or API requests (including ?compose=1), no broken anchors or runtime errors, surviving sharing/calendar/countdown/map and Vercel build compatibility. No real backend writes needed. Keep localhost5173 running. Run appropriate existing tests/build, freeze exact hashes and send READY for final acceptance.

## Active ownership and edited asset

Run `run_6252bc2e7cf5`; product `task_a94ef59a917f` / `ctx_189db72a871b`, visible Antigravity terminal `term_9486e934-d4ef-4c27-837b-14928c01a69b`; QA `task_a2ef2663782e` / `ctx_1ffd392e864d`, terminal `term_5a84b7d6-7317-40a3-bc76-254a5bd28b40`.

Root inspected original public/images/graduate.jpg, then used built-in imagegen with that local reference to edit pose/background. Result visually accepted: recognizable face/glasses/cap, realistic diploma-holding hand and relaxed other arm, orange/amber photographic studio-stage background. Generated original copied unchanged into `outputs/imagegen/graduate-hero-v2.png`; prompt recorded next to it. Codec-only JPEG quality92 optimization saved new `public/images/graduate-hero-v2.jpg` (1024x1536,157047bytes, SHA256 `5DEEB2073DB4D01826EB6FFC36437FFB8E954F86DE3F3558D7DE523C7FEAFF9A`). Original photo and user ZIP untouched. Asset READY sent to both owners in msg_1046c977f590 / msg_661051f13a28; final product READY/build still pending.

## User portrait refinement and standalone PNG

User then requested a more natural photograph, tidier natural hair, graduation sash and separate PNG; clarified sash must be ORANGE coordinated with attire. Root halted the superseded cream/gold-stole generation and generated a new edit using v2 as target and original graduate.jpg as identity reference. Final visually accepted image softens lighting/background, adds an orange satin stole with green edging and small2026 embroidery, retains natural diploma pose and recognizable identity. V2 is superseded for the hero, preserved as a prior asset.

Standalone user PNG: `outputs/Tran-Tuan-Kiet-Tot-Nghiep-2026.png` (1024x1536,1914927bytes, SHA256 `8B746875D31AA58097974E1B9ECCD7588A24E9589638F512CD66EEFF367BFE0C`). Built-in imagegen prompt/method recorded in `outputs/imagegen/graduate-hero-v3-orange-sash-prompt.txt`. Codec-only web asset: `public/images/graduate-hero-v3-orange-sash.jpg` (174738bytes, SHA256 `C7047110F9E3A46EF96623C505D372E84587B536B07E947EA8ABE3BA3E8CBF85`). OriginalPNG copied unchanged from tool output; original photo/sourceZIP/data remain untouched. Final asset READY sent to product/QA in msg_03078b7bda14 and msg_98e35787ba71. Existing UI-removal and workflow evidence may carry forward; final build and portrait render/hash acceptance must use v3.

## Final user sash lettering requirement (v4 supersedes v3)

User further required FPT and graduate name/details printed on the orange sash. Root used a localized built-in imagegen edit of v3, keeping face/hair/pose/background, and visually verified cream embroidery reading FPT UNIVERSITY, TRẦN TUẤN KIỆT, CỬ NHÂN, TRÍ TUỆ NHÂN TẠO and2026 within the fabric. V3 is a preserved draft; final deliverables use v4.

Final user PNG `outputs/Tran-Tuan-Kiet-Tot-Nghiep-FPT-2026.png` (1024x1536,1821249bytes, SHA256 `C9786E87955FF4581A7A3878A8739E76D0F2070316A9336F7F1FA7E25B84FC19`); full prompt/method `outputs/imagegen/graduate-hero-v4-fpt-sash-prompt.txt`; codec-only web JPEG `public/images/graduate-hero-v4-fpt-sash.jpg` (174240bytes, SHA256 `17F70E94C4A8144DAF001422015F3828BEEFC843614D04D331B8040612895CD7`).

Core UI-removal product task succeeded in msg_78518d092a1c (26tests/build and1440/1024/390/320browser workflows passed) just as new lettering requirement arrived. Root accepted the core changes and immediately reused its proven terminal for bounded asset-reference follow-up `task_337df6178be1` / `ctx_52805bdac02b`. Only portrait references/docs, build and affected portrait smoke are needed; no new layout or feature changes. Independent reviewer ctx_1ffd392e864d informed in msg_d3bb587b61f4, awaiting final v4 build hashes.

## Latest approved shape and web-referenced graphic layout (v5)

User requested redoing sash, clarified SAME TWO FRONT PANELS with different graphic composition (not diagonal), and explicitly requested online references. Root searched primary manufacturer/custom product examples and inspected downloaded layout image `.qa/simple-invite-v10/references/orange-personalized-stole-layout.jpg` (source https://i.etsystatic.com/50122995/r/il/c6587c/6005234709/il_fullxfull.6005234709_ha7d.jpg). Manufacturer reference https://www.graduationproduct1.com/graduation-stoles/djcc-bct-orange-graduation-stole.php confirms two-side personalization; its photo download failed TLS and was not used. An old UTRGV PDF search result was unavailable and was not used.

Built-in imagegen localized edit of v4 + template layout reference produced v5: two orange matte-satin panels, fine green piping, modern cream horizontal grouped lettering. Viewer-left FPT / UNIVERSITY above a lower graduation-cap /2026 block; viewer-right TRẦN / TUẤN KIỆT above a lower CỬ NHÂN / TRÍ TUỆ / NHÂN TẠO block. No rotated long lettering, face/hair/pose/background retained. Root inspected actual result and accepted. This supersedes v4 for final hero and user PNG.

Final PNG `outputs/Tran-Tuan-Kiet-FPT-2026-Sash-Moi.png` (1024x1536,1801992bytes,SHA256 `6B5A06CF1D5373FDDD3E28BCD333CA49AF39E32ED5BDDEE1B9E25B5BEA8AA105`); full prompt/method/source references `outputs/imagegen/graduate-hero-v5-sash-layout-prompt.txt`; codec-only web JPEG `public/images/graduate-hero-v5-sash-layout.jpg` (172815bytes,SHA256 `5B9119A75CEBBE1239F6A2A4770AF970CD8480B40F6F84CEA86ADF5F2E042ABD`). Preserve all originals and prior versions.

V4 reference follow-up succeeded msg_650bd948fb9f and worker released; existing UI removal/workflow checks remain accepted. A new bounded Antigravity task will only replace v4 portrait references/docs with v5, build, verify affected image/render/hash smoke; reviewerctx_1ffd392e864d remains active awaiting explicit final v5 READY. No further layout/features/backend changes authorized.

V5 reference owner launched as `task_1bef8704fe23` / `ctx_1a98223142b6`, visible Antigravity terminal `term_2e458247-b943-4d15-b1ef-248200e3e643`; same run `run_6252bc2e7cf5`. QA asset-ready notice `msg_4c451e143fdc`; final build READY pending. User-facing PNG final path is the v5 `outputs/Tran-Tuan-Kiet-FPT-2026-Sash-Moi.png`.

## Final completion and acceptance

V5 product task succeeded `msg_b2b165b8afbc` after one build,12/12 affected invitation tests and1440/390/320 portrait smoke; root inspected actual desktop render and accepted, then released owner. Frozen final dist/index.html `EB7D457F89098045F3CB7DC23044CB4EAE7FEBF1D9D5518A6C2DD66171138003`; CSSindex-Dg-lDTBI.css `4F599B78F1429A91DFE495C058E081AE7D57ECB38A242A7BF8816E27D01F9243`; JSindex-CS9XwBU6.js `F96B1D27E2FB214C874F3ECC274513CBFB29246D860A29B599FDB036D3772355`. Final v5 JPEG and standalonePNG hashes match the values above.

Independent Antigravity QA succeeded `msg_fcacf54042d6` at2026-12-15T14:04:58Z. Root read `.qa/simple-invite-v10/review-report.md`: exact final hashes, visible sash lettering/identity/pose/background, desktop/mobile framing, complete composer/RSVP/reply removal including ?compose=1 and no frontend API calls, preserved calendar/share/countdown/map/programme/personalization all accepted; no runtime errors, horizontal overflow or broken anchors. QA used read-only static preview, cleaned owned temporary files and preserved originals/data. Reviewer released before acknowledging delivery_e1d9ee58a6d4.

Coordinator final probes returned HTTP200 for localhost5173 home and final v5 JPEG, confirmed final PNG exists and real .data/rsvps.json remains absent. Browser reopened homepage; dev server stays running. All current requested work is complete, no public deployment performed. Deliver final PNG outputs/Tran-Tuan-Kiet-FPT-2026-Sash-Moi.png and web localhost5173; method/prompt/source references are recorded in outputs/imagegen/graduate-hero-v5-sash-layout-prompt.txt.

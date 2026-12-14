# Graduation invitation implementation plan

Build a new Vietnamese invitation in this folder. Reference: https://heejoon-graduation-2026.vercel.app (reviewed in Orca browser). Do not reuse its personal details, copy or guest data.

## Direction

An editorial graduation keepsake: ivory paper, deep forest green, academic orange accents, expressive serif headline with clear Vietnamese sans-serif body. Primary hierarchy: personal invitation, interactive graduate figure, ceremony details, personal letter, response. Responsive layout with generous desktop split hero and stacked mobile composition. Keyboard accessible, reduced-motion aware, no misleading submissions or fabricated personal facts.

## Ownership

- Coordinator: package.json, src/config.js, assets, integration, verification, README, delivery.
- Antigravity worker: index.html, src/main.js, src/style.css and UI-specific modules. Create full invitation UI and interactions. No package/config/figure edits.
- Codex figure worker: src/figure.js and figure-specific scripts/assets. Procedural real 3D figure based on reference-preview.jpg, interactive scene and GLB export. No UI/package/config edits.

## Shared contract

Vite + vanilla ES modules + Three.js. UI imports `{ mountGraduateScene }` from `./figure.js`. `mountGraduateScene(container, { reducedMotion: boolean })` returns `{ reset(), celebrate(), downloadModel(), dispose() }`. Scene fills its container, resizes with ResizeObserver, drag to rotate, transparent background. UI imports `{ invitation }` from `./config.js`. Empty personal fields must show pending text, never invented real names/dates/places. Date-dependent actions disabled until date is valid. Portrait URL is `/images/graduate.jpg`.

## Verification

Build production output, inspect desktop/laptop/mobile, test keyboard/dialog actions and figure rotation/reset/export, check reduced-motion and WebGL fallback. Deliver running local preview and editable source. Only publish using a supported hosting path.

## Completed checks

- Antigravity UI task and Codex 3D figure task completed successfully; coordinator integrated the modules.
- Confirmed ceremony data configured in `src/config.js`: Đại học FPT Quy Nhơn, Trí tuệ nhân tạo, 09:30 Chủ Nhật 20/12/2026 (`2026-12-20T09:30:00+07:00`, `endDate` left empty), Trung tâm Hội nghị tỉnh Gia Lai (`01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai`) with Google Maps Directions API v1 URL; calendar description explicitly notes provisional 2h30 hold when `endDate` is unknown while UI displays no invented end time; section subtitle updated to natural invitation copy.
- Automated invitation tests pass, including ceremony dates viewed from another timezone and the configured 09:30 ceremony/calendar assertions.
- Production build passes; 3D code loads in a separate chunk.
- Rendered and inspected at 1440×1000, 1024×900 and 390×844 with no horizontal overflow.
- Verified real GLB download, Vietnamese reply download, dialog focus/Escape, reduced motion, WebGL fallback and static model download without WebGL.
- Figure worker additionally checked pixel changes from rotation/drag, exact reset, GPU pause/resume, cleanup, context loss and GLTFLoader round trip.
- Pending only: graduate personal name (`name`), contact/response channel (`email` / `rsvpUrl`), and optional official `endDate` until supplied by the user.

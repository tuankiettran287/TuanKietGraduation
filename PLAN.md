# Simplified Graduation Invitation & Edited Hero Portrait (v10) — Trần Tuấn Kiệt (2026)

Streamlined Vietnamese static graduation invitation for **Trần Tuấn Kiệt** (`Đại học FPT Quy Nhơn`, `Trí tuệ nhân tạo`, Sunday `20/12/2026` GMT+7, `Trung tâm Hội nghị tỉnh Gia Lai`, `01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai`), aligned to the official FPT University orange/amber graduation theme with an approved edited hero portrait (`/images/graduate-hero-v5-sash-layout.jpg`).

## Product Scope (Supersedes Prior Composer & RSVP UI)

- **Removed from Visible UI & Frontend Runtime**:
  - Owner invitation composer (`#composer-dialog`, *Tạo thiệp riêng*), all creator/image-export entrypoints (`#hero-composer-btn`, `#footer-composer-btn`, `#hero-download-card-btn`, `#share-dialog-download-png`), and `?compose=1` auto-open.
  - RSVP & wishes section (`#rsvp`), saved receipt UI, manual-reply preview dialog (`#preview-dialog`), and all frontend `/api/health` & `/api/rsvp` calls and RSVP bootstrap wiring.
- **Retargeted & Preserved User Flows**:
  - Primary navigation and CTAs target the official ceremony programme (`#ceremony`), embedded venue map & directions (`#venue`), personal note (`#note`), calendar downloads (`.ics` & Google Calendar), and ordinary sharing (`#share-dialog` / Web Share API).
  - Preserves incoming URL personalization (`?to=...&template=...&message=...`), event facts (`09:30–11:30` personal appointment vs `08:00–11:30` official ceremony, `06:30–07:30` check-in), live 4-unit seconds countdown, embedded Google Map with fallback, and rebalanced FPT orange/gold hero and footer layout.
- **Edited Hero Portrait**:
  - Uses root-approved `/images/graduate-hero-v5-sash-layout.jpg` (`1024x1536`, natural pose holding rolled diploma with two front orange matte-satin graduation sash panels, fine green piping, and modern cream horizontal grouped lettering — viewer-left `FPT / UNIVERSITY` above graduation-cap / `2026`, viewer-right `TRẦN / TUẤN KIỆT` above `CỬ NHÂN / TRÍ TUỆ / NHÂN TẠO` — against warm orange/gold graduation stage background; standalone user PNG saved at `outputs/Tran-Tuan-Kiet-FPT-2026-Sash-Moi.png`) with natural, unfiltered, unwarped framing (`object-fit: cover`, no CSS filters or scale warping). Original `public/images/graduate.jpg`, prior versions, and `tot nghiep FPT9425.jpg` remain untouched.
- **Preserved Non-Destructive Assets & Optional Backend**:
  - Preserves original user ZIP (`Thiep-Ngang-Tuan-Kiet-Mau-7.zip`), original photos, optional legacy API/storage code (`api/`, `server/`, `supabase/`), and any local `.data/`. No 3D, no public deployment, no real `.data` writes.

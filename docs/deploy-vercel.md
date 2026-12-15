# Hướng dẫn triển khai lên Vercel (Trang thiệp mời tĩnh · API RSVP cũ là tùy chọn)

Tài liệu này mô tả cấu trúc triển khai trên **Vercel** cho thiệp mời tốt nghiệp hiện tại.

> **Trạng thái giao diện hiện tại:** Giao diện thiệp mời hiển thị hiện là **trang web tĩnh hoàn toàn** (không còn trình *Tạo thiệp riêng* và không còn biểu mẫu *RSVP / gửi lời chúc*). Bạn có thể triển khai trực tiếp bản build Vite lên Vercel **mà không cần cấu hình Supabase hay bất kỳ biến môi trường backend nào**.
>
> Repository GitHub `tuankiettran287/TuanKietGraduation` đã kết nối Vercel; push lên nhánh `main` sẽ kích hoạt cập nhật website tại https://tuankietgraduation.vercel.app/. Có thể kiểm tra trạng thái triển khai qua trạng thái commit `Vercel` trên GitHub. Các tệp `api/`, `server/` và `supabase/` cũ được giữ nguyên dưới dạng tùy chọn; giao diện hiện tại không gọi các endpoint này và chưa kết nối Supabase.

---

## 1. Cấu trúc thư mục cho Vercel

```text
F:/Graduation/
├── index.html                  # Điểm vào Vite frontend (thiệp mời tĩnh)
├── src/                        # Mã nguồn giao diện (HTML/CSS/JS, không gọi API RSVP)
├── public/                     # Tài nguyên tĩnh (ảnh chân dung hero v5 dải băng FPT và ảnh gốc được bảo toàn)
├── api/                        # [Tùy chọn - giữ lại từ bản trước] Vercel Serverless Functions
│   ├── health.js               # GET / HEAD /api/health
│   └── rsvp.js                 # POST /api/rsvp
├── server/                     # [Tùy chọn - giữ lại từ bản trước] Shared backend helpers & máy chủ cục bộ
├── supabase/
│   └── schema.sql              # [Tùy chọn - giữ lại từ bản trước] Schema SQL nếu sau này bật lại RSVP
├── vercel.json                 # Cấu hình tối giản cho Vite + header an toàn cơ bản
├── .vercelignore               # Loại trừ dữ liệu cục bộ, QA, tệp nguồn/ảnh gốc khi tải lên Vercel
├── .env.example                # Mẫu biến môi trường (chỉ cần nếu bạn tự dùng lại API tùy chọn)
└── package.json                # Khai báo engines.node: "22.x" và các script build/test
```

Các tệp gốc của người dùng trên máy (`Thiep-Ngang-Tuan-Kiet-Mau-7.zip`, `tot nghiep FPT9425.jpg`, `reference-preview.jpg`, `public/images/graduate.jpg`, thư mục `.qa/`, `.data/`, `outputs/`, `exports/`) **được giữ nguyên vẹn trên ổ đĩa**; các tệp lưu trữ/nguồn gốc lớn ở thư mục gốc được loại trừ khỏi gói upload lên Vercel thông qua `.vercelignore`.

---

## 2. Triển khai trang thiệp mời tĩnh lên Vercel (Không cần Supabase)

1. Đẩy mã nguồn lên Git repository (GitHub / GitLab / Bitbucket) hoặc dùng Vercel CLI khi bạn sẵn sàng.
2. Vào [Vercel Dashboard](https://vercel.com/new) → **Import Project**.
3. Kiểm tra cài đặt build (đã khớp sẵn với `vercel.json` và `package.json`):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Node.js Version:** `22.x` (tự nhận từ `"engines": { "node": "22.x" }` trong `package.json`)
4. **Không cần thiết lập biến môi trường** để chạy toàn bộ trang thiệp mời hiển thị (chân dung, chương trình chính thức, giờ hẹn `09:30`, đếm ngược từng giây, bản đồ Google Maps nhúng, xuất lịch `.ics` / Google Calendar, chia sẻ liên kết và tham số URL cá nhân hóa).
5. Nhấn **Deploy**.

---

## 3. Về các endpoint API RSVP tùy chọn được giữ lại

Để tránh xóa hủy mã backend hoặc dữ liệu đã có, dự án vẫn giữ nguyên `api/health.js`, `api/rsvp.js`, `server/`, `supabase/schema.sql` và dữ liệu cục bộ `.data/` (nếu có):

- Giao diện thiệp mời hiện tại **không gọi** `/api/health` hoặc `/api/rsvp` và không hiển thị biểu mẫu RSVP.
- Nếu triển khai lên Vercel mà không cấu hình `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY`, trang thiệp mời tĩnh vẫn hoạt động 100% bình thường; riêng các route API tùy chọn `/api/health` và `/api/rsvp` (nếu có ai gọi trực tiếp) sẽ trả về HTTP `503 Service Unavailable` trung thực thay vì ghi vào hệ thống tệp tạm thời.
- Chỉ khi nào bạn chủ động muốn sử dụng lại các API tùy chọn này trên Vercel mới cần tạo dự án [Supabase](https://supabase.com/), chạy [`supabase/schema.sql`](../supabase/schema.sql) và khai báo 2 biến phía server `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` (tuyệt đối không dùng tiền tố `VITE_`).

---

## 4. Tài liệu chính thức tham khảo

- Vercel — Vite on Vercel: https://vercel.com/docs/frameworks/frontend/vite
- Vercel — `vercel.json` Project Configuration: https://vercel.com/docs/project-configuration/vercel-json
- Vercel — Node.js Runtime & Serverless Functions (chỉ khi dùng API tùy chọn): https://vercel.com/docs/functions/runtimes/node-js

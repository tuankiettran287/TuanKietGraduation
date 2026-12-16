# Thiệp mời lễ tốt nghiệp 2026 — Trần Tuấn Kiệt

Thiệp mời lễ tốt nghiệp cá nhân tiếng Việt dành cho **Trần Tuấn Kiệt** (Tân cử nhân Trí tuệ nhân tạo — Đại học FPT Quy Nhơn). Khách được chào bằng **phong bì giấy ngà có tên người nhận và dấu sáp vàng hình mũ cử nhân**; chạm hoặc dùng bàn phím để mở nắp, kéo thiệp ra và xem lời mời bên trong. Thiệp phối giấy ngà, màu rượu vang trầm và vàng cổ, với ảnh chân dung lớn bên cạnh lời mời. **Lời cảm ơn** là một phần riêng ngay sau thiệp chính, giữ đầy đủ hai đoạn tri ân gia đình, thầy cô, bạn bè và chữ ký của Kiệt; có liên kết trực tiếp từ phần lời mời. Chuyển động mở phong bì và phần thiệp hiện ra được phối hợp trong cùng một nhịp. Trang giữ chương trình chính thức, bản đồ Google Maps, lịch `.ics` / Google Calendar, đếm ngược từng giây và chia sẻ; hỗ trợ giảm chuyển động và đọc nội dung khi tắt JavaScript. Ngày giờ và địa điểm xuất hiện trước ảnh trên điện thoại.

> **Trạng thái giao diện hiện tại:** Giao diện thiệp mời hiện là **trang web tĩnh tinh gọn** — không còn trình *Tạo thiệp riêng* (xuất ảnh PNG/SVG) và không còn biểu mẫu *RSVP / gửi lời chúc* phía giao diện. Trang hiển thị không gọi API backend và không yêu cầu Supabase khi chạy hay triển khai. Các tệp API/lưu trữ cũ (`api/`, `server/`, `supabase/`), dữ liệu `.data/` (nếu có) và tệp gốc của người dùng vẫn được giữ nguyên vẹn dưới dạng tùy chọn.

## Thông tin buổi lễ & khung giờ

Cấu hình tại `src/config.js`:

- **Tân cử nhân**: Trần Tuấn Kiệt
- **Trường & Chuyên ngành**: Đại học FPT Quy Nhơn — Trí tuệ nhân tạo (Khóa 2026)
- **Ngày tổ chức**: Chủ Nhật, 20/12/2026 (Giờ Việt Nam GMT+7)
- **Giờ hẹn khách (cá nhân của Kiệt)**: `09:30 – 11:30` (`2026-12-20T09:30:00+07:00` đến `2026-12-20T11:30:00+07:00`) — giữ nguyên mốc hẹn `09:30` cho đếm ngược & lịch hẹn cá nhân, kết thúc theo giờ kết thúc chính thức `11:30`.
- **Chương trình lễ chính thức của trường** (`08:00 – 11:30`, theo thiệp mời chính thức Đại học FPT Cơ sở Quy Nhơn):
  - `06:30 – 07:30`: Check-in quý phụ huynh & tân cử nhân
  - `08:00 – 09:20`: Phiên lễ chính thức & tri ân
  - `09:20 – 11:20`: Nghi thức trao bằng tốt nghiệp
  - `11:20 – 11:30`: Nghi thức tung mũ cử nhân & chụp hình lưu niệm
- **Địa điểm**: Trung tâm Hội nghị tỉnh Gia Lai — 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai, tích hợp bản đồ Google Maps nhúng trực tiếp kèm cơ chế dự phòng khi ngoại tuyến và liên kết chỉ đường ngoài.

## Cá nhân hóa văn bản qua liên kết URL & Chia sẻ

- Liên kết có tham số truy vấn sẵn như `?to=Nguyễn%20An&template=formal&message=...` vẫn được hỗ trợ an toàn (chỉ gán qua `textContent`, lọc danh sách mẫu `formal` / `friends` / `family`, giới hạn độ dài ký tự) để hiển thị lời chào và lời mời phù hợp cho từng khách. Khi không có tham số `?to=`, trang hiển thị tự nhiên với lời chào *Bạn thân mến*.
- Khách có thể dùng nút **Chia sẻ thiệp** (Web Share API hoặc hộp thoại sao chép liên kết / tóm tắt lời mời), **Lưu lịch (.ics)**, **Google Calendar**, **Chỉ đường Google Maps** và **Sao chép địa chỉ**.

## Chạy trên máy

Yêu cầu Node.js 22.12+ (khớp `engines.node: "22.x"` trong `package.json`).

```sh
npm install
```

- **Chế độ phát triển**:
  - Chạy `npm run dev` (mặc định trên cổng `5173`; có thể dùng `npm run dev -- --port 5173 --strictPort`).
- **Bản build sản phẩm**:
  - Tạo bản build tĩnh vào `dist/`: `npm run build`
  - Xem trước bản build tĩnh: `npm run preview` (hoặc chạy `npm start` nếu muốn dùng máy chủ Node cục bộ phục vụ `dist/` kèm các route API tùy chọn).
- **Chạy kiểm thử tự động**:
  - `npm test`

## Triển khai lên Vercel (Tĩnh, không bắt buộc Supabase)

- Giao diện thiệp mời hiện tại hoàn toàn là **frontend tĩnh (Vite → `dist/`)**, triển khai trực tiếp lên Vercel mà **không cần cấu hình biến môi trường Supabase** hay cơ sở dữ liệu nào.
- Các tệp API tùy chọn từ phiên bản trước (`api/health.js`, `api/rsvp.js`, `server/`, `supabase/schema.sql`) và các tệp gốc của người dùng (`tot nghiep FPT9425.jpg`, `public/images/graduate.jpg`, `Thiep-Ngang-Tuan-Kiet-Mau-7.zip`, `reference-preview.jpg`) được giữ nguyên trên máy; `.vercelignore` tự động loại trừ các tệp gốc/dữ liệu cục bộ khi đóng gói triển khai.

Xem chi tiết tại [docs/deploy-vercel.md](docs/deploy-vercel.md).

## Cấu trúc tệp chính

- `index.html`, `src/main.js`, `src/style.css`: phong bì giấy ngà và thiệp chân dung, chuyển cảnh mở liền mạch, chân dung `/images/graduate-hero-v5-sash-layout.jpg`, chương trình có phần chi tiết thu gọn, lịch hẹn, đếm ngược 4 đơn vị theo từng giây, Google Maps, lời nhắn và chia sẻ.
- `public/assets/invitation-v14/graduation-gold-wax-seal.webp`: dấu sáp tốt nghiệp được tạo riêng cho dự án, nền trong suốt; bản PNG gốc được lưu cục bộ trong `outputs/imagegen/v14-originals/`.
- `src/ui/envelope.js`: điều khiển mở/đóng phong bì, tên khách, trạng thái tương tác, bàn phím, chuyển focus và giảm chuyển động; không thêm thư viện ngoài.
- `src/config.js`: thông tin buổi lễ, đường dẫn chân dung `/images/graduate-hero-v5-sash-layout.jpg`, giờ hẹn khách (`09:30–11:30`) và khung chương trình chính thức (`08:00–11:30`, check-in `06:30–07:30`).
- `src/ui/format.js`, `src/ui/calendar.js`, `src/ui/reply.js`, `src/ui/templates.js`: định dạng giờ Việt Nam, xuất lịch `.ics`/Google Calendar, tiện ích sao chép/hộp thoại `<dialog>` và phân tích tham số URL cá nhân hóa.
- `api/`, `server/`, `supabase/`: mã API/lưu trữ RSVP cũ được giữ lại dưới dạng tùy chọn (giao diện hiện tại không gọi các endpoint này).
- `vercel.json`, `.vercelignore`, `.env.example`, `docs/deploy-vercel.md`: cấu hình và tài liệu triển khai Vercel.
- `tests/`: kiểm thử tự động cho giao diện/lịch/cá nhân hóa URL/đếm ngược/xác minh gỡ bỏ composer & RSVP (`invitation.test.js`), cũng như bộ kiểm thử API/Vercel tùy chọn được bảo toàn (`backend.test.js`, `vercel.test.js`).

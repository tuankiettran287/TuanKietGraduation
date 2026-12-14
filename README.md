# Một chương mới — Thiệp mời tốt nghiệp

Thiệp mời tiếng Việt với figure cử nhân 3D cách điệu dựa trên ảnh chân dung được cung cấp. Giao diện do Antigravity triển khai, figure do worker Codex thực hiện, Codex điều phối và tích hợp.

## Chạy trên máy

Yêu cầu Node.js 20.19+ hoặc 22.12+.

```sh
npm install
npm run dev
```

Tạo bản phát hành: `npm run build`. Thư mục `dist/` có thể triển khai trên hosting tĩnh. `npm run preview` để xem bản build. Chạy `npm test` để kiểm tra các luồng định dạng thời gian, lịch và lời hồi âm.

## Cá nhân hóa

Thông tin buổi lễ đã xác nhận hiện được cấu hình trong `src/config.js`:

- Trường & chuyên ngành: Đại học FPT Quy Nhơn — Trí tuệ nhân tạo (Khóa 2026).
- Thời gian bắt đầu: 09:30 Chủ Nhật, 20/12/2026 (`2026-12-20T09:30:00+07:00`, múi giờ Việt Nam GMT+7). Giờ kết thúc (`endDate`) để trống vì chưa có lịch kết thúc chính thức; giao diện chỉ hiển thị giờ bắt đầu (`Từ 09:30`), còn tệp lịch `.ics` và Google Calendar dùng khung giữ lịch tạm 2h30 kèm ghi chú rõ trong phần mô tả sự kiện.
- Địa điểm: Trung tâm Hội nghị tỉnh Gia Lai — 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai, kèm liên kết chỉ đường Google Maps.

Hiện chỉ còn tên tân cử nhân (`name`) và kênh liên hệ/xác nhận (`email`, `rsvpUrl`) — cùng `endDate` nếu có sau này — đang để trống chờ người dùng cung cấp. Khi chưa cấu hình `email` hoặc `rsvpUrl`, hộp thoại phản hồi hoạt động hoàn toàn cục bộ (soạn, sao chép hoặc tải tệp `.txt` trên thiết bị khách, không gửi dữ liệu lên máy chủ). Không có cơ sở dữ liệu khách mời trong bản tĩnh.

Ảnh web nằm ở `public/images/graduate.jpg`, đã được tối ưu dung lượng từ ảnh gốc. Ảnh gốc vẫn giữ nguyên trên máy và được loại khỏi Git để tránh tải lên thêm bản ảnh có độ phân giải cao.

## Figure 3D

Mô hình được dựng từ hình khối 3D thực, gồm khuôn mặt, tóc, kính, mũ tua vàng và áo choàng đen cổ cam viền xanh. Đây là figure nghệ thuật cách điệu, không phải bản quét 3D hay tái tạo khuôn mặt chính xác. Những phần không nhìn thấy trong ảnh được dựng phỏng theo.

Kéo ngang để xoay; các nút bên cạnh figure cho phép đặt lại góc nhìn, ăn mừng và tải mô hình GLB. Khi chọn khung figure bằng bàn phím, dùng phím trái/phải để xoay và Home để đặt lại. Thiết bị không hỗ trợ WebGL hiển thị ảnh thay thế.

Tệp mô hình có sẵn tại `public/models/graduate-figure.glb`. Sau khi thay đổi hình học hoặc vật liệu, chạy `node scripts/export-model.mjs` để tạo lại bản GLB tĩnh.

## Các tệp chính

- `src/main.js`, `src/style.css`: giao diện và tương tác.
- `src/ui/`: xử lý định dạng, lưu lịch và lời nhắn.
- `src/figure.js`: mô hình và sân khấu Three.js.
- `src/config.js`: thông tin cá nhân và buổi lễ.
- `PLAN.md`: kế hoạch và ranh giới triển khai giữa các worker.

Trang mẫu chỉ được dùng để tham khảo mục đích thiệp mời; không dùng tên, địa chỉ, khách mời hoặc nội dung cá nhân từ trang mẫu.

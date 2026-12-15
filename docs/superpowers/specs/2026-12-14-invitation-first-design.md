# Thiệp mời làm trung tâm — Trần Tuấn Kiệt

## Quyết định và ủy quyền

Người dùng đã chọn giao quyết định và triển khai cho Codex: “Cảm giác cái nào tối ưu nhất thì làm cho tôi”. Điều phối chọn hướng thiệp mời làm trung tâm đã đề xuất; không hỏi lại phê duyệt giữa các bước. Antigravity thực hiện thay đổi sản phẩm, Codex viết kế hoạch, điều phối và đánh giá kết quả. Bản đang làm là localhost tại `http://localhost:5173/`.

## Mục đích và tiêu chí thẩm mỹ

Khách nhận một lời mời dành riêng cho mình, nhận ra Kiệt qua chân dung thật, biết lịch và địa điểm, rồi xác nhận tham dự. Hình ảnh phải có cảm giác thiệp mời cá nhân được thiết kế cẩn thận, không giống giao diện công cụ điều khiển mô hình. Hai phiên bản nhân vật trước bị người dùng từ chối dù kiểm thử chức năng qua; vì vậy kiểm tra hình ảnh và ảnh chụp so sánh là điều kiện nghiệm thu riêng.

## Các phương án

1. **Thiệp mời làm trung tâm (được điều phối chọn theo ủy quyền):** ảnh thật và thiệp có tên khách xuất hiện đầu tiên; trải nghiệm 3D tách riêng và tải khi người dùng chọn. Ưu tiên nội dung lời mời và hiệu năng điện thoại.
2. **Sân khấu 3D làm trung tâm:** nhân vật chiếm màn đầu, thiệp nằm cạnh. Không chọn vì đặt chất lượng nhân vật lên toàn bộ trải nghiệm và lặp lại vấn đề đã bị từ chối.

## Bố cục được chọn

- Thanh đầu trang gọn: tên Kiệt, điều hướng thiết yếu, một nút xác nhận.
- Màn đầu: tên người nhận và lời mời có thứ bậc rõ; tên Trần Tuấn Kiệt, chân dung thật được trình bày như ảnh biên tập; ngày 20.12.2026 và giờ 09:30 trong một dải thông tin dễ nhìn. Một hành động chính “Xác nhận tham dự”, một hành động phụ “Lưu lịch”.
- Không đưa thanh điều khiển, tab ảnh/3D hoặc mô hình bị từ chối vào màn đầu. Trên điện thoại: lời chào khách, tên Kiệt/ảnh chân dung, thông tin buổi lễ và hành động xác nhận đều đọc được tự nhiên, tránh khối 3D cao đẩy thiệp xuống dưới.
- Phần địa điểm: tên địa điểm, địa chỉ và bản đồ Google Maps trực tiếp, có đường dẫn mở ngoài.
- Một lời nhắn ngắn của Kiệt, không lặp nội dung lời mời hoặc thông tin lịch.
- Phần xác nhận trực tiếp với các trạng thái lưu thật, đang gửi, lỗi/thử lại, sửa phản hồi.
- Phần trải nghiệm 3D riêng: đóng mặc định, chỉ tải sau thao tác mở; tối đa các điều khiển thiết yếu (đặt lại, xem mặt/góc, tải GLB). Không tự chạy chuyển động khi tải trang.
- Bộ tạo thiệp riêng giữ chức năng và đường dẫn dễ tìm; người nhận không bị buộc đi qua giao diện của chủ thiệp.

## Hình ảnh và màu chữ

Dùng trắng giấy, mực đậm và cam học thuật tiết chế; serif có dấu tiếng Việt cho các dòng thiệp, sans-serif 16px trở lên cho nội dung. Loại bỏ cảm giác khung điều khiển và lưới thẻ dày đặc. Chân dung phải giữ khuôn mặt, kính, tóc, trang phục và tỷ lệ của ảnh gốc; bản cắt nền mới là tài sản ảnh, không được gọi là mô hình 3D.

## Nhân vật 3D: đổi quy trình và tiêu chí

Không coi việc tiếp tục chỉnh vài thông số của đầu/tay procedural cũ là hoàn thành yêu cầu. Ưu tiên pipeline image-to-3D có kết nối sẵn; kiểm tra plugin fal nhưng không tự mua dịch vụ hoặc đòi khóa bí mật trong chat. Phương án không cần dịch vụ trả phí là dùng lưới người chuẩn có giấy phép rõ ràng (MakeHuman CC0), chỉnh cho phù hợp và dùng ảnh tham chiếu làm texture qua UV/projection trong engine. Lưới đầu phải có cấu trúc giải phẫu thật, chất liệu không giống nhựa, mặt nhận diện được theo ảnh, cổ và tay tự nhiên, áo choàng có độ rủ. Nếu chỉ có ảnh render/ảnh cắt nền thì ghi đúng đó là ảnh, không thay lén cho asset xoay được.

Asset mới xuất riêng tại `public/models/graduate-v3.glb`; giữ bản cũ trong lịch sử, không quảng bá nó thành bản mới. Trước khi tích hợp, phải dựng ảnh front/three-quarter/mobile và đối chiếu ảnh gốc. Dùng giấy phép và nguồn asset trong `public/models/ATTRIBUTION.md`. Kiểm tra mắt/kính/mũ/tua, tỷ lệ toàn thân và độ rủ vải thay vì chỉ so con số chiều cao đầu. Trường hợp thiếu quyền kết nối là một giới hạn thực tế phải được báo rõ; không tuyên bố chất lượng ảnh thật khi chưa đạt.

### Quyết định sau rà soát khả thi

Điều phối chọn **tượng chân dung nửa thân** từ đầu/vai có topology giải phẫu chuẩn, kèm mũ, kính, tóc và cổ áo tốt nghiệp. Đây là quyết định theo quyền chọn phương án tối ưu của người dùng: tập trung chất lượng vào khuôn mặt thay vì cố dựng tay khoanh/áo toàn thân từ một ảnh duy nhất. Không tuyên bố ảnh thật hoặc bản quét. Ưu tiên texture tham chiếu gốc qua UV, tránh chồng thêm kính 3D lệch lên kính đã có trong texture. Bản thử tách nền do AI tạo không dùng cho hero do có nguy cơ lệch nhận diện; dùng ảnh gốc trực tiếp.

`src/figure-settings.js` là cấu hình nhẹ, không import Three, xuất `FIGURE_MODEL_URL = '/models/graduate-v3.glb'` và `FIGURE_MODEL_LABEL = 'Tượng chân dung 3D'`. Runtime và tải GLB dùng cùng đường dẫn này, không dùng fallback bản bị từ chối. `mountGraduateScene` tải GLB bằng GLTFLoader và trả Promise khi sẵn sàng hoặc phát trạng thái fallback thật. Trải nghiệm mở trong native dialog; ẩn các nút ăn mừng/tự xoay khỏi giao diện, giữ API nếu cần tương thích.

## Bất biến chức năng và thông tin

- Trần Tuấn Kiệt; Đại học FPT Quy Nhơn; Trí tuệ nhân tạo; 09:30 Chủ Nhật 20/12/2026 GMT+7.
- Trung tâm Hội nghị tỉnh Gia Lai; 01 Nguyễn Tất Thành, phường Quy Nhơn, tỉnh Gia Lai. Bản đồ và liên kết chỉ đường giữ chính xác.
- Không hiển thị “Học vị”. Không bịa giờ kết thúc; lịch vẫn có ghi chú khoảng giữ tạm nếu thiếu `endDate`.
- Mẫu formal/friends/family, URL có `to/template/message`, PNG/SVG, Unicode và chống chèn HTML phải giữ hoạt động.
- POST `/api/rsvp` lưu thật, cùng UUID cập nhật, bản nháp tách khách, lỗi không giả thành công. Không sửa API hoặc xóa dữ liệu khách.
- Không tự gửi thiệp qua email/tin nhắn, không xuất bản thay đổi ra Site cũ.

## Nghiệm thu

Ảnh chụp 1440×1000, 1024×900 và 390×844; không tràn ngang; thư mời và chân dung là điểm chú ý đầu tiên; bản đồ, form và bộ tạo thiệp dễ tìm; hoạt động khi không có WebGL hoặc API tạm lỗi; 3D không tải trước khi mở. Kiểm tra thực tế tải ảnh thiệp, mở URL cá nhân và lưu/sửa phản hồi trên dữ liệu kiểm thử riêng. Kiểm tra hình nhân vật độc lập trước khi tuyên bố đã làm lại thành công.

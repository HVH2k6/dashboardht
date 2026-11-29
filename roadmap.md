# Hà Tĩnh Travel — Dashboard Roadmap & Tiến độ

> Nhật ký phát triển và danh sách các module quản trị của hệ thống `dashboardht` (Vite + React 19 + Ant Design).
> Tài khoản quản trị mặc định: `admin@gmail.com` | Mật khẩu: `1234567` (Role: `Admin`).

---

## Tổng quan tiến độ Dashboard (Phase 0 ➔ Phase 5)

| Phase | Module quản trị | Trạng thái | Ghi chú |
|---|---|---|---|
| **Phase 0 & 2** | Quản lý Người dùng (`/users`), Đăng ký Shop (`/seller-applications`) | ✅ Hoàn thành | Phân quyền Admin / Seller / User, khóa/mở tài khoản |
| **Phase 1** | Ngôn ngữ (`/languages`), Loại địa điểm (`/types`), Danh mục (`/categories`) | ✅ Hoàn thành | Đa ngôn ngữ, Icon cờ, cấu hình hiển thị |
| **Phase 3** | Điểm du lịch (`/attractions`), Đơn vị tính (`/units`), Đánh giá (`/reviews`) | ✅ Hoàn thành | Giờ mở cửa, toạ độ, dịch đa ngôn ngữ |
| **Phase 3** | **Cảnh báo toàn trang (`/alerts`)** | ✅ Mới bổ sung | Thông báo bão lũ, thông tin khẩn cấp theo mức độ |
| **Phase 3** | **Báo cáo vi phạm (`/reports`)** | ✅ Mới bổ sung | Xử lý báo cáo sai thông tin từ du khách |
| **Phase 4** | Bài viết Cẩm nang / Blog (`/blogs`) | ✅ Hoàn thành | Quản lý nội dung, ảnh đại diện, tags |
| **Phase 5** | **Lễ hội truyền thống (`/events`)** | ✅ Mới hoàn thành | Thêm/sửa ngày âm (lunar), ngày dương, lặp hàng năm |
| **Phase 5** | **Không gian trưng bày & Hiện vật (`/exhibits`)** | ✅ Mới hoàn thành | Quản lý gian trưng bày + Hiện vật tủ kính |
| **Phase 5** | **Tích hợp Vbee AIVoice TTS** | ✅ Mới hoàn thành | Chọn giọng đọc Bắc/Trung/Nam (Duy Phương, Ngọc Huyền...), bấm tạo audio nghe thử trực tiếp |

---

## Chi tiết các chức năng đã hoàn thành theo từng Phase

### Phase 0 & 2 — Xác thực, Phân quyền & Người dùng
- [x] **Đăng nhập quản trị (`/login`):** Xác thực qua API `/api/admin-auth/login`, kiểm tra quyền `Admin` hoặc `Seller`.
- [x] **Quản lý Người dùng (`/users`):** Xem danh sách tài khoản, thay đổi quyền (Role), bật/tắt trạng thái hoạt động (`status`).
- [x] **Duyệt Đơn đăng ký cửa hàng (`/seller-applications`):** Duyệt hoặc từ chối hồ sơ người bán, xem giấy tờ/CCCD kinh doanh.
- [x] **Trang dành riêng cho Seller:** Cửa hàng của tôi (`/my-shop`), Sản phẩm (`/my-products`), Quản lý đánh giá (`/my-reviews`).

### Phase 1 & 3 — Dữ liệu du lịch & Bản đồ
- [x] **Ngôn ngữ (`/languages`):** Thêm, sửa mã ngôn ngữ (`vi`, `en`, `ja`, `ko`, `zh`...), bật/tắt ngôn ngữ hoạt động.
- [x] **Loại hình & Danh mục (`/types`, `/categories`):** Cấu hình phân loại điểm du lịch.
- [x] **Điểm du lịch (`/attractions`):** Quản lý chi tiết điểm đến, ảnh đại diện, album ảnh, giờ mở/đóng cửa, giá vé.
- [x] **Đặc sản & Văn hoá nghệ thuật (`/local-specialties`, `/cultural-arts`):** Quản lý món ngon và di sản văn hoá phi vật thể.
- [x] **Đánh giá (`/reviews`):** Xem xét, kiểm duyệt và ẩn/hiện đánh giá của khách du lịch.
- [x] **Cảnh báo toàn trang (`/alerts` - Mới):** Đăng thông báo khẩn cấp, cảnh báo thời tiết bão lũ theo mức độ `info`, `warning`, `danger` ghim trên đầu trang web khách.
- [x] **Báo cáo vi phạm (`/reports` - Mới):** Tiếp nhận phản ánh thông tin sai lệch từ khách du lịch hoặc khiếu nại đánh giá xấu để admin duyệt/bỏ qua.

### Phase 4 — Blog & Cẩm nang du lịch
- [x] **Quản lý Blog (`/blogs`):** Viết bài cẩm nang kinh nghiệm du lịch Hà Tĩnh, upload ảnh bìa, tóm tắt và nội dung bài viết.

### Phase 5 — Lễ hội, Thuyết minh Vbee & Không gian trưng bày
- [x] **Quản lý Lễ hội truyền thống (`/events` - Mới):**
  - Danh sách lễ hội, lọc và xem bản dịch theo từng ngôn ngữ (VI, EN, KO...).
  - Thêm / sửa ngày Âm lịch (`lunar_day`, `lunar_month`) hoặc ngày Dương lịch (`solar_date`).
  - **Tạo Slug riêng biệt theo từng tab ngôn ngữ:**
    - Ngôn ngữ Latin (Tiếng Việt, Tiếng Anh...): tự động tạo slug chữ thường chuẩn SEO (`test-festival`, `le-hoi-den-cho-cui`).
    - Ngôn ngữ phi Latin (Tiếng Hàn, Tiếng Nhật, Tiếng Trung...): tự động mã hóa dạng URI component (`%EB%A6%AC%EA%B7%B8%20...`) chuẩn URL quốc tế giống Wikipedia / Namu.wiki.
    - Nút bấm tái tạo slug tức thì ("Tạo từ tên") riêng cho từng tab ngôn ngữ và nút đồng bộ slug gốc.
  - Component upload ảnh chuyên dụng (`InputImageUpload`): Tải ảnh trực tiếp lên CDN, xem trước (preview modal), đổi ảnh hoặc dán URL thủ công.
  - Gắn lễ hội với Khu di tích tương ứng (`attraction_id`), cài đặt cờ lặp hằng năm (`is_annual`).
- [x] **Không gian trưng bày số (`/exhibits` - Mới):**
  - Quản lý Nhà trưng bày / Bảo tàng thuộc các khu di tích (VD: *Nhà trưng bày hiện vật Khu lưu niệm Nguyễn Du*).
  - **Hỗ trợ đa ngôn ngữ (VI, EN, KO...):** Tabs ngôn ngữ cho Tên và Mô tả không gian, tự động sinh slug từ tên tiếng Việt.
  - Sử dụng component tải ảnh `InputImageUpload` cho ảnh bìa không gian.
  - Quản lý các Gian / Tủ trưng bày (`Exhibit_Zone`) đa ngôn ngữ.
- [x] **Quản lý Hiện vật tủ kính (`/exhibits/:spaceId/items` - Mới):**
  - Quản lý chi tiết: Mã QR code (`ND-001`, `ND-002`...), ảnh chụp sắc nét với `InputImageUpload`, niên đại, chất liệu, phân loại theo gian.
  - **Hỗ trợ đa ngôn ngữ hoàn toàn (VI, EN, KO...):**
    - Tabs ngôn ngữ cho Tên hiện vật, Tóm tắt và Toàn văn bài thuyết minh chi tiết.
    - Danh sách hiện vật hiển thị tag các ngôn ngữ đã được dịch (`VI`, `EN`, `KO`...).
    - Thêm nhanh Gian trưng bày mới với tên đa ngôn ngữ trực tiếp ngay trên trang hiện vật.
  - **Tích hợp Vbee AIVoice trực tiếp trên Dashboard:**
    - Dropdown chọn giọng vùng miền: *Duy Phương (Nam Huế/Miền Trung)*, *Ngọc Huyền (Nữ Hà Nội)*, *Mai Phương*, *Mạnh Dũng*, *Tường Vy (Sài Gòn)*...
    - Nút bấm **"⚡ Tạo giọng đọc tự động"**: tự động lấy bài thuyết minh ở tab ngôn ngữ đang mở (hoặc tiếng Việt), gọi API Vbee chuyển văn bản thành file MP3, tự điền link và thời lượng.
    - Trình phát Audio nghe thử giọng đọc ngay trên form trước khi lưu!

---

## Kế hoạch Phase tiếp theo (Phase 6 ➔ 10)
- **Phase 6:** Quản lý Lịch trình mẫu (`/itineraries`), Cấu hình trợ lý AI.
- **Phase 7:** Quản lý Nhà cung cấp Dịch vụ (`/services`) & Duyệt hồ sơ Hướng dẫn viên du lịch (`/tour-guides`).
- **Phase 8:** Quản lý Gian hàng đối tác nâng cấp (`/shops`) & Đơn hàng liên hệ Zalo.
- **Phase 9:** Kiểm duyệt bài đăng cộng đồng du lịch (`/community-posts`).
- **Phase 10:** Thống kê lượt truy cập, xuất báo cáo PDF/Excel.

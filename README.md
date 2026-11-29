# Dịch Vụ Người Học (DVNH) - Cổng Đăng Ký & Quản Lý Giấy Xác Nhận Sinh Viên

Hệ thống web app trực tuyến toàn diện phục vụ công tác hỗ trợ Học sinh - Sinh viên (HSSV): Đăng ký cấp phát Giấy xác nhận, Giấy chứng nhận, Quản lý sinh viên, Lớp học, Khoa đào tạo, Loại giấy tờ, tích hợp lưu trữ **Google Team Drive** và cơ sở dữ liệu miễn phí, sẵn sàng đồng bộ lên GitHub và deploy lên Vercel.

---

## 🌟 Tính Năng Nổi Bật

### 1. Cổng Sinh Viên (Không cần đăng nhập tài khoản)
- **Tra cứu thông tin theo Mã HSSV:** Sinh viên chỉ cần nhập Mã HSSV (ví dụ: `202500004`, `CNOT-2301`, `NVNH-2401`,...). Hệ thống tự động điền họ tên, ngày sinh, giới tính, lớp, khoa và cơ sở đào tạo.
- **Chọn loại giấy tờ cần cấp:** Xem chi tiết mô tả, thời hạn giải quyết dự kiến (ngày làm việc), mức lệ phí và danh sách giấy tờ minh chứng bắt buộc.
- **Tải lên minh chứng liên quan:** Hỗ trợ upload ảnh CCCD, mẫu đơn vay vốn, lệnh NVQS... tự động lưu trữ lên **Google Team Drive (Shared Drive)** của trường.
- **Nhận Mã hồ sơ duy nhất:** Tự động sinh mã tra cứu chuẩn hóa dạng `HS-YYYYMM-XXXX` (ví dụ: `HS-202611-0001`).
- **Tra cứu tiến độ & Tải giấy hoàn tất:** Sinh viên nhập Mã hồ sơ hoặc Mã HSSV để theo dõi tiến trình 3 bước (Tiếp nhận → Đang xử lý → Sẵn sàng nhận/Đã duyệt). Khi hoàn tất, sinh viên có thể **tải trực tiếp file Giấy xác nhận/chứng nhận điện tử (PDF/Ảnh)** do Nhà trường cấp.

### 2. Cổng Quản Trị (Admin Portal)
- **Bảng điều khiển (Dashboard):** Thống kê số lượng hồ sơ (Chờ tiếp nhận, Đang xử lý, Đã duyệt, Bị từ chối), phân bố đơn theo loại giấy, hồ sơ mới gửi.
- **Quản lý & Phê duyệt hồ sơ (`/admin/ho-so`):**
  - Xem chi tiết đơn, thông tin sinh viên, mục đích xin cấp.
  - Xem/tải các file minh chứng sinh viên đã nộp lên Google Team Drive.
  - Chuyển trạng thái (Tiếp nhận → Đang xử lý → Duyệt / Từ chối).
  - **Upload file Giấy xác nhận / Chứng nhận hoàn tất** lên Google Team Drive để sinh viên tải về.
  - Phản hồi ghi chú chi tiết cho sinh viên.
- **Quản lý Sinh viên (`/admin/sinh-vien`):** Đã nạp sẵn toàn bộ **307 sinh viên** từ dữ liệu thực tế của bạn. Hỗ trợ tìm kiếm, lọc theo lớp, thêm mới, sửa, xóa.
- **Quản lý Lớp học (`/admin/lop`):** Quản lý 18 lớp học thuộc 2 cơ sở (CMT8 & Phan Văn Trị), quản lý niên khóa và khoa trực thuộc.
- **Quản lý Khoa đào tạo (`/admin/khoa`):** Quản lý 5 khoa đào tạo, thông tin liên hệ, văn phòng khoa.
- **Quản lý Loại giấy (`/admin/loai-giay`):** Cấu hình thời hạn xử lý, lệ phí, bật/tắt hiển thị, danh sách giấy tờ yêu cầu nộp kèm.
- **Cài đặt hệ thống & Google Drive (`/admin/cai-dat`):** Kiểm tra trạng thái kết nối Google Team Drive, thông tin liên hệ của trường.

---

## 👥 Dữ Liệu Thực Tế Đã Tích Hợp

Hệ thống đã nạp sẵn danh sách sinh viên thực tế của trường:
- **Cơ sở 4, 5 (648/28 CMT8, P. Nhiêu Lộc, TP.HCM):** Các lớp `DH25A`, `ML26A`, `NH25A`, `NH26A`, `OTO25A`, `OTO26A`, `SD25A`, `SD26A`.
- **Cơ sở 6, 7 (235 Phan Văn Trị, P. Bình Lợi Trung, TP.HCM):** Các lớp `CNOT_K11`, `CNOT_K12`, `CNOT_K13`, `CNOT_K14`, `NVNH_K11`, `NVNH_K12`, `NVNH_K13`, `NVNH_K14`, `QTMMT_K11`, `QTMMT_K12`.
- **6 Loại giấy tờ chuẩn hóa:**
  1. Giấy xác nhận vay vốn Ngân hàng Chính sách Xã hội
  2. Giấy xác nhận tạm hoãn Nghĩa vụ Quân sự
  3. Giấy xác nhận đang là Sinh viên (HSSV)
  4. Giấy chứng nhận tốt nghiệp tạm thời
  5. Cấp Bảng điểm học tập (Bản chính có đóng dấu)
  6. Giấy xác nhận Điểm rèn luyện

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Cục Bộ (Local)

Dự án sử dụng **Next.js 16 (App Router), TypeScript, Tailwind CSS, Prisma 7 và LibSQL/SQLite**:

```bash
# 1. Cài đặt các thư viện (nếu clone về máy mới)
npm install

# 2. Đồng bộ cấu trúc cơ sở dữ liệu SQLite
npx prisma db push

# 3. Nạp dữ liệu mẫu sinh viên và khoa lớp (nếu cơ sở dữ liệu trống)
npm run seed

# 4. Khởi chạy máy chủ phát triển
npm run dev
```

Mở trình duyệt truy cập:
- Cổng Sinh viên: `http://localhost:3000` (hoặc `http://localhost:3001`)
- Cổng Quản trị: `http://localhost:3000/admin` (hoặc `http://localhost:3001/admin`)
- **Tài khoản Admin mặc định:** `admin` / Mật khẩu: `admin123@dvnh`

---

## 📁 Cấu Hình Google Team Drive / Cloud Storage

Hệ thống có cơ chế **Fallback tự động**: Nếu chưa cấu hình Google Drive, file upload sẽ tự động lưu vào thư mục `public/uploads/` trên máy chủ để web app luôn hoạt động trơn tru.

Để kích hoạt lưu trữ trực tiếp lên Google Team Drive của trường:
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/), tạo một Project và kích hoạt **Google Drive API**.
2. Tạo một **Service Account** và tải về file JSON key.
3. Tạo thư mục trên Google Drive (hoặc Google Team Drive/Bộ nhớ dùng chung) và **chia sẻ quyền &ldquo;Content manager&rdquo; hoặc &ldquo;Editor&rdquo;** cho email của Service Account vừa tạo.
4. Mở file `.env` và điền:

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL="your-service-account@your-project.iam.gserviceaccount.com"
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC6...-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_FOLDER_ID="1AbCdEfGhIjKlMnOpQrStUvWxYz" # ID của folder trên thanh URL
```

---

## ☁️ Hướng Dẫn Đồng Bộ GitHub & Deploy Miễn Phí Lên Vercel

### Bước 1: Tạo Database PostgreSQL miễn phí (Neon hoặc Supabase)
Để ứng dụng hoạt động ổn định trên môi trường Serverless của Vercel, hãy sử dụng 1 database PostgreSQL miễn phí:
1. Đăng ký tài khoản miễn phí tại [Neon.tech](https://neon.tech) hoặc [Supabase.com](https://supabase.com).
2. Tạo 1 dự án (Project) mới.
3. Lấy chuỗi kết nối (`Connection String`), ví dụ:
   ```env
   DATABASE_URL="postgresql://username:password@ep-cool-db.us-east-2.aws.neon.tech/neondb?sslmode=require"
   ```

### Bước 2: Đẩy Code lên GitHub
```bash
git add .
git commit -m "feat: hoàn thiện web app Dịch vụ người học"
git branch -M main
git remote add origin https://github.com/TÊN_GITHUB_CỦA_BẠN/TÊN_REPO.git
git push -u origin main
```

### Bước 3: Deploy lên Vercel
1. Đăng nhập [Vercel](https://vercel.com) và chọn **&ldquo;Add New Project&rdquo;** → Import repo GitHub của bạn.
2. Tại mục **Environment Variables**, thêm các biến sau:
   - `DATABASE_URL`: Dán chuỗi kết nối PostgreSQL (từ Neon hoặc Supabase ở Bước 1).
   - `ADMIN_PASSWORD`: Mật khẩu quản trị mong muốn (ví dụ: `admin123@dvnh`).
   - `ADMIN_SESSION_SECRET`: Một chuỗi ký tự bí mật ngẫu nhiên bất kỳ.
   - *(Tùy chọn)*: `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_DRIVE_FOLDER_ID`.
3. Bấm **Deploy**.
4. Sau khi deploy xong, bạn có thể nạp dữ liệu vào Database Neon/Supabase bằng cách chạy từ máy tính:
   ```bash
   # Chạy trên máy bạn với DATABASE_URL trỏ về Neon/Supabase:
   DATABASE_URL="postgresql://..." npx prisma db push
   DATABASE_URL="postgresql://..." npm run seed
   ```

Ứng dụng của bạn đã sẵn sàng hoạt động trực tuyến 24/7!

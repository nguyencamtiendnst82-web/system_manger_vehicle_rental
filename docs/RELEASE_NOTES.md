# RELEASE NOTES – Hệ thống quản lý cho thuê xe

**Phiên bản:** 1.0.0 (20/12/2026)  
**Môn học:** Công nghệ phần mềm – Trường ĐH Sư phạm, ĐH Đà Nẵng – GVHD: Vũ Thị Trà  
**Nhóm:** Nhóm 05 – Dự án 2 "Vehicle Rental", mô-đun 2 "Quản lý" (VR2)  
**Mã nguồn (GitHub):** https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental

---

## 1. Thông tin nhóm và đóng góp

| STT | Họ và tên | Vai trò | Phần việc chính | % đóng góp |
|---|---|---|---|---|
| 1 | Phạm Thị Phương Linh | Trưởng nhóm | Thống kê (service, test, tab web) | 20% |
| 2 | Nguyễn Thị Cẩm Tiên | Thành viên | Quản lý bảo trì (lập lịch, bắt đầu, hoàn thành; service, test, tab web), tài liệu | 20% |
| 3 | Siu Yang Ly | Thành viên | Quản lý xe (thêm, sửa, đổi trạng thái, xóa; tab web) | 20% |
| 4 | Ngô Nguyên Ngọc | Thành viên | Quản lý loại xe (service, test, tab web) | 20% |
| 5 | Phommaket Hatsady | Thành viên | Quản lý nhân viên (thêm, xóa, tìm kiếm; tab web) | 20% |
| | **Tổng** | | | **100%** |

---

## 2. Chức năng của phiên bản

- **Quản lý xe:** thêm, sửa thông tin, đổi trạng thái (`SAN_SANG` ↔ `NGUNG_HOAT_DONG`), xóa an toàn, tìm kiếm theo biển số/màu/loại xe/trạng thái.
- **Quản lý loại xe:** thêm, sửa, xóa (không cho xóa loại xe còn xe).
- **Quản lý bảo trì:** lập lịch (`CHO_BAO_TRI`), bắt đầu (`DANG_BAO_TRI`), hoàn thành (`DA_HOAN_THANH`, ghi chi phí và trả xe về `SAN_SANG` nếu không còn phiếu đang bảo trì).
- **Quản lý nhân viên:** thêm, xóa (không cho xóa nhân viên đã có hợp đồng), tìm kiếm theo họ tên, SĐT, email.
- **Thống kê:** số lượng xe theo đủ 4 trạng thái, chi phí bảo trì theo xe và theo tháng, xếp hạng xe được thuê nhiều nhất (không tính hợp đồng `DA_HUY`).
- **Giao diện web:** 5 tab (Xe, Loại xe, Bảo trì, Nhân viên, Thống kê) chạy bằng Express, mỗi API gọi lại đúng các hàm nghiệp vụ trong `src/chucnang.js` hoặc tầng CRUD.
- **Quy tắc chính:** chỉ xe ở trạng thái `SAN_SANG` mới được cho thuê; `DANG_BAO_TRI` chỉ chuyển qua các hàm bảo trì; các thao tác đổi trạng thái xe và bảo trì chạy trong transaction có khóa dòng (`SELECT ... FOR UPDATE`).

---

## 3. Kết quả kiểm thử

| Loại kiểm thử | Kết quả |
|---|---|
| Unit Test (Jest, mock `src/db.js`) | 84/84 đạt (8 test suite) |
| Kiểm thử tích hợp (MySQL thật, `node --test`) | 76/76 đạt (19 suite) |
| Độ bao phủ (`src/services`, `src/crud`) | Statements: 97.5% / Branches: 86.66% / Functions: 100% / Lines: 98.61% |

---

## 4. Hướng dẫn cài đặt và chạy Source Code

**Yêu cầu:** Node.js `>= 22.18.0`, MySQL 8 đang chạy, Git.

1. Clone mã nguồn và cài thư viện:
   ```cmd
   git clone https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental.git
   cd system_manger_vehicle_rental
   npm install
   ```

2. Tạo tệp `.env` từ `.env.example` và cấu hình biến `DATABASE_URL` theo MySQL trên máy (tài khoản, mật khẩu, cổng):
   ```cmd
   copy .env.example .env
   ```
   Ví dụ:
   ```env
   DATABASE_URL="mysql://root:mat_khau@localhost:3306/manager_vehicle_rent"
   ```

3. Khởi tạo cơ sở dữ liệu, nạp dữ liệu mẫu và kiểm tra kết nối:
   ```cmd
   npm run db:init
   npm run seed
   npm run db:check
   ```

4. Chạy demo CLI hoặc giao diện web:
   ```cmd
   npm run demo
   npm run web
   ```
   Mở trình duyệt tại `http://localhost:3000` (có thể đổi cổng bằng biến môi trường `PORT`).

5. Chạy kiểm thử:
   ```cmd
   npm test
   npm run test:integration
   npm run test:coverage
   ```

**Lưu ý:**
- `npm test` (Unit Test) mock `src/db.js` nên không cần MySQL.
- `npm run test:integration` chạy trên MySQL thật nên yêu cầu đã bật MySQL, chạy `npm run db:init` và `npm run seed`.
- `npm run seed` sẽ xóa dữ liệu cũ trong 8 bảng rồi nạp lại dữ liệu mẫu, chỉ dùng trên cơ sở dữ liệu học tập.
- Không commit/nộp tệp `.env` lên GitHub.

---

## 5. Tài liệu trong gói sản phẩm

1. **Requirement & Design:** `Nhom5_VR2_RequirementDesign_QuanLy.docx`
2. **Source Code:** kho GitHub ở trên (`database/`, `src/`, `web/`)
3. **Unit Test & Báo cáo kiểm thử:** `src/tests/` và `Nhom5_VR2_BaoCao_KiemThu_QuanLy.docx`
4. **Release Notes:** `docs/RELEASE_NOTES.md` (tệp này)

---

## 6. Phạm vi ngoài mô-đun & hạn chế đã biết

- **Ngoài phạm vi (thuộc mô-đun của nhóm khác):** phân quyền và đăng nhập (kể cả việc nhân viên tự cập nhật thông tin cá nhân), đặt hàng / lập hợp đồng thuê, thanh toán và hoàn tiền, tìm xe trống theo ngày thuê cho khách hàng, giao nhận xe, chăm sóc khách hàng.
- **Hạn chế đã biết:**
  - Chưa có đăng nhập/phân quyền nên các hàm và API chưa kiểm tra vai trò người gọi.
  - Trạng thái `DANG_THUE` do mô-đun Đặt hàng / Giao hàng cập nhật, không đặt thủ công trong mô-đun Quản lý.
  - Hiện mới có kiểm thử tự động cho `src/services/` và `src/crud/`, chưa có kiểm thử tự động cho tầng giao diện và API trong `web/`.

# RELEASE NOTES – Module Quản lý (VR2) – Hệ thống quản lý cho thuê xe

**Phiên bản:** 1.0
**Môn học:** Công nghệ phần mềm – Bài cuối kỳ: Xây dựng mô-đun thương mại điện tử
**Giảng viên hướng dẫn:** Vũ Thị Trà
**Nhóm:** Nhóm 05 – Project 2: Vehicle rental – Module 2: Quản lý

---

## 1. Thông tin nhóm: ai làm gì, % đóng góp

| # | Thành viên | Phần phụ trách | Nhánh / Pull Request | % đóng góp |
|---|---|---|---|---|
| 1 | Phạm Thị Phương Linh (trưởng nhóm) | Khung project, schema, seed; Loại xe (mẫu); thống kê xe; review PR; tổng hợp tài liệu | `feature/loai-xe-thong-ke` – PR #… | …% |
| 2 | Nguyễn Thị Cẩm Tiên | Quản lý bảo trì (bắt đầu, hoàn thành, lập lịch); xóa xe an toàn | `feature/bao-tri` – PR #… | …% |
| 3 | Siu Yang Ly | Nhập xe; sửa, xem danh sách và chi tiết xe | `feature/nhap-xe` – PR #… | …% |
| 4 | Ngô Nguyên Ngọc | Cập nhật trạng thái xe | `feature/trang-thai-xe` – PR #… | …% |
| 5 | Phommaket Hatsady | Quản lý nhân viên | `feature/nhan-vien` – PR #… | …% |
| | **Tổng** | | | **100%** |

Ghi chú: cột % đóng góp được điền vào cuối kỳ dựa trên khối lượng thực tế (số commit, số hàm, số test case, tài liệu đã viết). Lịch sử commit và các Pull Request trên GitHub là căn cứ.

Tệp phụ trách (mỗi người một file để lịch sử commit thể hiện rõ phần của từng người):

| Thành viên | Code (`src/services/`) | Test (`src/tests/integration/`) |
|---|---|---|
| Phạm Thị Phương Linh | `shared.js`, `loai-xe.js`, `thong-ke.js` | `loai-xe`, `thong-ke` (và `tests/helpers/db.js`) |
| Nguyễn Thị Cẩm Tiên | `bao-tri.js`, `xoa-xe.js` | `bao-tri`, `xoa-xe` |
| Siu Yang Ly | `xe-them-sua.js` | `xe-them-sua` |
| Ngô Nguyên Ngọc | `trang-thai-xe.js` | `trang-thai-xe` |
| Phommaket Hatsady | `nhan-vien.js` | `nhan-vien` |

## 2. Phạm vi module

**Đã thực hiện (Quản lý):**
- Quản lý loại xe.
- Nhập xe, sửa thông tin, xem danh sách và chi tiết xe.
- Cập nhật trạng thái xe (`SAN_SANG`, `NGUNG_HOAT_DONG`; `DANG_BAO_TRI` qua bảo trì).
- Quản lý bảo trì xe, xóa xe an toàn.
- Quản lý nhân viên.
- Thống kê xe: số xe theo trạng thái, chi phí bảo trì, xe được thuê nhiều.

**Quy tắc chính:** chỉ xe ở trạng thái `SAN_SANG` mới được cho thuê.

**Thuộc nhóm khác (không làm trong module này):** phân quyền, đặt hàng / hợp đồng, thanh toán, tìm kiếm, giao hàng / trả xe, chăm sóc khách hàng.

**Cơ sở dữ liệu:** 8 bảng – `loai_xe`, `xe`, `nhan_vien`, `khach_hang`, `hop_dong`, `thanh_toan`, `bao_tri`, `tinh_trang_tra_xe`.

## 3. Nội dung gói nộp

| Hạng mục | Vị trí | Trạng thái |
|---|---|---|
| 1. Requirement & Design | `docs/` (user story, tiêu chí chấp nhận, ERD, DB script, sơ đồ trạng thái xe) | ☐ |
| 2. Source Code | Repo GitHub, thư mục `src/` và `prisma/` | ☐ |
| 3. Unit Test | `src/tests/` (chạy bằng `npm test`) | ☐ |
| 4. Release Notes | `docs/RELEASE_NOTES.md` (tài liệu này) | ☐ |

## 4. Hướng dẫn chạy Source Code

**Yêu cầu:** Node.js 20 trở lên, MySQL 8.0.16 trở lên, Git.

1. Lấy code:
   ```bash
   git clone https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental.git
   cd system_manger_vehicle_rental
   npm install
   ```
2. Cấu hình: sao chép `.env.example` thành `.env`, điền chuỗi kết nối MySQL (database `manager_vehicle_rent`).
3. Tạo cơ sở dữ liệu và nạp dữ liệu mẫu (lệnh seed xóa dữ liệu cũ, chỉ dùng trên database học tập):
   ```bash
   npx prisma migrate dev
   npx prisma generate
   npx prisma db seed
   ```
4. Chạy thử các chức năng: `node src/demo.js`
5. Chạy test:
   - `npm test`: test mock (Jest), không cần database (không dùng `npx jest` vì dự án dùng ES Module).
   - `npm run test:integration`: test tích hợp trên MySQL thật (cần đã seed).
6. (Tùy chọn) Báo cáo độ phủ cho test mock: `npm test -- --coverage`

## 5. Chức năng và quy tắc nghiệp vụ

| Chức năng | Hàm | Quy tắc chính |
|---|---|---|
| Nhập xe | `addVehicle` | Biển số duy nhất, số chỗ > 0, km ≥ 0, loại xe tồn tại, trạng thái ban đầu `SAN_SANG` |
| Đổi trạng thái xe | `changeVehicleStatus` | Chỉ `SAN_SANG` ↔ `NGUNG_HOAT_DONG`; xe đang thuê hoặc đang bảo trì không đổi được |
| Bảo trì | `startMaintenance`, `completeMaintenance` | Xe không đang thuê; xe → `DANG_BAO_TRI`; hoàn thành thì xe → `SAN_SANG` |
| Thống kê xe | `countVehiclesByStatus`, `getMaintenanceCostByVehicle`, `getMostRentedVehicles` | Chỉ đọc dữ liệu |

Các thao tác ghi dùng transaction và khóa dòng (`SELECT ... FOR UPDATE`) để tránh xung đột khi nhiều người cùng thao tác trên một xe.

## 6. Kiểm thử

- Unit test (`src/tests/*.test.js`): Jest, ES Module, mock Prisma, chạy bằng `npm test`.
- Test tích hợp (`src/tests/integration/*.integration.js`): `node:test` của Node, chạy trên MySQL thật bằng `npm run test:integration`, dùng **query thuần (raw SQL)** để dựng và kiểm tra dữ liệu.
- Mỗi chức năng có tối thiểu 5 test case; mã test (ví dụ `XE01`, `ST03`) đối chiếu với tiêu chí chấp nhận trong tài liệu Requirement & Design.
- Kết quả lần chạy gần nhất: … test pass / … test (điền sau khi chạy lần cuối).

## 7. Hạn chế đã biết

- Chưa có đăng nhập và phân quyền (thuộc module Phân quyền); vai trò nhân viên / quản trị viên chưa được kiểm tra trong module này.
- Chưa có giao diện người dùng; các chức năng chạy qua hàm, script demo và test.
- Việc chuyển xe sang `DANG_THUE` và đưa xe trở lại sau khi trả do module Đặt hàng / Giao hàng đảm nhiệm.

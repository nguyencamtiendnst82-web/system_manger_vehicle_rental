# Hệ Thống Quản Lý Cho Thuê Xe — Module Quản Lý (VR2)

Đồ án cuối kỳ môn **Công nghệ phần mềm** (ĐH Sư phạm Đà Nẵng) — **Nhóm 05**, GVHD: **Vũ Thị Trà**.

Đề tài: Xây dựng mô-đun thương mại điện tử → Project 2 "Vehicle Rental" → module **Quản lý**.

Dự án viết bằng **Node.js + MySQL + Prisma**, chạy bằng dòng lệnh (terminal). **Chưa có** giao diện web, API hay đăng nhập.

---

## 📌 Mục lục
1. [Dự án làm gì?](#1-dự-án-làm-gì)
2. [Cần cài gì trước?](#2-cần-cài-gì-trước)
3. [Hướng dẫn chạy từng bước](#3-hướng-dẫn-chạy-từng-bước)
4. [Chạy kiểm thử (test)](#4-chạy-kiểm-thử-test)
5. [Quy tắc nghiệp vụ](#5-quy-tắc-nghiệp-vụ)
6. [Cấu trúc thư mục](#6-cấu-trúc-thư-mục)
7. [Làm việc nhóm](#7-làm-việc-nhóm)
8. [Gặp lỗi thì làm gì?](#8-gặp-lỗi-thì-làm-gì)

---

## 1. Dự án làm gì?

**Đã làm (module Quản lý):**

| Nhóm chức năng | Hàm chính |
|---|---|
| Quản lý xe | `addVehicle`, `updateVehicle`, `changeVehicleStatus`, `deleteVehicle` |
| Quản lý bảo trì | `scheduleMaintenance`, `startMaintenance`, `startMaintenanceFromPlan`, `completeMaintenance` |
| Quản lý loại xe | `addVehicleType`, `updateVehicleType`, `deleteVehicleType` |
| Quản lý nhân viên | `addEmployee`, `updateEmployee`, `deleteEmployee` |
| Thống kê | `countVehiclesByStatus`, `getMaintenanceCostByVehicle`, `getMaintenanceCostByMonth`, `getMostRentedVehicles` |

**Không làm** (thuộc module của nhóm khác): phân quyền, đặt hàng, thanh toán, tìm kiếm, giao hàng, chăm sóc khách hàng.

**Cơ sở dữ liệu có 8 bảng:** `LOAI_XE`, `XE`, `NHAN_VIEN`, `KHACH_HANG`, `HOP_DONG`, `THANH_TOAN`, `BAO_TRI`, `TINH_TRANG_TRA_XE`.

---

## 2. Cần cài gì trước?

| Phần mềm | Yêu cầu | Kiểm tra bằng lệnh |
|---|---|---|
| Node.js | phiên bản **22.18 trở lên** | `node --version` |
| MySQL hoặc MariaDB (XAMPP dùng được) | đang **bật** (Start) | mở XAMPP, bấm Start ở dòng MySQL |
| Git | bản mới | `git --version` |
| Visual Studio Code | bản mới | — |

> Dùng **CMD** (Command Prompt) hoặc Terminal trong VS Code (chọn *Command Prompt*). Nếu PowerShell báo lỗi chặn `npm.ps1`, đổi sang CMD.

---

## 3. Hướng dẫn chạy từng bước

Làm **lần lượt từ Bước 1 đến Bước 7**. Mỗi bước có dòng "Thành công khi…" để tự kiểm tra.

### Bước 1 — Tải code về
```cmd
git clone https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental.git
cd system_manger_vehicle_rental
code .
```
`code .` mở thư mục trong VS Code. Các lệnh bên dưới gõ trong Terminal của VS Code (menu *Terminal → New Terminal*).

✅ **Thành công khi:** thấy các thư mục `prisma`, `src` trong VS Code.

### Bước 2 — Cài thư viện
```cmd
npm install
```
✅ **Thành công khi:** không báo lỗi đỏ và xuất hiện thư mục `node_modules`.

### Bước 3 — Tạo database rỗng
Bật MySQL (XAMPP → Start). Mở **phpMyAdmin** (hoặc MySQL Workbench) → chạy câu lệnh:
```sql
CREATE DATABASE manager_vehicle_rent CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
✅ **Thành công khi:** thấy database `manager_vehicle_rent` trong danh sách bên trái.

### Bước 4 — Tạo file `.env` (cấu hình kết nối)
1. Trong VS Code, chuột phải file `.env.example` → **Copy**, rồi **Paste** → đổi tên bản sao thành `.env`.
2. Mở `.env`, sửa dòng sau cho đúng máy của bạn:

```env
DATABASE_URL="mysql://root:MAT_KHAU@localhost:3306/manager_vehicle_rent"
```

- XAMPP **không đặt mật khẩu** → viết: `mysql://root:@localhost:3306/manager_vehicle_rent`
- Có mật khẩu → thay `MAT_KHAU`. Nếu mật khẩu có ký tự `@ # / :` thì phải mã hóa URL (ví dụ `@` → `%40`).
- **Không** đưa file `.env` lên Git.

### Bước 5 — Tạo bảng trong database
```cmd
npx prisma generate
npx prisma migrate deploy
```
- `generate`: sinh thư viện Prisma để code kết nối database.
- `migrate deploy`: tạo 8 bảng trong database.

✅ **Thành công khi:** thấy dòng `All migrations have been successfully applied`, và trong phpMyAdmin có 8 bảng.

### Bước 6 — Nạp dữ liệu mẫu
```cmd
npx prisma db seed
```
> ⚠️ Lệnh này **xóa toàn bộ dữ liệu** hiện có rồi nạp lại dữ liệu mẫu. Chỉ chạy trên database học tập này.

✅ **Thành công khi:** không báo lỗi; bảng `xe`, `loai_xe`, `nhan_vien`… có dữ liệu.

### Bước 7 — Kiểm tra kết nối và chạy thử
```cmd
node src/db.js
npm run demo
```
✅ **Thành công khi:** `db.js` báo kết nối thành công; `demo` in kết quả ra màn hình.

---

## 4. Chạy kiểm thử (test)

Có 2 loại test. **Cần xong Bước 1–6 ở trên** trước khi chạy test tích hợp.

### 4.1 Unit test (không cần MySQL)
```cmd
npm test
```
Dùng dữ liệu giả (mock), không đụng database.
> Luôn dùng `npm test`. Không gõ `npx jest` trực tiếp vì sẽ báo lỗi ES Module.

### 4.2 Test tích hợp (chạy trên MySQL thật)
Chạy **tất cả**:
```cmd
npm run test:integration
```
Chạy **một file** (ví dụ phần bảo trì):
```cmd
node --test src/tests/integration/bao-tri.integration.js
```

✅ **Thành công khi:** cuối kết quả có `fail 0`.

Ghi chú:
- Test viết bằng **SQL thuần** (`$queryRaw` / `$executeRaw`).
- Dữ liệu tạo ra khi test có tiền tố `TST-` và tự động được xóa sau khi test xong, **không làm mất dữ liệu mẫu**.
- Phải chạy lần lượt từng file (đã cài sẵn trong `npm run test:integration`) vì các file dùng chung một database.
- Test dùng dữ liệu mẫu (loại xe 1, khách hàng 1, nhân viên 1) → nếu quên Bước 6 test sẽ lỗi.

| File test | Mã test | Kiểm tra |
|---|---|---|
| `xe-them-sua.integration.js` | XE01–XE10 | Nhập / sửa xe |
| `trang-thai-xe.integration.js` | ST01–ST07 | Đổi trạng thái xe |
| `xoa-xe.integration.js` | XE11–XE15 | Xóa xe |
| `bao-tri.integration.js` | BT01–BT21 | Bảo trì |
| `nhan-vien.integration.js` | NV01–NV11 | Nhân viên |
| `loai-xe.integration.js` | LX01–LX10 | Loại xe |
| `thong-ke.integration.js` | TK01–TK07 | Thống kê |

Tổng cộng **71** test tích hợp.

### Bảng lệnh tóm tắt

| Muốn làm gì | Lệnh |
|---|---|
| Cài thư viện | `npm install` |
| Sinh Prisma Client | `npx prisma generate` |
| Tạo bảng | `npx prisma migrate deploy` |
| Nạp dữ liệu mẫu (xóa dữ liệu cũ) | `npx prisma db seed` |
| Kiểm tra kết nối | `node src/db.js` |
| Chạy demo | `npm run demo` |
| Unit test | `npm test` |
| Test tích hợp | `npm run test:integration` |
| Đo coverage | `npm run test:coverage` |

---

## 5. Quy tắc nghiệp vụ

### Trạng thái xe
Mỗi xe có 1 trong 4 trạng thái: `SAN_SANG` (sẵn sàng), `DANG_THUE` (đang thuê), `DANG_BAO_TRI` (đang bảo trì), `NGUNG_HOAT_DONG` (ngừng hoạt động).

```mermaid
stateDiagram-v2
    SAN_SANG --> NGUNG_HOAT_DONG: changeVehicleStatus
    NGUNG_HOAT_DONG --> SAN_SANG: changeVehicleStatus
    SAN_SANG --> DANG_BAO_TRI: startMaintenance
    DANG_BAO_TRI --> SAN_SANG: completeMaintenance
    SAN_SANG --> DANG_THUE: module Đặt hàng / Giao hàng
    DANG_THUE --> SAN_SANG: module Giao hàng (trả xe)
```

- **Chỉ xe `SAN_SANG` mới được cho thuê.**
- Đổi trạng thái bằng tay (`changeVehicleStatus`) chỉ được giữa `SAN_SANG` ↔ `NGUNG_HOAT_DONG`.
- `DANG_THUE` do module Đặt hàng/Giao hàng (nhóm khác) đặt. `DANG_BAO_TRI` chỉ đặt qua các hàm bảo trì.

### Các quy tắc khác
- **Xe:** biển số được chuẩn hóa; số chỗ và số km phải hợp lệ.
- **Bảo trì:** chỉ phiếu đang bảo trì mới hoàn thành được; khi hoàn thành, xe về `SAN_SANG` nếu không còn phiếu bảo trì nào khác đang mở.
- **Nhân viên:** số điện thoại gồm 10 số, bắt đầu bằng 0; email phải đúng định dạng.
- **Thống kê:** `countVehiclesByStatus` luôn trả đủ 4 trạng thái (trạng thái không có xe = 0).
- Các thao tác ghi dữ liệu xe dùng **transaction** và khóa dòng (`SELECT ... FOR UPDATE`) để tránh hai người sửa cùng lúc.

---

## 6. Cấu trúc thư mục

```text
├── .env.example          # Mẫu cấu hình (copy thành .env)
├── package.json
├── prisma.config.ts
├── prisma/
│   ├── schema.prisma     # Định nghĩa 8 bảng
│   ├── seed.js           # Dữ liệu mẫu
│   └── migrations/       # Lịch sử tạo bảng
├── docs/                 # Release Notes, Requirement & Design
├── generated/            # Prisma Client (tự sinh, không sửa tay)
└── src/
    ├── prismaClient.js   # Kết nối Prisma
    ├── db.js             # Kiểm tra kết nối
    ├── demo.js           # Chạy thử trên terminal
    ├── chucnang.js       # Gom các hàm từ services/
    ├── crud/             # CRUD các bảng
    ├── services/         # Nghiệp vụ module Quản lý
    │   ├── shared.js         # Hằng số trạng thái, hàm dùng chung
    │   ├── xe-them-sua.js    # Nhập / sửa xe
    │   ├── trang-thai-xe.js  # Đổi trạng thái xe
    │   ├── bao-tri.js        # Bảo trì
    │   ├── xoa-xe.js         # Xóa xe
    │   ├── nhan-vien.js      # Nhân viên
    │   ├── loai-xe.js        # Loại xe
    │   └── thong-ke.js       # Thống kê
    └── tests/
        ├── helpers/db.js     # Hàm SQL thuần hỗ trợ test, dọn dữ liệu TST-
        ├── integration/      # Test tích hợp (node:test)
        └── *.test.js         # Unit test (Jest mock)
```

---

## 7. Làm việc nhóm

- Mỗi người làm trên **nhánh riêng**, xong tạo **Pull Request** vào `main`.
- **Không** commit: `.env`, `node_modules`, file `.zip`, file tạm của Word (`~$...`).
- Phân công, % đóng góp: xem [`docs/RELEASE_NOTES.md`](docs/RELEASE_NOTES.md).

| Thành viên | Nhánh | Phần phụ trách |
|---|---|---|
| Phạm Thị Phương Linh (nhóm trưởng) | `feature/loai-xe-thong-ke` | Loại xe, thống kê |
| Nguyễn Thị Cẩm Tiên | `feature/bao-tri` | Bảo trì, xóa xe, dựng nền dự án |
| Siu Yang Ly | `feature/nhap-xe` | Nhập / sửa xe |
| Ngô Nguyên Ngọc | `feature/trang-thai-xe` | Đổi trạng thái xe |
| Phommaket Hatsady | `feature/nhan-vien` | Nhân viên |

---

## 8. Gặp lỗi thì làm gì?

| Lỗi | Cách xử lý |
|---|---|
| PowerShell báo `PSSecurityException` / chặn `npm.ps1` | Dùng CMD, hoặc gõ `npm.cmd` / `npx.cmd` thay cho `npm` / `npx` |
| `Access denied for user` | Sai mật khẩu trong `.env` → sửa lại `DATABASE_URL` |
| `ECONNREFUSED` | MySQL chưa bật → mở XAMPP bấm Start |
| `Unknown database` | Chưa tạo database → làm lại Bước 3 |
| `Cannot find module .../client.ts` | Kiểm tra `node --version` ≥ 22.18, rồi chạy `npx prisma generate` |
| `Cannot read properties of undefined (reading 'deleteMany')` khi seed | `prisma/seed.js` còn bảng cũ (`hoan_tien`) → dùng bản seed 8 bảng mới nhất từ `main` |
| Migration lỗi, hoặc database còn bảng cũ `hoan_tien` | Database cũ → tạo database mới và làm lại từ Bước 3, hoặc chạy `npx prisma migrate reset` (xóa hết dữ liệu) |
| Test tích hợp lỗi khóa ngoại / thiếu dữ liệu | Chưa seed → chạy `npx prisma db seed` rồi chạy lại test |
| `npx jest` báo lỗi `import` / ES Module | Dùng `npm test` |

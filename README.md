# Hệ Thống Quản Lý Cho Thuê Xe (Vehicle Rental Management)

## Giao diện admin

Giao diện quản lý xe, danh mục, hãng, tiện ích, hồ sơ khách hàng và nhân
viên, bãi xe, lịch sử xe, mã giảm giá và báo cáo lịch sử. Dùng cơ sở
dữ liệu MySQL/MariaDB đã cấu hình qua `DATABASE_URL`.

```cmd
npx prisma migrate deploy
npm run generate
npm run admin
```

Mở **http://127.0.0.1:3000**. Có thể đổi cổng bằng `ADMIN_PORT`.
Máy chủ chỉ lắng nghe trên máy cục bộ vì giao diện không có đăng nhập
hay phân quyền. Ảnh xe và ảnh giấy tờ được lưu bằng đường dẫn HTTP(S).
Hồ sơ đăng kiểm, bảo dưỡng và sửa chữa chỉ ghi lại sự kiện đã hoàn tất.
Mã giảm giá lưu phần trăm, thời gian hiệu lực và loại xe áp dụng.
Báo cáo dùng giao dịch đã ghi nhận, tổng hợp theo múi giờ Việt Nam.

Nếu cơ sở dữ liệu đã được tạo từ `cauLenhSQL.txt`, xem lưu ý về lịch sử
migration ở mục cài đặt bên dưới trước khi chạy `migrate deploy`.

Dự án quản lý cho thuê xe được xây dựng bằng **Node.js** (ES Modules), kết nối **MySQL/MariaDB** qua **Prisma ORM 7**. Mã nguồn hiện gồm các module CRUD, nghiệp vụ cho thuê xe, chương trình demo chạy trên terminal và bộ kiểm thử tự động.

> **Phạm vi hiện tại:** dự án có giao diện admin web cục bộ và chương trình demo dòng lệnh. Các mục nghiệp vụ bên dưới mô tả module hiện có trong mã nguồn. Giao diện admin chỉ cung cấp các chức năng quản lý và báo cáo lịch sử.

---

## 📌 Mục Lục
1. [Giới Thiệu](#-giới-thiệu)
2. [Công Nghệ Sử Dụng](#-công-nghệ-sử-dụng)
3. [Cấu Trúc Thư Mục](#-cấu-trúc-thư-mục)
4. [Yêu Cầu Hệ Thống](#-yêu-cầu-hệ-thống)
5. [Hướng Dẫn Cài Đặt & Cấu Hình](#-hướng-dẫn-cài-đặt--cấu-hình)
6. [Hướng Dẫn Sử Dụng & Chạy Dự Án](#-hướng-dẫn-sử-dụng--chạy-dự-án)
7. [Quy Trình Nghiệp Vụ Cốt Lõi](#-quy-trình-nghiệp-vụ-cốt-lõi)
8. [Bộ Kiểm Thử Tự Động (Unit Test)](#-bộ-kiểm-thử-tự-động-unit-test)
9. [Xử Lý Một Số Lỗi Thường Gặp](#-xử-lý-một-số-lỗi-thường-gặp)

---

## 📖 Giới Thiệu

Các chức năng đã triển khai hỗ trợ những phần chính của quy trình cho thuê xe:
- Quản lý thông tin xe, tình trạng sẵn sàng, bảo dưỡng.
- Quản lý hồ sơ khách hàng và nhân viên.
- Quản lý vòng đời hợp đồng thuê xe: từ lúc đặt lịch, xác nhận, bàn giao xe cho đến khi trả xe.
- Quản lý thanh toán, theo dõi công nợ hợp đồng.
- Báo cáo và thống kê: Doanh thu theo tháng, thống kê trạng thái xe, chi phí bảo trì.

---

## 🛠 Công Nghệ Sử Dụng

- **Ngôn ngữ & Nền tảng:** Node.js (hỗ trợ chuẩn `import / export` - ES Modules).
- **Cơ sở dữ liệu:** MySQL / MariaDB (Port mặc định: `3306`).
- **ORM (Object Relational Mapping):** Prisma ORM 7 (`@prisma/client`, `@prisma/adapter-mariadb`).
- **Kiểm thử tự động (Unit Test):** Jest kiểm tra điều kiện an toàn trước khi seed database test.
- **Thư viện hỗ trợ:** `dotenv` (quản lý biến môi trường).

---

## 📂 Cấu Trúc Thư Mục

```text
cong_nghe_phan_mem/
├── .env                  # Tạo cục bộ; cấu hình kết nối (không đưa lên Git)
├── .env.example          # Tệp mẫu hướng dẫn cấu hình môi trường
├── package.json          # Quản lý thư viện phụ thuộc và script chạy
├── prisma.config.ts      # Cấu hình Prisma 7 (Prisma CLI tự nhận)
├── .gitignore            # Bỏ qua .env, generated/, node_modules/
├── cauLenhSQL.txt        # Toàn bộ câu lệnh SQL thuần (DDL & DML)
├── README.md             # Tài liệu hướng dẫn sử dụng dự án
│
├── prisma/               # Cấu hình cơ sở dữ liệu Prisma
│   ├── schema.prisma     # Định nghĩa các bảng, cột và quan hệ
│   ├── seed.js           # Nạp dữ liệu mẫu vào database test riêng
│   └── migrations/       # Lịch sử cập nhật cấu trúc database
│
├── docs/
│   └── test-cases.md     # Danh sách/mô tả ca kiểm thử
│
├── generated/            # Mã nguồn Prisma Client tự động sinh ra
│
└── src/                  # Mã nguồn chính của ứng dụng
    ├── prismaClient.js   # Khởi tạo kết nối Prisma tới MySQL
    ├── db.js             # Kiểm tra kết nối cơ sở dữ liệu
    ├── chucnang.js       # Toàn bộ logic nghiệp vụ cốt lõi
    ├── demo.js           # Chương trình chạy thử nghiệm các chức năng
    ├── testDatabaseSafety.js # Kiểm tra URL trước khi seed/xóa dữ liệu test
    │
    ├── crud/             # Tầng CRUD Thêm - Đọc - Sửa - Xóa 9 bảng
    │   ├── index.js      # Gom toàn bộ module CRUD
    │   ├── xe.js         # Thao tác bảng xe
    │   ├── khachHang.js  # Thao tác bảng khách hàng
    │   ├── nhanVien.js   # Thao tác bảng nhân viên
    │   ├── loaiXe.js     # Thao tác bảng loại xe
    │   ├── hopDong.js    # Thao tác bảng hợp đồng
    │   ├── thanhToan.js  # Thao tác bảng thanh toán
    │   ├── hoanTien.js   # Thao tác bảng hoàn tiền
    │   ├── baoTri.js     # Thao tác bảng bảo trì
    │   └── tinhTrangTraXe.js # Thao tác bảng tình trạng trả xe
    │
    └── tests/            # Kiểm thử an toàn database
        └── testDatabaseSafety.test.js # 10 ca (Jest)
```

Thư mục `generated/` được Prisma tạo ra khi chạy `npx prisma generate`; không cần tự tạo hoặc chỉnh sửa thủ công.

---

## 💻 Yêu Cầu Hệ Thống

Trước khi bắt đầu, cần có:
1. **Node.js 22.18 trở lên** và npm. Prisma Client được sinh có file TypeScript được import trực tiếp. Kiểm tra trong Command Prompt (CMD):
   ```cmd
   node --version
   npm --version
   ```
2. **MySQL 8.0.16+ hoặc MariaDB 10.2.1+** để các ràng buộc `CHECK` có hiệu lực. Có thể dùng MySQL Community Server, XAMPP hoặc Laragon.
3. **Git** (nếu clone dự án) và một trình soạn thảo như Visual Studio Code.

Các lệnh bên dưới dùng CMD trên Windows. Nếu dùng PowerShell và gặp lỗi chặn `npm.ps1`/`npx.ps1`, dùng `npm.cmd`/`npx.cmd` thay vì thay đổi Execution Policy.

---

## ⚙️ Hướng Dẫn Cài Đặt & Cấu Hình

### Bước 1: Cài thư viện
Mở CMD tại thư mục gốc dự án:
```cmd
npm install
```

### Bước 2: Tạo database và cấu hình kết nối
Khởi động dịch vụ MySQL/MariaDB, sau đó tạo database rỗng bằng MySQL Workbench, phpMyAdmin hoặc câu lệnh:
```sql
CREATE DATABASE manager_vehicle_rent
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Tạo file `.env` ở thư mục gốc (có thể sao chép `.env.example`) và cấu hình:
```env
DATABASE_URL="mysql://root:mat_khau_cua_ban@localhost:3306/manager_vehicle_rent"
```
Nếu tài khoản không có mật khẩu, dùng `mysql://root:@localhost:3306/manager_vehicle_rent`. Thay user, mật khẩu, host, port và tên database theo máy của bạn. Nếu mật khẩu chứa ký tự đặc biệt như `@`, `#`, `/` hoặc `:`, hãy URL-encode mật khẩu trước khi đưa vào URL. Không chia sẻ hoặc commit `.env`.

### Bước 3: Tạo cấu trúc database
Chọn **một** trong hai cách sau cho database vừa tạo:

**Cách A — Prisma migrations (khuyến nghị khi phát triển):**
```cmd
npx prisma generate
npx prisma migrate deploy
```
Lệnh migration tạo các bảng theo lịch sử trong `prisma/migrations/`. Cách này không tự thêm dữ liệu mẫu.

**Cách B — Tạo database kèm dữ liệu demo bằng SQL:**
Thực thi toàn bộ file `cauLenhSQL.txt` trong MySQL Workbench hoặc công cụ tương đương. File này tạo database `manager_vehicle_rent`, các bảng và dữ liệu mẫu. Chỉ chạy trên database mới/rỗng. Sau đó cấu hình `DATABASE_URL` trỏ tới database này và chạy:
```cmd
npx prisma generate
```
Không chạy `prisma migrate deploy` lên database vừa tạo bằng file SQL: database đó chưa có lịch sử migration của Prisma. Không chạy cả hai cách trên cùng một database.

### Bước 4: Kiểm tra kết nối và chạy demo
```cmd
node src/db.js
npm run demo
```
Nếu chọn Cách A, database có schema nhưng chưa có dữ liệu; demo vẫn chạy nhưng một số danh sách/kết quả sẽ trống. Nếu muốn xem dữ liệu mẫu, chọn Cách B. Lệnh `npm run seed` **chỉ dành cho database kiểm thử riêng** theo hướng dẫn ở phần kiểm thử tích hợp, không dùng để nạp dữ liệu vào database ứng dụng.

---

## 🚀 Hướng Dẫn Sử Dụng & Chạy Dự Án

### 1. Kiểm tra kết nối cơ sở dữ liệu
Lệnh này kiểm tra Node.js có kết nối tới database trong `.env` hay không:
```cmd
node src/db.js
```
* **Thành công:** Chương trình thông báo kết nối thành công và đọc dữ liệu bảng `bao_tri`.
* **Thất bại:** Kiểm tra MySQL đang chạy, database đã được tạo, và `DATABASE_URL` trong `.env` chính xác.

### 2. Chạy thử nghiệm các chức năng (Demo)
Chạy demo trên terminal:
```cmd
npm run demo
```
Demo hiển thị xe sẵn sàng, tìm khách hàng, chi tiết hợp đồng/thanh toán, thống kê trạng thái xe, doanh thu theo tháng, công nợ và cảnh báo xe có nguy cơ trễ. Đây là chương trình đọc dữ liệu mẫu, không phải giao diện ứng dụng.

### 3. Các lệnh thường dùng
| Mục đích | Lệnh |
|---|---|
| Sinh Prisma Client sau khi cài dependencies hoặc thay đổi schema | `npx prisma generate` |
| Áp dụng migration chưa chạy lên database trong `DATABASE_URL` | `npx prisma migrate deploy` |
| Kiểm tra kết nối database | `node src/db.js` |
| Chạy demo terminal | `npm run demo` |
| Chạy unit test | `npm test` |
| Chạy unit test và tạo báo cáo coverage | `npm run test:cov` |

---

## 🔄 Quy Trình Nghiệp Vụ Cốt Lõi

Toàn bộ logic nghiệp vụ được viết trong tệp `src/chucnang.js`:

```mermaid
flowchart LR
    A["1. Đặt xe (createContract)"] --> B["2. Xác nhận (confirmContract)"]
    B --> C["3. Giao xe (handOverVehicle)"]
    C --> D["4. Trả xe (returnVehicle)"]
    B -.-> E["Hủy (cancelContract)"]
    C --> F["Thanh toán & Công nợ (addPayment)"]
```

1. **Tìm xe trống (`findAvailableVehicles`)**: Lọc những xe không bị trùng lịch với hợp đồng khác trong khoảng thời gian khách chọn.
2. **Đặt xe (`createContract`)**: Kiểm tra ngày hợp lệ và ngày trả sau ngày thuê, khách hàng/nhân viên tồn tại, xe không bảo trì/ngừng hoạt động và không trùng lịch (khóa dòng xe khi kiểm tra). Nếu không truyền `tienThue` thì tự tính = số ngày (làm tròn lên) × `loai_xe.giaThueNgay`. Hợp đồng khởi tạo ở `CHO_XAC_NHAN`.
   *Quy tắc đặt xe: xe `DANG_THUE` vẫn đặt được cho khoảng thời gian không trùng lịch (đặt trước); chỉ xe bảo trì/ngừng hoạt động bị chặn.*
3. **Xác nhận (`confirmContract`)**: Chuyển hợp đồng từ `CHO_XAC_NHAN` sang `DA_XAC_NHAN`.
4. **Giao xe (`handOverVehicle`)**: Chuyển trạng thái xe và hợp đồng sang `DANG_THUE`; từ chối nếu xe đang bảo trì hoặc đang được khách khác thuê chưa trả.
5. **Trả xe (`returnVehicle`)**: Tính **phí trả trễ** lưu vào `hop_dong.phiTraTre` (trễ quá 60 phút ân hạn: số giờ trễ làm tròn lên × giá thuê ngày/24 × 1,5). Kiểm tra nhiên liệu 0–100 và số km không nhỏ hơn km hiện tại của xe; ghi `tinh_trang_tra_xe` (mỗi hợp đồng chỉ 1 bản ghi), cập nhật xe về `SAN_SANG` và hợp đồng thành `DA_TRA`.
6. **Hủy hợp đồng (`cancelContract`)**: Chỉ cho phép hủy khi xe chưa được bàn giao. Nếu khách đã thanh toán thì tự tạo khoản **hoàn tiền** (bảng `hoan_tien`): hợp đồng chưa xác nhận hoặc hủy trước giờ thuê ≥ 24h hoàn 100%; hủy muộn hơn hoàn 70% (giữ 30% phí hủy). Trả về `{ hopDong, hoanTien }`.
7. **Thanh toán (`addPayment`, `getContractBalance`)**: Công nợ = tiền thuê + phí trả trễ − (đã thanh toán − đã hoàn); hợp đồng đã hủy không còn nợ. Khóa hợp đồng khi tính công nợ; từ chối số tiền `<= 0`, phương thức không hợp lệ, hợp đồng đã hủy, hoặc số tiền vượt quá số còn nợ.
8. **Bảo trì (`startMaintenance`, `completeMaintenance`)**: Chuyển xe sang `DANG_BAO_TRI` (từ chối nếu xe đang thuê/đang bảo trì/ngừng hoạt động hoặc có hợp đồng sắp tới); khi hoàn thành, chỉ trả xe về `SAN_SANG` nếu không còn phiếu bảo trì mở khác.

### Xe trả trễ và hợp đồng kế tiếp

- **Thời gian đệm 4 giờ** (`TURNAROUND_BUFFER_HOURS`): hai hợp đồng liên tiếp của một xe phải cách nhau ≥ 4 giờ (vệ sinh/kiểm tra xe). Áp dụng cho `findAvailableVehicles`, `createContract`, `reassignVehicle`.
- **Cảnh báo sớm — `getAtRiskContracts()`**: liệt kê hợp đồng sắp tới (chờ xác nhận/đã xác nhận) mà xe chưa kịp sẵn sàng vì hợp đồng đang thuê đã/sắp quá hạn (tính cả đệm). Mỗi dòng có `quaHan`, `soGioTre`, `xeSanSangDuKien`.
- **Đổi xe — `reassignVehicle(maHD, maXeMoi, { nangCapMienPhi })`**: chỉ cho hợp đồng chưa giao; xe mới phải sẵn sàng, không trùng lịch (kể cả đệm), số chỗ không ít hơn xe cũ; xe hạng đắt hơn chỉ được đổi khi `nangCapMienPhi = true`. Tiền thuê giữ nguyên.
- **Hủy do lỗi công ty — `cancelContract(maHD, { loiCongTy: true })`**: luôn hoàn 100%, không áp dụng phí hủy muộn.
- Xe quá hạn vẫn bị chặn giao cho khách mới (`handOverVehicle`); nhân viên xử lý theo thứ tự: đổi xe cùng loại → dời lịch (thỏa thuận với khách) → hủy hoàn 100%. Phí trả trễ của khách trước vẫn được thu khi `returnVehicle`.

> Các tỷ lệ/thời hạn phí trả trễ và hoàn tiền nằm ở hằng số đầu `src/chucnang.js` (`LATE_GRACE_MINUTES`, `LATE_FEE_RATE`, `FULL_REFUND_HOURS`, `LATE_CANCEL_REFUND_RATE`, `TURNAROUND_BUFFER_HOURS`), cần xác nhận lại với yêu cầu thực tế.
>
> **Chưa triển khai:** hoàn tiền thủ công ngoài luồng hủy, hoàn khi trả xe sớm, phân quyền, giao diện người dùng và API HTTP.

---

## 🧪 Bộ Kiểm Thử Tự Động (Unit Test)

Bộ Jest hiện có 10 ca trong `src/tests/testDatabaseSafety.test.js`. Các ca kiểm tra cấu hình URL, xác nhận cho phép xóa, tên database test và cách nhận diện khi URL test trỏ về database ứng dụng. Bộ test chạy độc lập với MySQL.

```cmd
npm test
npm run test:cov
```

### Nạp dữ liệu mẫu trên database test

Tạo một database riêng có token `test` trong tên và áp dụng migrations vào database đó. Khi chạy `npm run seed`, đặt `TEST_DATABASE_URL` tới database test, `ALLOW_DESTRUCTIVE_TEST_DB=YES` và giữ `DATABASE_URL` trỏ tới database ứng dụng để chương trình đối chiếu. Seed xóa dữ liệu trong 9 bảng trước khi nạp lại dữ liệu mẫu.

---

## ❓ Xử Lý Một Số Lỗi Thường Gặp

### 1. PowerShell báo `PSSecurityException` khi chạy `npm` hoặc `npx`
Windows có thể chặn các script `.ps1`. Không cần thay đổi Execution Policy; dùng CMD hoặc gọi trực tiếp:
```powershell
npm.cmd test
npx.cmd prisma generate
```

### 2. Lỗi kết nối CSDL `Access denied for user...` hoặc `ECONNREFUSED`
*   Đảm bảo dịch vụ MySQL đang được bật.
*   Kiểm tra kỹ lại mật khẩu trong file `.env`. Nếu bạn dùng XAMPP mặc định không có mật khẩu, hãy để:
    ```env
    DATABASE_URL="mysql://root:@localhost:3306/manager_vehicle_rent"
    ```

### 3. Lỗi không tìm thấy Prisma Client (`Cannot find module .../client.ts`) hoặc lỗi import `.ts`
*   Kiểm tra `node -v` ≥ 22.18.
*   Chạy lại lệnh sinh mã của Prisma:
    ```cmd
    npx prisma generate
    ```

### 4. Lỗi database chưa có bảng hoặc migration thất bại
* Kiểm tra `DATABASE_URL` đang trỏ đúng database.
* Với database tạo theo Prisma, chạy `npx prisma migrate deploy`.
* Với database đã khởi tạo từ `cauLenhSQL.txt`, không chạy migration Prisma lên database đó; hãy tạo database mới nếu muốn chuyển sang luồng migration.

---

*Chúc bạn học tập và phát triển dự án thành công!*


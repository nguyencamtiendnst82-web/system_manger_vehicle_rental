# Vehicle Rental - Mô-đun 2: Quản lý (VR2)

Hệ thống quản lý cho thuê xe (đồ án cuối kỳ môn Công nghệ phần mềm, Trường Đại học Sư phạm - Đại học Đà Nẵng, Nhóm 05). Mô-đun 2 phụ trách nghiệp vụ quản lý đội xe, loại xe, bảo trì, nhân viên và thống kê vận hành trên Node.js và MySQL.

## Phạm vi

**Trong phạm vi (Mô-đun Quản lý):**
- Quản lý xe (thêm, sửa, đổi trạng thái, xóa an toàn, tìm kiếm xe).
- Quản lý loại xe (thêm, sửa, xóa).
- Quản lý bảo trì xe (lập lịch, bắt đầu, hoàn thành phiếu bảo trì).
- Quản lý nhân viên (thêm, xóa, tìm kiếm).
- Thống kê xe và chi phí bảo trì.
- Giao diện web cho các chức năng trên (xe, loại xe, bảo trì, nhân viên, thống kê).

**Ngoài phạm vi:**
- Phân quyền và đăng nhập (kể cả việc nhân viên tự cập nhật thông tin cá nhân).
- Đặt hàng / tạo hợp đồng thuê xe.
- Thanh toán và hoàn tiền.
- Tìm kiếm xe trống theo ngày thuê dành cho khách hàng.
- Giao nhận xe (giao xe, trả xe).
- Chăm sóc khách hàng (CSKH).

## Công nghệ sử dụng

- **Ngôn ngữ & Runtime:** Node.js ES Modules (`>= 22.18.0`).
- **Cơ sở dữ liệu:** MySQL 8 với thư viện `mysql2/promise` và SQL thuần tham số hóa.
- **Cấu hình môi trường:** `dotenv`.
- **Kiểm thử:** Jest (unit test mock `src/db.js`) và `node --test` (integration test trên MySQL thật).
- **Giao diện web:** Express 4, HTML, CSS và JavaScript thuần (thư mục `web/`).

## Cấu trúc thư mục

```text
system_manger_vehicle_rental/
├── .env.example                 # Mẫu biến môi trường kết nối MySQL
├── package.json                 # Khai báo thư viện và npm scripts
├── README.md                    # Tài liệu hướng dẫn dự án
├── database/
│   ├── schema.sql               # Định nghĩa 8 bảng, index và khóa ngoại MySQL
│   ├── init.js                  # Tạo database (nếu chưa có) và chạy schema.sql
│   ├── reset.js                 # Xóa 8 bảng theo thứ tự khóa ngoại và tạo lại
│   ├── check.js                 # Kiểm tra kết nối MySQL và đọc thử bảng bao_tri
│   └── seed.js                  # Nạp dữ liệu mẫu cho 8 bảng
├── docs/
│   ├── RELEASE_NOTES.md         # Ghi chú phiên bản
│   ├── Nhom5_VR2_RequirementDesign_QuanLy.docx  # Tài liệu yêu cầu và thiết kế
│   └── Nhom5_VR2_BaoCao_KiemThu_QuanLy.docx     # Báo cáo kiểm thử
├── src/
│   ├── db.js                    # Pool mysql2/promise, query, execute, transaction, closePool
│   ├── chucnang.js              # Gom export các hàm nghiệp vụ từ src/services
│   ├── demo.js                  # Kịch bản chạy thử CRUD và thống kê
│   ├── crud/                    # Tầng CRUD thô cho từng bảng
│   │   ├── index.js             # Gom export loaiXe, xe, nhanVien, khachHang, baoTri
│   │   ├── baoTri.js            # CRUD bảng bao_tri
│   │   ├── khachHang.js         # CRUD bảng khach_hang
│   │   ├── loaiXe.js            # CRUD bảng loai_xe
│   │   ├── nhanVien.js          # CRUD bảng nhan_vien
│   │   └── xe.js                # CRUD bảng xe
│   ├── services/                # Tầng xử lý nghiệp vụ theo chức năng
│   │   ├── shared.js            # Hằng số VEHICLE_STATUSES, getVehicleOrThrow, lockVehicle
│   │   ├── xe-them-sua.js       # Thêm và sửa thông tin xe
│   │   ├── trang-thai-xe.js     # Đổi trạng thái xe thủ công
│   │   ├── xoa-xe.js            # Xóa xe an toàn
│   │   ├── tim-kiem-xe.js       # Tìm kiếm xe theo biển số, màu, loại xe, trạng thái
│   │   ├── loai-xe.js           # Thêm, sửa, xóa loại xe
│   │   ├── bao-tri.js           # Lập lịch, bắt đầu và hoàn thành bảo trì
│   │   ├── nhan-vien.js         # Thêm, xóa, tìm kiếm nhân viên
│   │   └── thong-ke.js          # Thống kê trạng thái xe, bảo trì và lượt thuê
│   └── tests/
│       ├── helpers/db.js        # Hàm dựng và dọn dữ liệu cho test tích hợp
│       ├── chucnang.test.js     # Unit test src/chucnang.js
│       ├── crud.test.js         # Unit test src/crud/*
│       ├── loai-xe.test.js      # Unit test src/services/loai-xe.js
│       ├── nhan-vien.test.js    # Unit test src/services/nhan-vien.js
│       ├── thong-ke.test.js     # Unit test src/services/thong-ke.js
│       ├── trang-thai-xe.test.js # Unit test src/services/trang-thai-xe.js
│       ├── xe-them-sua.test.js  # Unit test src/services/xe-them-sua.js
│       ├── tim-kiem-xe.test.js  # Unit test src/services/tim-kiem-xe.js
│       └── integration/         # Test tích hợp chạy trên MySQL thật
│           ├── bao-tri.integration.js
│           ├── loai-xe.integration.js
│           ├── nhan-vien.integration.js
│           ├── thong-ke.integration.js
│           ├── tim-kiem-xe.integration.js
│           ├── trang-thai-xe.integration.js
│           ├── xe-them-sua.integration.js
│           └── xoa-xe.integration.js
└── web/
    ├── server.js                # Máy chủ Express (npm run web, cổng 3000)
    ├── routes/                  # API routes (/api/xe, loai-xe, bao-tri, nhan-vien, thong-ke)
    └── public/                  # Giao diện web quản trị (5 tab)
```

## Cơ sở dữ liệu

Hệ thống sử dụng 8 bảng trong database `manager_vehicle_rent`:

- `LOAI_XE`: Lưu thông tin loại xe (`maLoaiXe`, `tenLoaiXe`, `hangXe`).
- `XE`: Lưu thông tin xe, biển số, số km, số chỗ và trạng thái hiện tại.
- `NHAN_VIEN`: Lưu thông tin nhân viên phụ trách hợp đồng.
- `KHACH_HANG`: Lưu thông tin khách hàng thuê xe (liên kết khóa ngoại từ hợp đồng).
- `HOP_DONG`: Lưu hợp đồng thuê xe giữa khách hàng, nhân viên và xe.
- `THANH_TOAN`: Lưu các giao dịch thanh toán của hợp đồng.
- `BAO_TRI`: Lưu phiếu lịch và quá trình bảo trì, chi phí bảo trì của từng xe.
- `TINH_TRANG_TRA_XE`: Lưu biên bản tình trạng, nhiên liệu, số km khi trả xe.

```mermaid
erDiagram
    LOAI_XE ||--o{ XE : "phan loai"
    XE ||--o{ BAO_TRI : "co phieu"
    XE ||--o{ HOP_DONG : "duoc thue"
    KHACH_HANG ||--o{ HOP_DONG : "ky"
    NHAN_VIEN ||--o{ HOP_DONG : "phu trach"
    HOP_DONG ||--o{ THANH_TOAN : "co"
    HOP_DONG ||--o{ TINH_TRANG_TRA_XE : "ghi nhan"

    LOAI_XE {
        int maLoaiXe PK
        varchar tenLoaiXe
        varchar hangXe
    }
    XE {
        int maXe PK
        int maLoaiXe FK
        varchar bienSoXe UK
        varchar mauXe
        int soKmDaChay
        enum trangThai
        int soCho
    }
    BAO_TRI {
        int maBT PK
        int maXe FK
        text noiDung
        date ngayBatDau
        date ngayKetThuc
        decimal chiPhi
        enum trangThai
    }
    NHAN_VIEN {
        int maNV PK
        varchar hoTen
        varchar SDT
        varchar email
    }
    KHACH_HANG {
        int maKH PK
        varchar hoTen
        varchar SDT
        varchar email
        varchar CCCD UK
        varchar bangLai
        varchar diaChi
    }
    HOP_DONG {
        int maHD PK
        int maKH FK
        int maXe FK
        int maNV FK
        datetime ngayThue
        datetime ngayTra
        datetime ngayTraThucTe
        decimal tienThue
        enum trangThai
    }
    THANH_TOAN {
        int maTT PK
        int maHD FK
        decimal soTien
        enum phuongThuc
        datetime ngayTT
    }
    TINH_TRANG_TRA_XE {
        int maTinhTrang PK
        int maHD FK
        datetime ngayTra
        text tinhTrangXe
        int mucNhienLieu
        int soKmThucTe
        text ghiChu
    }
```

## Cài đặt & chạy

1. Cài đặt sẵn Node.js (`>= 22.18.0`) và MySQL 8 đang chạy trên máy.
```cmd
node -v
```

2. Clone mã nguồn về máy và di chuyển vào thư mục dự án.
```cmd
git clone https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental.git
cd system_manger_vehicle_rental
```

3. Cài đặt các thư viện phụ thuộc.
```cmd
npm install
```

4. Tạo tệp `.env` từ `.env.example` và điền thông tin kết nối MySQL của bạn.
```cmd
copy .env.example .env
```
```env
DATABASE_URL="mysql://root:mat_khau@localhost:3306/manager_vehicle_rent"
```

5. Khởi tạo database và tạo đủ 8 bảng từ `database/schema.sql`.
```cmd
npm run db:init
```

6. Nạp dữ liệu mẫu vào database (lưu ý: lệnh này sẽ xóa dữ liệu cũ trong 8 bảng trước khi nạp lại).
```cmd
npm run seed
```

7. Kiểm tra kết nối MySQL và đọc thử bảng `bao_tri`.
```cmd
npm run db:check
```

8. Chạy kịch bản demo đọc dữ liệu CRUD và thống kê.
```cmd
npm run demo
```

9. Chạy giao diện web.
```cmd
npm run web
```
Mở trình duyệt tại http://localhost:3000 (có thể đổi cổng bằng biến môi trường `PORT`).

## Chức năng

**Xe:**
- `addVehicle({ maLoaiXe, bienSoXe, mauXe, soKmDaChay = 0, soCho })` (`src/services/xe-them-sua.js`): nhập xe mới, chuẩn hóa biển số (bỏ khoảng trắng, viết hoa) và chặn trùng, kiểm tra số chỗ là số nguyên dương, số km >= 0, loại xe tồn tại; xe mới luôn có trạng thái `SAN_SANG`.
- `updateVehicle(maXe, data)` (`src/services/xe-them-sua.js`): sửa loại xe, biển số, màu, số km (không được nhỏ hơn số km hiện tại) và số chỗ trong transaction có khóa dòng; không đổi trạng thái qua hàm này (dùng `changeVehicleStatus`).
- `changeVehicleStatus(maXe, trangThai)` (`src/services/trang-thai-xe.js`): đổi trạng thái xe thủ công giữa `SAN_SANG` và `NGUNG_HOAT_DONG` trong transaction có khóa dòng.
- `deleteVehicle(maXe)` (`src/services/xoa-xe.js`): xóa xe khi xe không đang thuê, chưa có hợp đồng và chưa có phiếu bảo trì.
- `searchVehicles({ keyword, maLoaiXe, trangThai })` (`src/services/tim-kiem-xe.js`): tìm xe theo biển số hoặc màu, lọc theo loại xe và trạng thái (đều tùy chọn), trả kèm tên loại và hãng xe.

**Loại xe (`src/services/loai-xe.js`):**
- `addVehicleType({ tenLoaiXe, hangXe })`: thêm loại xe mới, kiểm tra rỗng và chặn trùng cặp tên loại + hãng xe.
- `updateVehicleType(maLoaiXe, data)`: cập nhật tên loại hoặc hãng xe, kiểm tra không trùng loại xe khác.
- `deleteVehicleType(maLoaiXe)`: xóa loại xe khi không còn xe nào thuộc loại này.

**Bảo trì (`src/services/bao-tri.js`):**
- `scheduleMaintenance(maXe, noiDung, ngayBatDau, chiPhi)`: lập lịch bảo trì (`CHO_BAO_TRI`), chưa đổi trạng thái xe.
- `startMaintenance(maXe, noiDung, chiPhi)`: mở phiếu bảo trì ngay (`DANG_BAO_TRI`) và chuyển xe sang `DANG_BAO_TRI`.
- `startMaintenanceFromPlan(maBT)`: chuyển phiếu đã lập lịch (`CHO_BAO_TRI`) sang `DANG_BAO_TRI` và đưa xe vào `DANG_BAO_TRI`.
- `completeMaintenance(maBT, chiPhi)`: đóng phiếu bảo trì (`DA_HOAN_THANH`), cập nhật chi phí và đưa xe về `SAN_SANG` nếu không còn phiếu `DANG_BAO_TRI`.

**Nhân viên (`src/services/nhan-vien.js`):**
- `addEmployee({ hoTen, SDT, email })`: thêm nhân viên mới, kiểm tra họ tên, định dạng số điện thoại (`0xxxxxxxxx`) và email.
- `deleteEmployee(maNV)`: xóa nhân viên khi nhân viên chưa có hợp đồng nào.
- `searchEmployees({ keyword })`: tìm nhân viên theo họ tên, số điện thoại hoặc email; không có từ khóa thì trả về tất cả.

**Thống kê (`src/services/thong-ke.js`):**
- `countVehiclesByStatus()`: thống kê số lượng xe theo đủ 4 trạng thái.
- `getMaintenanceCostByVehicle()`: tổng hợp số lần và tổng chi phí bảo trì theo từng xe.
- `getMaintenanceCostByMonth(year)`: thống kê số lần và chi phí bảo trì theo từng tháng trong năm theo `ngayBatDau`.
- `getMostRentedVehicles(top)`: xếp hạng các xe được thuê nhiều nhất (không tính hợp đồng `DA_HUY`).

## Giao diện web

Chạy bằng `npm run web`, mở http://localhost:3000. Giao diện gồm 5 tab:
- **Xe:** tìm kiếm theo biển số, màu, loại xe, trạng thái; thêm, sửa, xóa xe; ngừng hoạt động hoặc cho hoạt động lại.
- **Loại xe:** thêm, sửa, xóa loại xe.
- **Bảo trì:** lập lịch, bắt đầu và hoàn thành bảo trì.
- **Nhân viên:** thêm, xóa, tìm kiếm nhân viên.
- **Thống kê:** số xe theo trạng thái, chi phí bảo trì theo xe và theo tháng, xe được thuê nhiều nhất.

Mỗi API trong `web/routes/` chỉ gọi lại hàm nghiệp vụ trong `src/chucnang.js` hoặc tầng CRUD.

## Sơ đồ trạng thái xe & quy tắc nghiệp vụ

```mermaid
stateDiagram-v2
    [*] --> SAN_SANG
    SAN_SANG --> NGUNG_HOAT_DONG : changeVehicleStatus
    NGUNG_HOAT_DONG --> SAN_SANG : changeVehicleStatus
    SAN_SANG --> DANG_BAO_TRI : startMaintenance / startMaintenanceFromPlan
    DANG_BAO_TRI --> SAN_SANG : completeMaintenance (het phieu mo)
    SAN_SANG --> DANG_THUE : Mo-dun Dat hang / Giao hang
    DANG_THUE --> SAN_SANG : Mo-dun Giao hang (tra xe)
```

**Quy tắc nghiệp vụ chính:**
- Chỉ xe ở trạng thái `SAN_SANG` mới được cho thuê.
- Đổi trạng thái thủ công qua `changeVehicleStatus` chỉ cho phép chuyển qua lại giữa `SAN_SANG` và `NGUNG_HOAT_DONG`.
- Trạng thái `DANG_THUE` do mô-đun Đặt hàng / Giao hàng cập nhật, không đặt thủ công trong mô-đun Quản lý.
- Trạng thái `DANG_BAO_TRI` chỉ chuyển qua các hàm bảo trì (`startMaintenance`, `startMaintenanceFromPlan`) và chỉ trở về `SAN_SANG` qua `completeMaintenance` khi không còn phiếu `DANG_BAO_TRI` nào khác.
- Các thao tác đổi trạng thái, sửa, xóa xe và bảo trì chạy trong transaction, khóa dòng xe bằng `SELECT ... FOR UPDATE`.

## Kiểm thử

```cmd
npm test
```

```cmd
npm run test:integration
```

```cmd
npm run test:coverage
```

Ghi chú: Unit test (`npm test`) mock `src/db.js` nên không cần MySQL; test tích hợp (`npm run test:integration`) chạy trên MySQL thật nên yêu cầu MySQL đang bật và đã chạy `npm run db:init` cùng `npm run seed`. Chạy các lệnh trên để xem số liệu kết quả và độ bao phủ thực tế.

- `src/tests/chucnang.test.js`: Unit test cho `src/chucnang.js`.
- `src/tests/crud.test.js`: Unit test cho các module CRUD trong `src/crud/`.
- `src/tests/loai-xe.test.js`: Unit test cho `src/services/loai-xe.js`.
- `src/tests/nhan-vien.test.js`: Unit test cho `src/services/nhan-vien.js`.
- `src/tests/thong-ke.test.js`: Unit test cho `src/services/thong-ke.js`.
- `src/tests/trang-thai-xe.test.js`: Unit test cho `src/services/trang-thai-xe.js`.
- `src/tests/xe-them-sua.test.js`: Unit test cho `src/services/xe-them-sua.js`.
- `src/tests/tim-kiem-xe.test.js`: Unit test cho `src/services/tim-kiem-xe.js`.
- `src/tests/integration/bao-tri.integration.js`: Test tích hợp cho `src/services/bao-tri.js`.
- `src/tests/integration/loai-xe.integration.js`: Test tích hợp cho `src/services/loai-xe.js`.
- `src/tests/integration/nhan-vien.integration.js`: Test tích hợp cho `src/services/nhan-vien.js`.
- `src/tests/integration/thong-ke.integration.js`: Test tích hợp cho `src/services/thong-ke.js`.
- `src/tests/integration/trang-thai-xe.integration.js`: Test tích hợp cho `src/services/trang-thai-xe.js`.
- `src/tests/integration/xe-them-sua.integration.js`: Test tích hợp cho `src/services/xe-them-sua.js`.
- `src/tests/integration/tim-kiem-xe.integration.js`: Test tích hợp cho `src/services/tim-kiem-xe.js`.
- `src/tests/integration/xoa-xe.integration.js`: Test tích hợp cho `src/services/xoa-xe.js`.

## Thành viên nhóm

| STT | Họ tên |
|---|---|
| 1 | Phạm Thị Phương Linh (Trưởng nhóm) |
| 2 | Nguyễn Thị Cẩm Tiên |
| 3 | Siu Yang Ly |
| 4 | Ngô Nguyên Ngọc |
| 5 | Phommaket Hatsady |

## Giảng viên hướng dẫn

Vũ Thị Trà

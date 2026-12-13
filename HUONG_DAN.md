# HƯỚNG DẪN LÀM VIỆC NHÓM – Module Quản lý (VR2) – Vehicle Rental

Tài liệu dành cho 5 thành viên Nhóm 05. Đọc hết một lượt trước khi bắt đầu.

## 1. Phạm vi module Quản lý

Chỉ làm: **xe, loại xe, bảo trì, nhân viên, thống kê xe**.
Không làm (thuộc nhóm khác): phân quyền, đặt hàng / hợp đồng, thanh toán, tìm kiếm, giao hàng / trả xe, chăm sóc khách hàng.

Cơ sở dữ liệu có đúng **8 bảng** như trong báo cáo giữa kỳ: `loai_xe`, `xe`, `nhan_vien`, `khach_hang`, `hop_dong`, `thanh_toan`, `bao_tri`, `tinh_trang_tra_xe`. Module Quản lý không tạo, sửa, xóa dữ liệu ở `hop_dong`, `thanh_toan`, `tinh_trang_tra_xe`.

Quy tắc chung: **chỉ xe có trạng thái `SAN_SANG` mới được cho thuê.** Module Quản lý đảm bảo trạng thái xe đúng; việc chuyển xe sang `DANG_THUE` do nhóm Đặt hàng / Giao hàng đảm nhiệm.

## 2. Chuẩn bị máy

- Node.js 20 trở lên, Git, VS Code.
- MySQL 8.0.16 trở lên (hoặc XAMPP), đang chạy ở `localhost:3306`.

## 3. Lấy code về và chạy lần đầu

```bash
git clone https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental.git
cd system_manger_vehicle_rental
git checkout refactor/quan-ly-xe        # nhánh nền hiện tại (sau khi merge vào main thì dùng main)
npm install
```

1. Sao chép `.env.example` thành `.env`, điền chuỗi kết nối MySQL của máy mình (user, mật khẩu, tên database `manager_vehicle_rent`).
2. Tạo bảng và nạp dữ liệu mẫu:
   ```bash
   npx prisma migrate dev
   npx prisma generate
   npx prisma db seed
   ```
3. Chạy thử test và demo:
   ```bash
   npm test                    # test mock (Jest), không cần DB
   npm run test:integration    # test tích hợp trên MySQL thật (cần đã seed)
   node src/demo.js
   ```

Nếu `npm test` báo lỗi "Must use import to load ES Module" thì đang gõ `npx jest`. Luôn dùng `npm test` (đã kèm cờ `--experimental-vm-modules`).

Cảnh báo: `npx prisma db seed` **xóa toàn bộ dữ liệu cũ** rồi nạp lại. Chỉ chạy trên database học tập của máy mình.

## 4. Cấu trúc thư mục

```
prisma/schema.prisma     8 bảng
prisma/seed.js           dữ liệu mẫu
prisma/migrations/       migration init (đã commit)
src/prismaClient.js      kết nối Prisma
src/crud/                CRUD thô của từng bảng (xe.js, loaiXe.js, baoTri.js, nhanVien.js, ...)
src/chucnang.js          chỉ re-export các service (không viết code nghiệp vụ ở đây)
src/services/           nghiệp vụ có kiểm tra quy tắc, mỗi người một file (xem mục 6)
src/demo.js              chạy thử các chức năng
src/tests/               test mock (Jest, đuôi .test.js)
src/tests/integration/   test tích hợp trên DB thật (node:test, đuôi .integration.js)
docs/                    tài liệu (Requirement & Design, Release Notes)
```

Mẫu để làm theo: chức năng **Loại xe** do nhóm trưởng làm đầu tiên (CRUD trong `crud/loaiXe.js`, test kèm theo). Xem mẫu đó rồi làm tương tự cho phần của mình.

## 5. Quy trình Git (bắt buộc, mỗi người một nhánh)

```bash
git checkout refactor/quan-ly-xe
git pull
git checkout -b feature/<ten-chuc-nang>      # tên nhánh xem bảng phân công ở mục 6
# ... viết code + test ...
git add src docs
git commit -m "feat(xe): them chuc nang nhap xe"
git push -u origin feature/<ten-chuc-nang>
```

Sau đó vào GitHub mở **Pull Request** từ nhánh của mình vào `refactor/quan-ly-xe`, nhờ nhóm trưởng review rồi mới merge.

Quy ước commit: `feat(...)` thêm chức năng, `test(...)` thêm test, `fix(...)` sửa lỗi, `docs(...)` tài liệu.
Mỗi người commit bằng đúng tài khoản GitHub của mình; lịch sử commit và PR là bằng chứng đóng góp trong Release Notes.

Tránh xung đột: mỗi người chỉ sửa **file service và file test của mình** (xem bảng ở mục 6); `src/chucnang.js` chỉ re-export, không thêm code vào đó; `src/services/shared.js` và `src/tests/helpers/db.js` do nhóm trưởng quản lý. Nếu cần sửa file của người khác thì nhắn họ. Nếu Git báo conflict thì giữ cả hai đoạn code rồi commit lại. Không commit `.env`, `node_modules`, file zip hay file Word tạm (`~$...`).

## 6. Phân công

| # | Thành viên | Chức năng | Nhánh Git |
|---|---|---|---|
| 1 | Phạm Thị Phương Linh (trưởng nhóm) | Khung project, schema, seed; mẫu Loại xe; thống kê xe; review PR; tổng hợp Release Notes | `feature/loai-xe-thong-ke` |
| 2 | Nguyễn Thị Cẩm Tiên | Quản lý bảo trì; xóa xe an toàn | `feature/bao-tri` |
| 3 | Siu Yang Ly | Nhập xe; sửa, xem danh sách, chi tiết xe | `feature/nhap-xe` |
| 4 | Ngô Nguyên Ngọc | Cập nhật trạng thái xe | `feature/trang-thai-xe` |
| 5 | Phommaket Hatsady | Quản lý nhân viên | `feature/nhan-vien` |

### File của từng người

| Thành viên | File code (`src/services/`) | File test (`src/tests/integration/`) |
|---|---|---|
| Phạm Thị Phương Linh | `shared.js`, `loai-xe.js`, `thong-ke.js` | `loai-xe.integration.js`, `thong-ke.integration.js`, `helpers/db.js` (thư mục `tests/helpers/`) |
| Nguyễn Thị Cẩm Tiên | `bao-tri.js`, `xoa-xe.js` | `bao-tri.integration.js`, `xoa-xe.integration.js` |
| Siu Yang Ly | `xe-them-sua.js` | `xe-them-sua.integration.js` |
| Ngô Nguyên Ngọc | `trang-thai-xe.js` | `trang-thai-xe.integration.js` |
| Phommaket Hatsady | `nhan-vien.js` | `nhan-vien.integration.js` |

### Yêu cầu chi tiết từng chức năng

**Nhập xe (Ly)** – `addVehicle`, `updateVehicle`
- Biển số không được trống, không trùng (tự viết hoa, bỏ khoảng trắng đầu cuối).
- Số chỗ là số nguyên dương; số km đã chạy là số nguyên ≥ 0 (mặc định 0).
- Loại xe phải tồn tại. Xe mới luôn có trạng thái `SAN_SANG`.
- `updateVehicle`: sửa màu, số km, số chỗ, loại xe; không dùng hàm này để đổi trạng thái; sửa biển số không được trùng xe khác.

**Cập nhật trạng thái xe (Ngọc)** – `changeVehicleStatus`
- Chỉ cho đổi tay `SAN_SANG` ↔ `NGUNG_HOAT_DONG`.
- Xe `DANG_THUE`: không được đổi. Xe `DANG_BAO_TRI`: phải hoàn thành phiếu bảo trì trước.
- Không cho đặt tay `DANG_THUE` (do nhóm Đặt hàng / Giao hàng) và `DANG_BAO_TRI` (đi qua `startMaintenance`).
- Đổi sang đúng trạng thái hiện tại thì báo lỗi; xe không tồn tại thì báo lỗi.

**Quản lý bảo trì (Tiên)** – `startMaintenance`, `completeMaintenance`, lập lịch `CHO_BAO_TRI`, `deleteVehicle`
- Bắt đầu bảo trì: xe không đang thuê, không ngừng hoạt động; tạo phiếu `DANG_BAO_TRI`, xe → `DANG_BAO_TRI`.
- Hoàn thành: phiếu → `DA_HOAN_THANH`, ghi ngày kết thúc và chi phí; nếu xe không còn phiếu mở thì xe → `SAN_SANG`.
- Lập lịch bảo trì (phiếu `CHO_BAO_TRI`, chưa đổi trạng thái xe) và bắt đầu bảo trì từ phiếu đó.
- `deleteVehicle`: chỉ xóa khi xe chưa có hợp đồng và chưa có phiếu bảo trì; ngược lại báo lỗi rõ ràng.
- Xem lịch sử bảo trì theo xe (`crud/baoTri.getByVehicle`).

**Quản lý nhân viên (Hatsady)** – `crud/nhanVien.js`, `addEmployee`, `updateEmployee`, `deleteEmployee`
- Họ tên không trống; SĐT (nếu nhập) gồm 10 chữ số, bắt đầu bằng 0; email (nếu nhập) đúng định dạng.
- Không xóa nhân viên đã có hợp đồng; báo lỗi rõ ràng.

**Thống kê xe + khung + Loại xe (Linh)**
- Số xe theo trạng thái; chi phí bảo trì theo xe và theo tháng; xe được thuê nhiều nhất (chỉ đọc dữ liệu hợp đồng).
- Loại xe: thêm, sửa, xem; không xóa loại xe còn xe.

## 7. Viết test (bắt buộc cho mọi chức năng)

- Mỗi chức năng có file test tích hợp riêng: `src/tests/integration/<ten>.integration.js`.
- Chạy một file: `node --test src/tests/integration/<ten>.integration.js`. Chạy tất cả: `npm run test:integration` (script đặt `--test-concurrency=1` để các file chạy lần lượt, vì cùng dùng một database).
- Hàm dùng chung (dựng dữ liệu bằng raw SQL, dọn dữ liệu `TST-`, so sánh lỗi) nằm ở `src/tests/helpers/db.js`.
- Dùng `node:test` và `node:assert` có sẵn của Node (không dùng Jest cho loại test này, vì Jest không đọc được Prisma Client TypeScript).
- **Dùng query thuần (raw SQL)** để dựng dữ liệu và kiểm tra kết quả: `prisma.$executeRaw` để INSERT / DELETE, `prisma.$queryRaw` để SELECT. Xem mẫu `src/tests/integration/xe-them-sua.integration.js`.
- Dữ liệu test dùng tiền tố riêng (ví dụ biển số `TST-`) và dọn lại ở `beforeEach` / `afterAll`, không xóa dữ liệu seed.
- Mỗi chức năng tối thiểu 5 test: trường hợp hợp lệ; dữ liệu sai; trùng lặp; trạng thái không cho phép; đối tượng không tồn tại. Mỗi test kiểm tra cả kết quả trả về lẫn trạng thái trong database.
- Đặt tên test theo mã (ví dụ `XE01`, `ST03`, `BT02`, `NV04`) để lập bảng truy vết với yêu cầu trong báo cáo.

## 8. Checklist trước khi mở Pull Request

- [ ] `npm test` và `npm run test:integration` đều xanh toàn bộ.
- [ ] Không còn chữ `hoan_tien`, `giaThueNgay`, `phiTraTre` trong code.
- [ ] Không đụng vào hàm / bảng của nhóm khác.
- [ ] Hàm mới có comment tiếng Việt: Chức năng | Dùng khi.
- [ ] Hiểu rõ code mình nộp và tự giải thích được (giảng viên có thể hỏi từng người).
- [ ] Đã ghi tên mình, nhánh, số PR vào bảng trong `docs/RELEASE_NOTES.md`.

## 9. Gói nộp cuối kỳ (nhắc lại yêu cầu)

1. **Requirement & Design** – user story, tiêu chí chấp nhận, ERD 8 bảng, DB script, sơ đồ trạng thái xe (`docs/`).
2. **Source Code** – repo Git này.
3. **Unit Test** – thư mục `src/tests/` và `src/tests/integration/`, kèm báo cáo `coverage` nếu có.
4. **Release Notes** – `docs/RELEASE_NOTES.md`: thông tin nhóm (ai làm gì, % đóng góp) và chú giải cách chạy source code.

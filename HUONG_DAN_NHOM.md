# HƯỚNG DẪN CẢ NHÓM: TỪ LẤY CODE VỀ ĐẾN ĐẨY PHẦN CỦA MÌNH LÊN GIT

Nhóm 05 – Module Quản lý (Vehicle Rental). Làm lần lượt từng bước, gặp lỗi thì chụp màn hình gửi vào nhóm.

Repo: https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental

## Ai làm gì

| # | Thành viên | Nhánh Git | File nhận | Chức năng |
|---|---|---|---|---|
| 1 | Phạm Thị Phương Linh (nhóm trưởng) | `feature/loai-xe-thong-ke` | `1_Linh.zip` | Quản lý loại xe, thống kê xe |
| 2 | Nguyễn Thị Cẩm Tiên | `feature/bao-tri` | `2_Tien.zip` | Bảo trì xe, xóa xe an toàn |
| 3 | Siu Yang Ly | `feature/nhap-xe` | `3_Ly.zip` | Nhập xe, sửa thông tin xe |
| 4 | Ngô Nguyên Ngọc | `feature/trang-thai-xe` | `4_Ngoc.zip` | Cập nhật trạng thái xe |
| 5 | Phommaket Hatsady | `feature/nhan-vien` | `5_Hatsady.zip` | Quản lý nhân viên |

Mỗi người chỉ đụng vào **file của mình** (nằm trong file zip của mình). Không sửa file của người khác.

---

## PHẦN A. DÀNH CHO NGƯỜI ĐẨY "NỀN" LÊN TRƯỚC (Tiên)

Nền là bộ khung chung (cấu trúc thư mục, file dùng chung, file trống của từng người, hướng dẫn). Phải đẩy nền lên `main` **trước**, các bạn mới lấy về làm được.

1. Giải nén `0_NEN.zip`, chép toàn bộ vào thư mục repo trên máy (chọn "Replace" nếu hỏi ghi đè).
2. Trong `package.json`, mục `scripts`, đảm bảo có dòng:
   ```json
   "test:integration": "node --test --test-concurrency=1 src/tests/integration/*.js"
   ```
3. Chạy kiểm tra: `npm test` (nếu test cũ trong `chucnang.test.js` báo đỏ vì hàm chưa có code thì tạm chấp nhận, sẽ hết khi các bạn đẩy code lên).
4. Đẩy lên nhánh đang có PR #1:
   ```bash
   git add .
   git status
   git commit -m "chore: nen du an, file dung chung, huong dan nhom"
   git push
   ```
   Trước khi `git add .`, xem `git status` để chắc không có `.env`, file zip, file Word tạm (`~$...`).
5. Vào GitHub, mở PR #1 và bấm **Merge pull request** để đưa nền vào `main`.
6. Nhắn nhóm: "Nền đã lên main, mọi người làm theo PHẦN B."

---

## PHẦN B. DÀNH CHO TỪNG THÀNH VIÊN (Linh, Ly, Ngọc, Hatsady, và Tiên làm phần của mình)

### Bước 1. Cài công cụ (chỉ làm một lần)
- **Node.js** bản 22.18 trở lên (hoặc 24): https://nodejs.org (chọn LTS). Kiểm tra: `node -v`
- **Git**: https://git-scm.com. Kiểm tra: `git --version`
- **MySQL** 8 trở lên (hoặc XAMPP), đang chạy ở cổng 3306.
- **VS Code**.

Khai báo tên cho Git (dùng đúng tên và email của tài khoản GitHub của mình):
```bash
git config --global user.name "Ten cua ban"
git config --global user.email "email-github-cua-ban@gmail.com"
```

### Bước 2. Lấy code về
Mở Command Prompt (cmd) hoặc terminal trong VS Code, đi tới thư mục muốn để code, rồi:
```bash
git clone https://github.com/nguyencamtiendnst82-web/system_manger_vehicle_rental.git
cd system_manger_vehicle_rental
npm install
```
Mở thư mục này bằng VS Code (`code .`).

### Bước 3. Cấu hình kết nối database
1. Sao chép file `.env.example` thành `.env` (cùng thư mục, tên đúng là `.env`).
2. Mở `.env`, sửa chuỗi `DATABASE_URL` cho đúng MySQL trên máy mình (tên đăng nhập, mật khẩu, cổng; tên database là `manager_vehicle_rent`). Không hiểu thì hỏi nhóm.
3. **Không commit file `.env`** (đã được `.gitignore` chặn, nhưng vẫn nhớ).

### Bước 4. Tạo bảng và nạp dữ liệu mẫu
```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```
Lệnh `db seed` xóa dữ liệu cũ rồi nạp lại. Chỉ dùng trên database học tập của máy mình. Có dòng "Đã nạp dữ liệu mẫu xong." là thành công.

### Bước 5. Tạo nhánh của mình
Tên nhánh xem ở bảng "Ai làm gì" ở đầu file. Ví dụ Ly:
```bash
git checkout main
git pull
git checkout -b feature/nhap-xe
```
Kiểm tra đang ở đúng nhánh: góc dưới bên trái VS Code, hoặc gõ `git branch` (nhánh có dấu `*`).

### Bước 6. Đặt file của mình vào repo
1. Giải nén file zip được giao (ví dụ `3_Ly.zip`).
2. Chép **toàn bộ nội dung đã giải nén** vào thư mục gốc của repo. Zip đã có sẵn đường dẫn (`src/services/...`, `src/tests/integration/...`) nên chỉ cần chép đè đúng chỗ, không đổi tên hay chuyển file.
3. Trong VS Code sẽ thấy file mới / file thay đổi ở thanh bên trái.

### Bước 7. Đọc và hiểu code của mình (bắt buộc)
- Mở file trong `src/services/` của mình, đọc từng hàm. Mỗi hàm có chú thích "Chức năng | Dùng khi".
- Mở file test tương ứng trong `src/tests/integration/`, xem mỗi test kiểm tra điều gì (mã `XE01`, `ST03`, `BT05`...).
- Tự trả lời được: hàm làm gì, những trường hợp nào báo lỗi, vì sao. Giảng viên có thể hỏi từng người.

### Bước 8. Chạy test của mình
Chạy **riêng file test của mình** (đổi tên file cho đúng):
```bash
node --test src/tests/integration/xe-them-sua.integration.js
```
Tên file test của từng người:

| Thành viên | Lệnh chạy |
|---|---|
| Linh | `node --test src/tests/integration/loai-xe.integration.js` và `node --test src/tests/integration/thong-ke.integration.js` |
| Tiên | `node --test src/tests/integration/bao-tri.integration.js` và `node --test src/tests/integration/xoa-xe.integration.js` |
| Ly | `node --test src/tests/integration/xe-them-sua.integration.js` |
| Ngọc | `node --test src/tests/integration/trang-thai-xe.integration.js` |
| Hatsady | `node --test src/tests/integration/nhan-vien.integration.js` |

Kết quả đúng: các dòng `✔` và cuối cùng `fail 0`. Nếu có `✖` thì chụp màn hình gửi nhóm, **chưa commit**.

Điều kiện để test chạy được: MySQL đang bật, đã làm Bước 3 và Bước 4.

### Bước 9. Commit phần của mình
```bash
git status
git add src/services/<file-cua-ban>.js src/tests/integration/<file-test-cua-ban>.js
git commit -m "feat(<chuc-nang>): <mo ta ngan>"
```
Ví dụ Ly:
```bash
git add src/services/xe-them-sua.js src/tests/integration/xe-them-sua.integration.js
git commit -m "feat(xe): them chuc nang nhap xe va sua thong tin xe"
```
Chỉ `git add` đúng file của mình (không dùng `git add .`). Gợi ý nội dung commit cho từng người:

| Thành viên | Commit message |
|---|---|
| Linh | `feat(loai-xe): quan ly loai xe va thong ke xe` |
| Tiên | `feat(bao-tri): quan ly bao tri va xoa xe an toan` |
| Ly | `feat(xe): nhap xe va sua thong tin xe` |
| Ngọc | `feat(xe): cap nhat trang thai xe` |
| Hatsady | `feat(nhan-vien): quan ly nhan vien` |

### Bước 10. Đẩy nhánh lên GitHub
```bash
git push -u origin feature/<ten-nhanh-cua-ban>
```
Ví dụ: `git push -u origin feature/nhap-xe`. Lần đầu có thể hiện cửa sổ đăng nhập GitHub, đăng nhập bằng tài khoản của mình.

### Bước 11. Tạo Pull Request
1. Vào trang repo trên GitHub, bấm nút xanh **Compare & pull request** (hiện sau khi push).
2. Kiểm tra: **base: `main`** ← **compare: nhánh của bạn**.
3. Tiêu đề: giống commit message. Phần mô tả viết **3 đến 5 câu giải thích** phần của mình làm gì và các quy tắc chính.
4. Bấm **Create pull request**, nhắn nhóm trưởng vào review và bấm Merge.

Xong! Phần của bạn đã lên Git và có tên bạn trong lịch sử commit.

---

## Lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| `Must use import to load ES Module` | Đang chạy `npx jest`. Chạy test tích hợp bằng `node --test ...`, test thường bằng `npm test` |
| `Can't reach database server` / lỗi kết nối | MySQL chưa bật, hoặc `DATABASE_URL` trong `.env` sai |
| Test báo thiếu loại xe 1 / khách hàng 1 / nhân viên 1 | Chưa seed: chạy `npx prisma db seed` |
| `git push` báo `rejected` | Chạy `git pull` rồi `git push` lại |
| `git push` báo chưa có quyền | Nhờ Tiên mời tài khoản GitHub của bạn vào repo (Settings → Collaborators) |
| Git báo conflict | Đừng tự xóa lung tung, chụp màn hình gửi nhóm trưởng |
| Lỡ thêm nhầm file (`git add`) | `git restore --staged <ten-file>` để bỏ ra |

## Lưu ý quan trọng
- File code mẫu do Tiên soạn. Mỗi bạn **tự đọc, chạy test, hiểu** rồi mới commit bằng tài khoản của mình. Release Notes sẽ ghi trung thực: code mẫu do Tiên soạn, các bạn tích hợp, kiểm thử và hoàn thiện phần của mình.
- Chỉ đụng file của mình; không sửa `src/chucnang.js`, `src/services/shared.js`, `src/tests/helpers/db.js`.
- Không commit `.env`, `node_modules`, file zip, file Word tạm.

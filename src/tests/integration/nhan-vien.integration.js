// Test tích hợp: addEmployee, deleteEmployee, searchEmployees
// Người phụ trách: Phommaket Hatsady
// Chạy: node --test src/tests/integration/nhan-vien.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { addEmployee, deleteEmployee, searchEmployees } from "../../services/nhan-vien.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  selectEmployeeByName,
  insertEmployee,
  insertVehicle,
  insertContract,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});

describe("addEmployee", () => {
  test("NV01: thêm nhân viên hợp lệ, lưu đúng thông tin", async () => {
    await addEmployee({ hoTen: "  TST-Nguyen Van A ", SDT: "0912345678", email: "tst-a@gmail.com" });
    const row = await selectEmployeeByName("TST-Nguyen Van A");
    assert.ok(row, "Nhân viên phải được lưu vào DB");
    assert.equal(row.SDT, "0912345678");
    assert.equal(row.email, "tst-a@gmail.com");
  });

  test("NV02: họ tên rỗng thì báo lỗi, không lưu", async () => {
    await rejectsWith(addEmployee({ hoTen: "   " }), "Họ tên không được để trống");
    await rejectsWith(addEmployee({}), "Họ tên không được để trống");
  });

  test("NV03: số điện thoại sai định dạng thì báo lỗi, không lưu", async () => {
    await rejectsWith(addEmployee({ hoTen: "TST-NV03", SDT: "12345" }), "Số điện thoại không hợp lệ");
    await rejectsWith(addEmployee({ hoTen: "TST-NV03", SDT: "1912345678" }), "Số điện thoại không hợp lệ");
    await rejectsWith(addEmployee({ hoTen: "TST-NV03", SDT: "09123abcde" }), "Số điện thoại không hợp lệ");
    assert.equal(await selectEmployeeByName("TST-NV03"), undefined);
  });

  test("NV04: email sai định dạng thì báo lỗi, không lưu", async () => {
    await rejectsWith(addEmployee({ hoTen: "TST-NV04", email: "khong-co-a-cong" }), "Email không hợp lệ");
    assert.equal(await selectEmployeeByName("TST-NV04"), undefined);
  });

  test("NV05: không nhập SĐT và email thì vẫn thêm được (lưu NULL)", async () => {
    await addEmployee({ hoTen: "TST-NV05" });
    const row = await selectEmployeeByName("TST-NV05");
    assert.ok(row);
    assert.equal(row.SDT, null);
    assert.equal(row.email, null);
  });
});

describe("deleteEmployee", () => {
  test("NV06: xóa nhân viên chưa có hợp đồng thành công", async () => {
    const nv = await insertEmployee("TST-NV06");
    await deleteEmployee(nv.maNV);
    assert.equal(await selectEmployeeByName("TST-NV06"), undefined);
  });

  test("NV07: nhân viên đã có hợp đồng thì không xóa được", async () => {
    const nv = await insertEmployee("TST-NV07");
    const xe = await insertVehicle("TST-NV07", "SAN_SANG");
    await insertContract(xe.maXe, "DA_TRA", "2099-01-01 08:00:00", "2099-01-02 08:00:00", nv.maNV);
    await rejectsWith(deleteEmployee(nv.maNV), "Nhân viên đã có hợp đồng, không thể xóa");
    assert.ok(await selectEmployeeByName("TST-NV07"), "Nhân viên vẫn còn trong DB");
  });

  test("NV08: nhân viên không tồn tại thì báo lỗi", async () => {
    await rejectsWith(deleteEmployee(999999), "Không tìm thấy nhân viên");
  });
});

describe("searchEmployees", () => {
  test("NV09: tìm theo họ tên", async () => {
    await insertEmployee("TST-TK-An", "0900000101", "tk-an@gmail.com");
    await insertEmployee("TST-TK-Binh", "0900000102", "tk-binh@gmail.com");
    const rows = await searchEmployees({ keyword: "TST-TK-Binh" });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].hoTen, "TST-TK-Binh");
  });

  test("NV10: tìm theo số điện thoại và theo email", async () => {
    await insertEmployee("TST-TK-An", "0900000101", "tk-an@gmail.com");
    await insertEmployee("TST-TK-Binh", "0900000102", "tk-binh@gmail.com");
    const theoSdt = await searchEmployees({ keyword: "0900000102" });
    assert.deepEqual(theoSdt.map((r) => r.hoTen), ["TST-TK-Binh"]);
    const theoEmail = await searchEmployees({ keyword: "tk-an@" });
    assert.deepEqual(theoEmail.map((r) => r.hoTen), ["TST-TK-An"]);
  });

  test("NV11: không có kết quả thì trả mảng rỗng, % và _ không khớp mọi nhân viên", async () => {
    await insertEmployee("TST-TK-An", "0900000101", "tk-an@gmail.com");
    assert.deepEqual(await searchEmployees({ keyword: "KHONG-CO-NV-NAY" }), []);
    assert.deepEqual(await searchEmployees({ keyword: "TST-TK-%" }), []);
    assert.deepEqual(await searchEmployees({ keyword: "TST_TK" }), []);
  });
});

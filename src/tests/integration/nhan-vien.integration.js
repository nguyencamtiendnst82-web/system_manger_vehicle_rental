// Test tích hợp: addEmployee, updateEmployee, deleteEmployee
// Người phụ trách: Phommaket Hatsady
// Chạy: node --test src/tests/integration/nhan-vien.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { addEmployee, updateEmployee, deleteEmployee } from "../../services/nhan-vien.js";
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

describe("updateEmployee", () => {
  test("NV06: sửa họ tên, SĐT, email thành công", async () => {
    const nv = await insertEmployee("TST-NV06", "0900000001", "cu@gmail.com");
    await updateEmployee(nv.maNV, { hoTen: "TST-NV06-moi", SDT: "0911111111", email: "moi@gmail.com" });
    assert.equal(await selectEmployeeByName("TST-NV06"), undefined);
    const row = await selectEmployeeByName("TST-NV06-moi");
    assert.equal(row.maNV, nv.maNV);
    assert.equal(row.SDT, "0911111111");
    assert.equal(row.email, "moi@gmail.com");
  });

  test("NV07: dữ liệu sai thì báo lỗi, dữ liệu cũ giữ nguyên", async () => {
    const nv = await insertEmployee("TST-NV07", "0900000007", "nv07@gmail.com");
    await rejectsWith(updateEmployee(nv.maNV, { SDT: "123" }), "Số điện thoại không hợp lệ");
    await rejectsWith(updateEmployee(nv.maNV, { email: "sai" }), "Email không hợp lệ");
    await rejectsWith(updateEmployee(nv.maNV, { hoTen: "" }), "Họ tên không được để trống");
    await rejectsWith(updateEmployee(nv.maNV, {}), "Không có thông tin cần sửa");
    const row = await selectEmployeeByName("TST-NV07");
    assert.equal(row.SDT, "0900000007");
    assert.equal(row.email, "nv07@gmail.com");
  });

  test("NV08: nhân viên không tồn tại thì báo lỗi", async () => {
    await rejectsWith(updateEmployee(999999, { hoTen: "TST-x" }), "Không tìm thấy nhân viên");
  });
});

describe("deleteEmployee", () => {
  test("NV09: xóa nhân viên chưa có hợp đồng thành công", async () => {
    const nv = await insertEmployee("TST-NV09");
    await deleteEmployee(nv.maNV);
    assert.equal(await selectEmployeeByName("TST-NV09"), undefined);
  });

  test("NV10: nhân viên đã có hợp đồng thì không xóa được", async () => {
    const nv = await insertEmployee("TST-NV10");
    const xe = await insertVehicle("TST-NV10", "SAN_SANG");
    await insertContract(xe.maXe, "DA_TRA", "2099-01-01 08:00:00", "2099-01-02 08:00:00", nv.maNV);
    await rejectsWith(deleteEmployee(nv.maNV), "Nhân viên đã có hợp đồng, không thể xóa");
    assert.ok(await selectEmployeeByName("TST-NV10"), "Nhân viên vẫn còn trong DB");
  });

  test("NV11: nhân viên không tồn tại thì báo lỗi", async () => {
    await rejectsWith(deleteEmployee(999999), "Không tìm thấy nhân viên");
  });
});

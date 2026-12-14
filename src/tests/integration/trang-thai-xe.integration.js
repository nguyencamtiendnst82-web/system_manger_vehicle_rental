// Test tích hợp: changeVehicleStatus (chạy trên DB thật, dùng raw SQL)
// Người phụ trách: Ngô Nguyên Ngọc
// Chạy: node --test src/tests/integration/trang-thai-xe.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { changeVehicleStatus } from "../../services/trang-thai-xe.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  selectVehicle,
  insertVehicle,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});

describe("changeVehicleStatus", () => {
  test("ST01: SAN_SANG -> NGUNG_HOAT_DONG", async () => {
    const v = await insertVehicle("TST-0101", "SAN_SANG");
    await changeVehicleStatus(v.maXe, "NGUNG_HOAT_DONG");
    assert.equal((await selectVehicle("TST-0101")).trangThai, "NGUNG_HOAT_DONG");
  });

  test("ST02: NGUNG_HOAT_DONG -> SAN_SANG", async () => {
    const v = await insertVehicle("TST-0102", "NGUNG_HOAT_DONG");
    await changeVehicleStatus(v.maXe, "SAN_SANG");
    assert.equal((await selectVehicle("TST-0102")).trangThai, "SAN_SANG");
  });

  test("ST03: xe đang thuê thì không đổi được, trạng thái giữ nguyên", async () => {
    const v = await insertVehicle("TST-0103", "DANG_THUE");
    await rejectsWith(changeVehicleStatus(v.maXe, "NGUNG_HOAT_DONG"), "Xe đang được thuê, không thể đổi trạng thái");
    assert.equal((await selectVehicle("TST-0103")).trangThai, "DANG_THUE");
  });

  test("ST04: xe đang bảo trì thì không đổi được", async () => {
    const v = await insertVehicle("TST-0104", "DANG_BAO_TRI");
    await rejectsWith(
      changeVehicleStatus(v.maXe, "SAN_SANG"),
      "Xe đang bảo trì, hãy hoàn thành phiếu bảo trì trước"
    );
    assert.equal((await selectVehicle("TST-0104")).trangThai, "DANG_BAO_TRI");
  });

  test("ST05: không cho đặt thủ công DANG_THUE hoặc DANG_BAO_TRI", async () => {
    const v = await insertVehicle("TST-0105", "SAN_SANG");
    await rejectsWith(changeVehicleStatus(v.maXe, "DANG_THUE"), "do module Đặt hàng/Giao hàng");
    await rejectsWith(changeVehicleStatus(v.maXe, "DANG_BAO_TRI"), "startMaintenance");
    assert.equal((await selectVehicle("TST-0105")).trangThai, "SAN_SANG");
  });

  test("ST06: đổi sang chính trạng thái hiện tại thì báo lỗi", async () => {
    const v = await insertVehicle("TST-0106", "SAN_SANG");
    await rejectsWith(changeVehicleStatus(v.maXe, "SAN_SANG"), "Xe đã ở trạng thái này");
  });

  test("ST07: trạng thái không hợp lệ hoặc xe không tồn tại", async () => {
    const v = await insertVehicle("TST-0107", "SAN_SANG");
    await rejectsWith(changeVehicleStatus(v.maXe, "BAY_BAY"), "Trạng thái xe không hợp lệ");
    await rejectsWith(changeVehicleStatus(999999, "NGUNG_HOAT_DONG"), "Không tìm thấy xe");
  });
});

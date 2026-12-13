// Test tích hợp: deleteVehicle (chạy trên DB thật, dùng raw SQL)
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chạy: node --test src/tests/integration/xoa-xe.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { deleteVehicle } from "../../services/xoa-xe.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  countVehicleByPlate,
  insertVehicle,
  insertMaintenance,
  insertContract,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});

describe("deleteVehicle", () => {
  test("XE11: xóa xe chưa có hợp đồng và phiếu bảo trì thành công", async () => {
    const v = await insertVehicle("TST-1101", "SAN_SANG");
    await deleteVehicle(v.maXe);
    assert.equal(await countVehicleByPlate("TST-1101"), 0);
  });

  test("XE12: xe đã có hợp đồng thì không xóa được", async () => {
    const v = await insertVehicle("TST-1201", "SAN_SANG");
    await insertContract(v.maXe, "DA_TRA", "2099-01-01 08:00:00", "2099-01-02 08:00:00");
    await rejectsWith(deleteVehicle(v.maXe), "Xe đã có hợp đồng, không thể xóa");
    assert.equal(await countVehicleByPlate("TST-1201"), 1);
  });

  test("XE13: xe đã có phiếu bảo trì thì không xóa được", async () => {
    const v = await insertVehicle("TST-1301", "SAN_SANG");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 100000, "2099-01-01");
    await rejectsWith(deleteVehicle(v.maXe), "Xe đã có phiếu bảo trì, không thể xóa");
    assert.equal(await countVehicleByPlate("TST-1301"), 1);
  });

  test("XE14: xe không tồn tại thì báo lỗi", async () => {
    await rejectsWith(deleteVehicle(999999), "Không tìm thấy xe");
  });

  test("XE15: xe đang thuê thì không xóa được", async () => {
    const v = await insertVehicle("TST-1501", "DANG_THUE");
    await rejectsWith(deleteVehicle(v.maXe), "Xe đang được thuê, không thể xóa");
    assert.equal(await countVehicleByPlate("TST-1501"), 1);
  });
});

// Test tích hợp: scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chạy: node --test src/tests/integration/bao-tri.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  scheduleMaintenance,
  startMaintenance,
  startMaintenanceFromPlan,
  completeMaintenance,
} from "../../services/bao-tri.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  insertVehicle,
  insertMaintenance,
  insertContract,
  selectMaintenance,
  selectMaintenancesByVehicle,
  selectVehicleStatus,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});

describe("startMaintenance", () => {
  test("BT01: bắt đầu bảo trì hợp lệ: xe -> DANG_BAO_TRI, tạo phiếu DANG_BAO_TRI", async () => {
    const v = await insertVehicle("TST-BT01", "SAN_SANG");
    const phieu = await startMaintenance(v.maXe, "TST-Thay dau", 500000);
    assert.equal(await selectVehicleStatus(v.maXe), "DANG_BAO_TRI");
    const row = await selectMaintenance(phieu.maBT);
    assert.equal(row.trangThai, "DANG_BAO_TRI");
    assert.equal(row.noiDung, "TST-Thay dau");
    assert.equal(Number(row.chiPhi), 500000);
    assert.ok(row.ngayBatDau, "Phải ghi ngày bắt đầu");
  });

  test("BT02: xe đang thuê thì không bảo trì được, không tạo phiếu", async () => {
    const v = await insertVehicle("TST-BT02", "DANG_THUE");
    await rejectsWith(startMaintenance(v.maXe, "TST-x"), "Xe đang được thuê, không thể bảo trì lúc này");
    assert.equal((await selectMaintenancesByVehicle(v.maXe)).length, 0);
    assert.equal(await selectVehicleStatus(v.maXe), "DANG_THUE");
  });

  test("BT03: xe đang bảo trì thì báo lỗi", async () => {
    const v = await insertVehicle("TST-BT03", "DANG_BAO_TRI");
    await rejectsWith(startMaintenance(v.maXe, "TST-x"), "Xe đang trong quá trình bảo trì");
  });

  test("BT04: xe ngừng hoạt động thì không bảo trì được", async () => {
    const v = await insertVehicle("TST-BT04", "NGUNG_HOAT_DONG");
    await rejectsWith(startMaintenance(v.maXe, "TST-x"), "Xe đã ngừng hoạt động, không thể bảo trì");
    assert.equal(await selectVehicleStatus(v.maXe), "NGUNG_HOAT_DONG");
  });

  test("BT05: chi phí âm thì báo lỗi, không tạo phiếu", async () => {
    const v = await insertVehicle("TST-BT05", "SAN_SANG");
    await rejectsWith(startMaintenance(v.maXe, "TST-x", -1), "Chi phí bảo trì không hợp lệ");
    assert.equal((await selectMaintenancesByVehicle(v.maXe)).length, 0);
    assert.equal(await selectVehicleStatus(v.maXe), "SAN_SANG");
  });

  test("BT06: xe có hợp đồng sắp tới thì không bảo trì được", async () => {
    const v = await insertVehicle("TST-BT06", "SAN_SANG");
    await insertContract(v.maXe, "CHO_XAC_NHAN", "2099-01-01 08:00:00", "2099-01-05 08:00:00");
    await rejectsWith(startMaintenance(v.maXe, "TST-x"), "Xe đã có hợp đồng sắp tới");
    assert.equal(await selectVehicleStatus(v.maXe), "SAN_SANG");
  });

  test("BT07: xe không tồn tại thì báo lỗi", async () => {
    await rejectsWith(startMaintenance(999999, "TST-x"), "Không tìm thấy xe");
  });
});

describe("completeMaintenance", () => {
  test("BT08: hoàn thành bảo trì: phiếu DA_HOAN_THANH, ghi chi phí, xe -> SAN_SANG", async () => {
    const v = await insertVehicle("TST-BT08", "DANG_BAO_TRI");
    const p = await insertMaintenance(v.maXe, "DANG_BAO_TRI", 100000, "2099-01-01");
    await completeMaintenance(p.maBT, 300000);
    const row = await selectMaintenance(p.maBT);
    assert.equal(row.trangThai, "DA_HOAN_THANH");
    assert.equal(Number(row.chiPhi), 300000);
    assert.ok(row.ngayKetThuc, "Phải ghi ngày kết thúc");
    assert.equal(await selectVehicleStatus(v.maXe), "SAN_SANG");
  });

  test("BT09: phiếu đã hoàn thành thì báo lỗi", async () => {
    const v = await insertVehicle("TST-BT09", "SAN_SANG");
    const p = await insertMaintenance(v.maXe, "DA_HOAN_THANH", 100000, "2099-01-01");
    await rejectsWith(completeMaintenance(p.maBT), "Phiếu này đã hoàn thành");
  });

  test("BT10: phiếu không tồn tại thì báo lỗi", async () => {
    await rejectsWith(completeMaintenance(999999), "Không tìm thấy phiếu bảo trì");
  });

  test("BT11: xe còn phiếu DANG_BAO_TRI khác thì xe vẫn DANG_BAO_TRI", async () => {
    const v = await insertVehicle("TST-BT11", "DANG_BAO_TRI");
    const p1 = await insertMaintenance(v.maXe, "DANG_BAO_TRI", 0, "2099-01-01", "TST-a");
    await insertMaintenance(v.maXe, "DANG_BAO_TRI", 0, "2099-01-02", "TST-b");
    await completeMaintenance(p1.maBT);
    assert.equal((await selectMaintenance(p1.maBT)).trangThai, "DA_HOAN_THANH");
    assert.equal(await selectVehicleStatus(v.maXe), "DANG_BAO_TRI");
  });

  test("BT12: phiếu CHO_BAO_TRI chưa bắt đầu thì không hoàn thành được", async () => {
    const v = await insertVehicle("TST-BT12", "SAN_SANG");
    const p = await insertMaintenance(v.maXe, "CHO_BAO_TRI", 0, "2099-03-01");
    await rejectsWith(completeMaintenance(p.maBT), "Phiếu bảo trì chưa bắt đầu");
    assert.equal((await selectMaintenance(p.maBT)).trangThai, "CHO_BAO_TRI");
  });

  test("BT13: còn phiếu CHO_BAO_TRI khác thì xe vẫn về SAN_SANG khi xong phiếu đang bảo trì", async () => {
    const v = await insertVehicle("TST-BT13", "DANG_BAO_TRI");
    const dang = await insertMaintenance(v.maXe, "DANG_BAO_TRI", 0, "2099-01-01", "TST-dang");
    await insertMaintenance(v.maXe, "CHO_BAO_TRI", 0, "2099-06-01", "TST-cho");
    await completeMaintenance(dang.maBT);
    assert.equal(await selectVehicleStatus(v.maXe), "SAN_SANG");
  });

  test("BT14: chi phí hoàn thành âm thì báo lỗi, phiếu giữ nguyên", async () => {
    const v = await insertVehicle("TST-BT14", "DANG_BAO_TRI");
    const p = await insertMaintenance(v.maXe, "DANG_BAO_TRI", 100000, "2099-01-01");
    await rejectsWith(completeMaintenance(p.maBT, -5), "Chi phí bảo trì không hợp lệ");
    assert.equal((await selectMaintenance(p.maBT)).trangThai, "DANG_BAO_TRI");
  });
});

describe("scheduleMaintenance", () => {
  test("BT15: lập lịch hợp lệ: phiếu CHO_BAO_TRI, xe giữ nguyên SAN_SANG", async () => {
    const v = await insertVehicle("TST-BT15", "SAN_SANG");
    const phieu = await scheduleMaintenance(v.maXe, "TST-Kiem tra phanh", "2099-03-01", 200000);
    const row = await selectMaintenance(phieu.maBT);
    assert.equal(row.trangThai, "CHO_BAO_TRI");
    assert.equal(row.ngayBatDau, "2099-03-01");
    assert.equal(Number(row.chiPhi), 200000);
    assert.equal(await selectVehicleStatus(v.maXe), "SAN_SANG");
  });

  test("BT16: ngày không hợp lệ hoặc chi phí âm thì báo lỗi, không tạo phiếu", async () => {
    const v = await insertVehicle("TST-BT16", "SAN_SANG");
    await rejectsWith(scheduleMaintenance(v.maXe, "TST-x", "khong-phai-ngay"), "Ngày bắt đầu bảo trì không hợp lệ");
    await rejectsWith(scheduleMaintenance(v.maXe, "TST-x", null), "Ngày bắt đầu bảo trì không hợp lệ");
    await rejectsWith(scheduleMaintenance(v.maXe, "TST-x", "2099-03-01", -1), "Chi phí bảo trì không hợp lệ");
    assert.equal((await selectMaintenancesByVehicle(v.maXe)).length, 0);
  });

  test("BT17: xe ngừng hoạt động hoặc không tồn tại thì không lập lịch được", async () => {
    const v = await insertVehicle("TST-BT17", "NGUNG_HOAT_DONG");
    await rejectsWith(scheduleMaintenance(v.maXe, "TST-x", "2099-03-01"), "Xe đã ngừng hoạt động");
    await rejectsWith(scheduleMaintenance(999999, "TST-x", "2099-03-01"), "Không tìm thấy xe");
  });
});

describe("startMaintenanceFromPlan", () => {
  test("BT18: bắt đầu từ lịch hợp lệ: phiếu -> DANG_BAO_TRI, xe -> DANG_BAO_TRI", async () => {
    const v = await insertVehicle("TST-BT18", "SAN_SANG");
    const p = await insertMaintenance(v.maXe, "CHO_BAO_TRI", 0, "2099-03-01");
    await startMaintenanceFromPlan(p.maBT);
    assert.equal((await selectMaintenance(p.maBT)).trangThai, "DANG_BAO_TRI");
    assert.equal(await selectVehicleStatus(v.maXe), "DANG_BAO_TRI");
  });

  test("BT19: phiếu không ở trạng thái CHO_BAO_TRI thì báo lỗi", async () => {
    const v = await insertVehicle("TST-BT19", "SAN_SANG");
    const p = await insertMaintenance(v.maXe, "DA_HOAN_THANH", 0, "2099-01-01");
    await rejectsWith(startMaintenanceFromPlan(p.maBT), "Phiếu bảo trì không ở trạng thái chờ bảo trì");
  });

  test("BT20: xe đang thuê thì không bắt đầu được, phiếu giữ nguyên CHO_BAO_TRI", async () => {
    const v = await insertVehicle("TST-BT20", "DANG_THUE");
    const p = await insertMaintenance(v.maXe, "CHO_BAO_TRI", 0, "2099-03-01");
    await rejectsWith(startMaintenanceFromPlan(p.maBT), "Xe đang được thuê, không thể bảo trì lúc này");
    assert.equal((await selectMaintenance(p.maBT)).trangThai, "CHO_BAO_TRI");
    assert.equal(await selectVehicleStatus(v.maXe), "DANG_THUE");
  });

  test("BT21: phiếu không tồn tại thì báo lỗi", async () => {
    await rejectsWith(startMaintenanceFromPlan(999999), "Không tìm thấy phiếu bảo trì");
  });
});

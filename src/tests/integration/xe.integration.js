// Test tích hợp: addVehicle, changeVehicleStatus (chạy trên DB thật, dùng raw SQL)
// Chạy: node --test src/tests/integration/xe.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe có maLoaiXe = 1)
// Chỉ xóa các dòng có biển số bắt đầu bằng "TST-", không đụng dữ liệu seed.
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../../prismaClient.js";
import { addVehicle, changeVehicleStatus } from "../../chucnang.js";

const PREFIX = "TST-";

async function cleanup() {
  await prisma.$executeRaw`DELETE FROM bao_tri WHERE maXe IN (SELECT maXe FROM xe WHERE bienSoXe LIKE ${PREFIX + "%"})`;
  await prisma.$executeRaw`DELETE FROM xe WHERE bienSoXe LIKE ${PREFIX + "%"}`;
}

async function selectVehicle(plate) {
  const rows = await prisma.$queryRaw`
    SELECT maXe, maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho
    FROM xe WHERE bienSoXe = ${plate}`;
  return rows[0];
}

async function countByPlate(plate) {
  const rows = await prisma.$queryRaw`SELECT COUNT(*) AS n FROM xe WHERE bienSoXe = ${plate}`;
  return Number(rows[0].n);
}

async function insertVehicle(plate, trangThai) {
  await prisma.$executeRaw`
    INSERT INTO xe (maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho)
    VALUES (1, ${plate}, 'Trang', 0, ${trangThai}, 4)`;
  return selectVehicle(plate);
}

// Kỳ vọng promise bị từ chối với thông báo chứa đoạn text
function rejectsWith(promise, text) {
  return assert.rejects(promise, (err) => {
    assert.ok(err.message.includes(text), `Thông báo lỗi thực tế: "${err.message}"`);
    return true;
  });
}

beforeEach(cleanup);
after(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("addVehicle", () => {
  test("XE01: nhập xe hợp lệ, lưu đúng và trạng thái SAN_SANG", async () => {
    await addVehicle({ maLoaiXe: 1, bienSoXe: " tst-0001 ", mauXe: "Do", soCho: 4 });
    const row = await selectVehicle("TST-0001");
    assert.ok(row, "Xe phải được lưu vào DB");
    assert.equal(row.maLoaiXe, 1);
    assert.equal(row.mauXe, "Do");
    assert.equal(row.soKmDaChay, 0);
    assert.equal(row.soCho, 4);
    assert.equal(row.trangThai, "SAN_SANG");
  });

  test("XE02: trùng biển số thì báo lỗi, không thêm dòng mới", async () => {
    await insertVehicle("TST-0002", "SAN_SANG");
    await rejectsWith(addVehicle({ maLoaiXe: 1, bienSoXe: "TST-0002", soCho: 4 }), "Biển số xe đã tồn tại");
    assert.equal(await countByPlate("TST-0002"), 1);
  });

  test("XE03: số chỗ <= 0 thì báo lỗi, không lưu", async () => {
    await rejectsWith(addVehicle({ maLoaiXe: 1, bienSoXe: "TST-0003", soCho: 0 }), "Số chỗ phải là số nguyên dương");
    assert.equal(await countByPlate("TST-0003"), 0);
  });

  test("XE04: loại xe không tồn tại thì báo lỗi, không lưu", async () => {
    await rejectsWith(addVehicle({ maLoaiXe: 99999, bienSoXe: "TST-0004", soCho: 4 }), "Loại xe không tồn tại");
    assert.equal(await countByPlate("TST-0004"), 0);
  });

  test("XE05: km âm hoặc biển số rỗng thì báo lỗi", async () => {
    await rejectsWith(
      addVehicle({ maLoaiXe: 1, bienSoXe: "TST-0005", soCho: 4, soKmDaChay: -1 }),
      "Số km đã chạy không hợp lệ"
    );
    await rejectsWith(addVehicle({ maLoaiXe: 1, bienSoXe: "  ", soCho: 4 }), "Biển số xe không được để trống");
    assert.equal(await countByPlate("TST-0005"), 0);
  });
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

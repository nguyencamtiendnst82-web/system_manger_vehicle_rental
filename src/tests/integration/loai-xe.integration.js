// Test tích hợp: addVehicleType, updateVehicleType, deleteVehicleType
// Người phụ trách: Phạm Thị Phương Linh
// Chạy: node --test src/tests/integration/loai-xe.integration.js
// Yêu cầu: MySQL đang chạy và đã seed
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { addVehicleType, updateVehicleType, deleteVehicleType } from "../../services/loai-xe.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  selectVehicleTypeByName,
  insertVehicleType,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});

// Thêm một xe thuộc loại xe cho trước (bằng raw SQL)
async function insertVehicleOfType(maLoaiXe, plate) {
  await prisma.$executeRaw`
    INSERT INTO xe (maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho)
    VALUES (${maLoaiXe}, ${plate}, 'Trang', 0, 'SAN_SANG', 4)`;
}

describe("addVehicleType", () => {
  test("LX01: thêm loại xe hợp lệ, lưu đúng", async () => {
    await addVehicleType({ tenLoaiXe: " TST-Xe 9 cho ", hangXe: " Ford " });
    const row = await selectVehicleTypeByName("TST-Xe 9 cho");
    assert.ok(row, "Loại xe phải được lưu vào DB");
    assert.equal(row.hangXe, "Ford");
  });

  test("LX02: trùng cả tên loại và hãng thì báo lỗi", async () => {
    await insertVehicleType("TST-Xe 4 cho", "Kia");
    await rejectsWith(addVehicleType({ tenLoaiXe: "TST-Xe 4 cho", hangXe: "Kia" }), "Loại xe đã tồn tại");
    const rows = await prisma.$queryRaw`SELECT COUNT(*) AS n FROM loai_xe WHERE tenLoaiXe = ${"TST-Xe 4 cho"}`;
    assert.equal(Number(rows[0].n), 1);
  });

  test("LX03: cùng tên khác hãng thì thêm được", async () => {
    await insertVehicleType("TST-Xe 5 cho", "Kia");
    await addVehicleType({ tenLoaiXe: "TST-Xe 5 cho", hangXe: "Honda" });
    const rows = await prisma.$queryRaw`SELECT COUNT(*) AS n FROM loai_xe WHERE tenLoaiXe = ${"TST-Xe 5 cho"}`;
    assert.equal(Number(rows[0].n), 2);
  });

  test("LX04: tên loại hoặc hãng rỗng thì báo lỗi", async () => {
    await rejectsWith(addVehicleType({ tenLoaiXe: "  ", hangXe: "Kia" }), "Tên loại xe không được để trống");
    await rejectsWith(addVehicleType({ tenLoaiXe: "TST-LX04", hangXe: "" }), "Hãng xe không được để trống");
    await rejectsWith(addVehicleType({ hangXe: "Kia" }), "Tên loại xe không được để trống");
    assert.equal(await selectVehicleTypeByName("TST-LX04"), undefined);
  });
});

describe("updateVehicleType", () => {
  test("LX05: sửa tên và hãng thành công", async () => {
    const lx = await insertVehicleType("TST-LX05", "Kia");
    await updateVehicleType(lx.maLoaiXe, { tenLoaiXe: "TST-LX05-moi", hangXe: "Mazda" });
    assert.equal(await selectVehicleTypeByName("TST-LX05"), undefined);
    const row = await selectVehicleTypeByName("TST-LX05-moi");
    assert.equal(row.maLoaiXe, lx.maLoaiXe);
    assert.equal(row.hangXe, "Mazda");
  });

  test("LX06: sửa thành loại xe đã có thì báo lỗi, dữ liệu giữ nguyên", async () => {
    await insertVehicleType("TST-LX06-a", "Kia");
    const b = await insertVehicleType("TST-LX06-b", "Kia");
    await rejectsWith(updateVehicleType(b.maLoaiXe, { tenLoaiXe: "TST-LX06-a" }), "Loại xe đã tồn tại");
    assert.ok(await selectVehicleTypeByName("TST-LX06-b"));
  });

  test("LX07: không có gì để sửa, dữ liệu rỗng, hoặc loại xe không tồn tại thì báo lỗi", async () => {
    const lx = await insertVehicleType("TST-LX07", "Kia");
    await rejectsWith(updateVehicleType(lx.maLoaiXe, {}), "Không có thông tin cần sửa");
    await rejectsWith(updateVehicleType(lx.maLoaiXe, { hangXe: " " }), "Hãng xe không được để trống");
    await rejectsWith(updateVehicleType(999999, { hangXe: "Kia" }), "Không tìm thấy loại xe");
  });
});

describe("deleteVehicleType", () => {
  test("LX08: xóa loại xe chưa có xe thành công", async () => {
    const lx = await insertVehicleType("TST-LX08", "Kia");
    await deleteVehicleType(lx.maLoaiXe);
    assert.equal(await selectVehicleTypeByName("TST-LX08"), undefined);
  });

  test("LX09: loại xe còn xe thì không xóa được", async () => {
    const lx = await insertVehicleType("TST-LX09", "Kia");
    await insertVehicleOfType(lx.maLoaiXe, "TST-LX09");
    await rejectsWith(deleteVehicleType(lx.maLoaiXe), "Loại xe còn xe, không thể xóa");
    assert.ok(await selectVehicleTypeByName("TST-LX09"));
  });

  test("LX10: loại xe không tồn tại thì báo lỗi", async () => {
    await rejectsWith(deleteVehicleType(999999), "Không tìm thấy loại xe");
  });
});

// Test tích hợp: addVehicle, updateVehicle (chạy trên DB thật, dùng raw SQL)
// Người phụ trách: Siu Yang Ly
// Chạy: node --test src/tests/integration/xe-them-sua.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { addVehicle, updateVehicle } from "../../services/xe-them-sua.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  selectVehicle,
  countVehicleByPlate,
  insertVehicle,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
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
    assert.equal(await countVehicleByPlate("TST-0002"), 1);
  });

  test("XE03: số chỗ <= 0 thì báo lỗi, không lưu", async () => {
    await rejectsWith(addVehicle({ maLoaiXe: 1, bienSoXe: "TST-0003", soCho: 0 }), "Số chỗ phải là số nguyên dương");
    assert.equal(await countVehicleByPlate("TST-0003"), 0);
  });

  test("XE04: loại xe không tồn tại thì báo lỗi, không lưu", async () => {
    await rejectsWith(addVehicle({ maLoaiXe: 99999, bienSoXe: "TST-0004", soCho: 4 }), "Loại xe không tồn tại");
    assert.equal(await countVehicleByPlate("TST-0004"), 0);
  });

  test("XE05: km âm hoặc biển số rỗng thì báo lỗi", async () => {
    await rejectsWith(
      addVehicle({ maLoaiXe: 1, bienSoXe: "TST-0005", soCho: 4, soKmDaChay: -1 }),
      "Số km đã chạy không hợp lệ"
    );
    await rejectsWith(addVehicle({ maLoaiXe: 1, bienSoXe: "  ", soCho: 4 }), "Biển số xe không được để trống");
    assert.equal(await countVehicleByPlate("TST-0005"), 0);
  });
});

describe("updateVehicle", () => {
  test("XE06: sửa màu, số km, số chỗ, biển số (chuẩn hóa) thành công", async () => {
    const v = await insertVehicle("TST-0601", "SAN_SANG", 1000);
    await updateVehicle(v.maXe, { mauXe: "Den", soKmDaChay: 2000, soCho: 7, bienSoXe: " tst-0602 " });
    assert.equal(await countVehicleByPlate("TST-0601"), 0);
    const row = await selectVehicle("TST-0602");
    assert.equal(row.maXe, v.maXe);
    assert.equal(row.mauXe, "Den");
    assert.equal(row.soKmDaChay, 2000);
    assert.equal(row.soCho, 7);
    assert.equal(row.trangThai, "SAN_SANG");
  });

  test("XE07: không cho đổi trạng thái qua updateVehicle", async () => {
    const v = await insertVehicle("TST-0701", "SAN_SANG");
    await rejectsWith(updateVehicle(v.maXe, { trangThai: "NGUNG_HOAT_DONG" }), "changeVehicleStatus");
    assert.equal((await selectVehicle("TST-0701")).trangThai, "SAN_SANG");
  });

  test("XE08: sửa biển số trùng xe khác thì báo lỗi, biển số giữ nguyên", async () => {
    await insertVehicle("TST-0801", "SAN_SANG");
    const v2 = await insertVehicle("TST-0802", "SAN_SANG");
    await rejectsWith(updateVehicle(v2.maXe, { bienSoXe: "TST-0801" }), "Biển số xe đã tồn tại");
    assert.equal((await selectVehicle("TST-0802")).maXe, v2.maXe);
  });

  test("XE09: số km mới nhỏ hơn số km hiện tại thì báo lỗi", async () => {
    const v = await insertVehicle("TST-0901", "SAN_SANG", 1000);
    await rejectsWith(updateVehicle(v.maXe, { soKmDaChay: 500 }), "Số km không được nhỏ hơn số km hiện tại");
    assert.equal((await selectVehicle("TST-0901")).soKmDaChay, 1000);
  });

  test("XE10: dữ liệu sai: không có gì để sửa, số chỗ <= 0, loại xe không tồn tại, xe không tồn tại", async () => {
    const v = await insertVehicle("TST-1001", "SAN_SANG");
    await rejectsWith(updateVehicle(v.maXe, {}), "Không có thông tin cần sửa");
    await rejectsWith(updateVehicle(v.maXe, { soCho: 0 }), "Số chỗ phải là số nguyên dương");
    await rejectsWith(updateVehicle(v.maXe, { maLoaiXe: 99999 }), "Loại xe không tồn tại");
    await rejectsWith(updateVehicle(999999, { mauXe: "Do" }), "Không tìm thấy xe");
  });
});

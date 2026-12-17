// Test tích hợp searchVehicles chạy trên MySQL thật (dữ liệu tạm có tiền tố TST-TK, tự dọn sau test).
// Chạy: node --test src/tests/integration/tim-kiem-xe.integration.js
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { query, execute, closePool } from "../../db.js";
import { searchVehicles } from "../../services/tim-kiem-xe.js";

const LOAI = "TST-TK-LOAI";
let maLoaiXe;

async function cleanup() {
  await execute("DELETE FROM xe WHERE bienSoXe LIKE 'TST-TK-%'");
  await execute("DELETE FROM loai_xe WHERE tenLoaiXe = ?", [LOAI]);
}

before(async () => {
  await cleanup();
  await execute("INSERT INTO loai_xe (tenLoaiXe, hangXe) VALUES (?, ?)", [LOAI, "TST-HANG"]);
  [{ maLoaiXe }] = await query("SELECT maLoaiXe FROM loai_xe WHERE tenLoaiXe = ?", [LOAI]);
  await execute(
    "INSERT INTO xe (maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho) VALUES (?,?,?,?,?,?), (?,?,?,?,?,?), (?,?,?,?,?,?)",
    [
      maLoaiXe, "TST-TK-001", "TSTDO", 100, "SAN_SANG", 4,
      maLoaiXe, "TST-TK-002", "TSTXANH", 200, "NGUNG_HOAT_DONG", 5,
      maLoaiXe, "TST-TK-003", "TSTDO", 300, "SAN_SANG", 7,
    ]
  );
});

after(async () => {
  await cleanup();
  await closePool();
});

describe("searchVehicles", () => {
  test("TKX08: tìm theo biển số, kèm tên loại và hãng", async () => {
    const rows = await searchVehicles({ keyword: "TST-TK-002" });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].bienSoXe, "TST-TK-002");
    assert.equal(rows[0].tenLoaiXe, LOAI);
    assert.equal(rows[0].hangXe, "TST-HANG");
  });

  test("TKX09: tìm theo màu xe", async () => {
    const rows = await searchVehicles({ keyword: "TSTDO", maLoaiXe });
    assert.deepEqual(rows.map((r) => r.bienSoXe), ["TST-TK-001", "TST-TK-003"]);
  });

  test("TKX10: lọc theo loại xe và trạng thái", async () => {
    const rows = await searchVehicles({ maLoaiXe, trangThai: "SAN_SANG" });
    assert.deepEqual(rows.map((r) => r.bienSoXe), ["TST-TK-001", "TST-TK-003"]);
  });

  test("TKX11: không có kết quả thì trả mảng rỗng", async () => {
    assert.deepEqual(await searchVehicles({ keyword: "KHONG-CO-XE-NAY" }), []);
  });

  test("TKX12: ký tự % và _ trong từ khóa không khớp mọi xe", async () => {
    assert.deepEqual(await searchVehicles({ keyword: "TST-TK-%" }), []);
    assert.deepEqual(await searchVehicles({ keyword: "TST_TK" }), []);
  });
});

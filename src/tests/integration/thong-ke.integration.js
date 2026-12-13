// Test tích hợp: countVehiclesByStatus, getMaintenanceCostByVehicle,
// Người phụ trách: Phạm Thị Phương Linh
//                getMaintenanceCostByMonth, getMostRentedVehicles
// Chạy: node --test src/tests/integration/thong-ke.integration.js
// Yêu cầu: MySQL đang chạy và đã seed (cần loai_xe 1, khach_hang 1, nhan_vien 1)
// Dữ liệu test dùng ngày năm 2099 để không lẫn với dữ liệu seed.
import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import {
  countVehiclesByStatus,
  getMaintenanceCostByVehicle,
  getMaintenanceCostByMonth,
  getMostRentedVehicles,
} from "../../services/thong-ke.js";
import {
  prisma,
  cleanupTestData,
  rejectsWith,
  insertVehicle,
  insertMaintenance,
  insertContract,
} from "../helpers/db.js";

beforeEach(cleanupTestData);
after(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});

describe("countVehiclesByStatus", () => {
  test("TK01: kết quả khớp với truy vấn GROUP BY và đủ 4 trạng thái", async () => {
    await insertVehicle("TST-TK01a", "SAN_SANG");
    await insertVehicle("TST-TK01b", "SAN_SANG");
    await insertVehicle("TST-TK01c", "NGUNG_HOAT_DONG");

    const result = await countVehiclesByStatus();
    const raw = await prisma.$queryRaw`SELECT trangThai, COUNT(*) AS n FROM xe GROUP BY trangThai`;
    const expected = Object.fromEntries(raw.map((r) => [r.trangThai, Number(r.n)]));

    assert.deepEqual(
      result.map((r) => r.trangThai),
      ["SAN_SANG", "DANG_THUE", "DANG_BAO_TRI", "NGUNG_HOAT_DONG"]
    );
    for (const r of result) {
      assert.equal(r.soLuong, expected[r.trangThai] ?? 0, `Sai số lượng trạng thái ${r.trangThai}`);
    }
    const sanSang = result.find((r) => r.trangThai === "SAN_SANG").soLuong;
    assert.ok(sanSang >= 2, "Phải tính ít nhất 2 xe SAN_SANG vừa thêm");
  });
});

describe("getMaintenanceCostByVehicle", () => {
  test("TK02: cộng đúng số lần và tổng chi phí bảo trì của một xe", async () => {
    const v = await insertVehicle("TST-TK02", "SAN_SANG");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 500000, "2099-01-10");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 250000, "2099-02-10");

    const result = await getMaintenanceCostByVehicle();
    const item = result.find((r) => r.maXe === v.maXe);
    assert.ok(item, "Phải có thống kê của xe vừa thêm");
    assert.equal(item.soLanBaoTri, 2);
    assert.equal(item.tongChiPhi, 750000);
  });

  test("TK03: xe chưa bảo trì lần nào thì không có trong kết quả", async () => {
    const v = await insertVehicle("TST-TK03", "SAN_SANG");
    const result = await getMaintenanceCostByVehicle();
    assert.equal(result.find((r) => r.maXe === v.maXe), undefined);
  });
});

describe("getMaintenanceCostByMonth", () => {
  test("TK04: gom đúng theo tháng trong năm, sắp xếp tăng dần", async () => {
    const v = await insertVehicle("TST-TK04", "SAN_SANG");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 100000, "2099-03-05");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 200000, "2099-03-20");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 400000, "2099-05-01");
    await insertMaintenance(v.maXe, "DA_HOAN_THANH", 999999, "2098-12-31"); // khác năm, không tính

    const result = await getMaintenanceCostByMonth(2099);
    assert.deepEqual(result, [
      { thang: 3, soLanBaoTri: 2, tongChiPhi: 300000 },
      { thang: 5, soLanBaoTri: 1, tongChiPhi: 400000 },
    ]);
  });

  test("TK05: năm không hợp lệ thì báo lỗi", async () => {
    await rejectsWith(getMaintenanceCostByMonth("abc"), "Năm không hợp lệ");
    await rejectsWith(getMaintenanceCostByMonth(20.5), "Năm không hợp lệ");
  });
});

describe("getMostRentedVehicles", () => {
  test("TK06: xe có nhiều hợp đồng nhất đứng đầu và không tính hợp đồng đã hủy", async () => {
    const v = await insertVehicle("TST-TK06", "SAN_SANG");
    // 5 hợp đồng hợp lệ + 1 hợp đồng đã hủy (không tính) => 5 lần thuê, nhiều hơn mọi xe trong dữ liệu seed
    for (let i = 1; i <= 5; i++) {
      await insertContract(v.maXe, "DA_TRA", `2099-0${i}-01 08:00:00`, `2099-0${i}-02 08:00:00`);
    }
    await insertContract(v.maXe, "DA_HUY", "2099-08-01 08:00:00", "2099-08-02 08:00:00");

    const result = await getMostRentedVehicles(1);
    assert.equal(result.length, 1);
    assert.deepEqual(result[0], { maXe: v.maXe, soLanThue: 5 });
  });

  test("TK07: giới hạn đúng số xe trả về theo tham số top", async () => {
    const result = await getMostRentedVehicles(2);
    assert.ok(result.length <= 2);
    for (let i = 1; i < result.length; i++) {
      assert.ok(result[i - 1].soLanThue >= result[i].soLanThue, "Phải sắp xếp giảm dần");
    }
  });
});

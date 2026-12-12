// chucnang.integration.js - TEST TICH HOP chay tren MySQL THAT (khong mock)
//
// Kiem tra cac nghiep vu Quan ly (xe, loai xe, bao tri) va rang buoc DB.
//
// CANH BAO: file nay XOA SACH du lieu trong cac bang. Chi chay tren DATABASE TEST rieng.
//
// Cach chay (Windows CMD):
//   1) Tao DB:  CREATE DATABASE manager_vehicle_rent_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
//   2) set TEST_DATABASE_URL=mysql://root:<mat_khau>@localhost:3306/manager_vehicle_rent_test
//   3) Chay migrate deploy trong terminal rieng voi DATABASE_URL=TEST_DATABASE_URL.
//   4) Mo terminal moi, chi dat TEST_DATABASE_URL va ALLOW_DESTRUCTIVE_TEST_DB=YES.
//   5) npm run test:integration (DATABASE_URL phai tro toi DB ung dung khac).
// (Khong dat TEST_DATABASE_URL thi toan bo test nay tu dong bi bo qua.)
import "dotenv/config";
import { test, describe, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getIsolatedTestDatabaseUrl } from "../../testDatabaseSafety.js";

const TEST_URL = process.env.TEST_DATABASE_URL;
const APPLICATION_URL = process.env.DATABASE_URL;
const skip = TEST_URL ? false : "Chưa đặt TEST_DATABASE_URL, bỏ qua test tích hợp";

let prisma;
let cn;
if (TEST_URL) {
  process.env.DATABASE_URL = getIsolatedTestDatabaseUrl({
    testUrl: TEST_URL,
    applicationUrl: APPLICATION_URL,
  });
  ({ prisma } = await import("../../prismaClient.js"));
  cn = await import("../../chucnang.js");
}

// ----- Tiện ích -----
const HOUR = 3600 * 1000;
const at = (hours) => new Date(Date.now() + hours * HOUR);

async function wipe() {
  await prisma.tinh_trang_tra_xe.deleteMany();
  await prisma.thanh_toan.deleteMany();
  await prisma.bao_tri.deleteMany();
  await prisma.hop_dong.deleteMany();
  await prisma.xe.deleteMany();
  await prisma.loai_xe.deleteMany();
  await prisma.khach_hang.deleteMany();
  await prisma.nhan_vien.deleteMany();
}

// Dữ liệu nền: 1 nhân viên, 2 khách, 1 loại xe, 3 xe 4 chỗ
async function baseline() {
  await prisma.nhan_vien.create({ data: { maNV: 1, hoTen: "NV Test" } });
  await prisma.khach_hang.createMany({
    data: [
      { maKH: 1, hoTen: "KH 1", CCCD: "T001" },
      { maKH: 2, hoTen: "KH 2", CCCD: "T002" },
    ],
  });
  await prisma.loai_xe.create({ data: { maLoaiXe: 1, tenLoaiXe: "Xe 4 cho", hangXe: "Toyota" } });
  await prisma.xe.createMany({
    data: [1, 2, 3].map((maXe) => ({
      maXe, maLoaiXe: 1, bienSoXe: `T-${maXe}`, soCho: 4, soKmDaChay: 1000, trangThai: "SAN_SANG",
    })),
  });
}

// Tạo thẳng hợp đồng trong DB (bỏ qua nghiệp vụ) để dựng tình huống
const makeContract = (data) =>
  prisma.hop_dong.create({ data: { maKH: 1, maXe: 1, maNV: 1, tienThue: 1000000, ...data } });

const xeOf = (maXe) => prisma.xe.findUnique({ where: { maXe } });

describe("Tích hợp MySQL", { skip }, () => {
  before(async () => { await wipe(); });
  after(async () => { await wipe(); await prisma.$disconnect(); });
  beforeEach(async () => { await wipe(); await baseline(); });

  // =====================================================
  // Tìm xe khả dụng
  // =====================================================
  test("IT08 - findAvailableVehicles loại xe có lịch (kể cả đệm), giữ xe khác và lọc theo loại", async () => {
    await makeContract({ ngayThue: new Date("2030-06-01T08:00:00Z"), ngayTra: new Date("2030-06-03T08:00:00Z"), trangThai: "CHO_XAC_NHAN" });
    const list = await cn.findAvailableVehicles("2030-06-03T09:00:00Z", "2030-06-04T09:00:00Z");
    assert.deepEqual(list.map((x) => x.maXe).sort(), [2, 3]); // xe 1 còn trong thời gian đệm
    const khongCoLoai = await cn.findAvailableVehicles("2030-06-10T00:00:00Z", "2030-06-11T00:00:00Z", 999);
    assert.equal(khongCoLoai.length, 0);
  });

  // =====================================================
  // Bảo trì
  // =====================================================
  test("IT15 - Bảo trì: chặn khi có hợp đồng sắp tới; không tạo phiếu thứ hai; hoàn thành trả xe về SAN_SANG", async () => {
    await makeContract({ ngayThue: new Date("2030-08-01T08:00:00Z"), ngayTra: new Date("2030-08-03T08:00:00Z"), trangThai: "CHO_XAC_NHAN" });
    await assert.rejects(() => cn.startMaintenance(1, "Thay nhớt"), /hợp đồng sắp tới/);

    const phieu = await cn.startMaintenance(2, "Thay nhớt", 300000);
    assert.equal((await xeOf(2)).trangThai, "DANG_BAO_TRI");
    await assert.rejects(() => cn.startMaintenance(2, "Lần hai"), /đang trong quá trình bảo trì/);

    await cn.completeMaintenance(phieu.maBT, 350000);
    assert.equal((await xeOf(2)).trangThai, "SAN_SANG");
    const costs = await cn.getMaintenanceCostByVehicle();
    assert.equal(costs.find((c) => c.maXe === 2).tongChiPhi, 350000);
  });

  // =====================================================
  // Ràng buộc của DB (CHECK / UNIQUE)
  // =====================================================
  test("IT16 - DB từ chối: ngày trả <= ngày thuê, số tiền <= 0, nhiên liệu > 100, trả xe trùng hợp đồng", async () => {
    await assert.rejects(() => makeContract({ ngayThue: at(10), ngayTra: at(5) }));
    const hd = await makeContract({ ngayThue: at(1), ngayTra: at(2) });
    await assert.rejects(() => prisma.thanh_toan.create({ data: { maHD: hd.maHD, soTien: 0, phuongThuc: "TIEN_MAT" } }));
    await assert.rejects(() => prisma.tinh_trang_tra_xe.create({ data: { maHD: hd.maHD, mucNhienLieu: 150 } }));

    await prisma.tinh_trang_tra_xe.create({ data: { maHD: hd.maHD, mucNhienLieu: 50 } });
    await assert.rejects(() => prisma.tinh_trang_tra_xe.create({ data: { maHD: hd.maHD, mucNhienLieu: 60 } }));
  });

  test("IT17 - DB từ chối xóa khi còn dữ liệu liên quan (RESTRICT) và biển số/CCCD trùng (UNIQUE)", async () => {
    await makeContract({ ngayThue: at(1), ngayTra: at(2) });
    await assert.rejects(() => prisma.xe.delete({ where: { maXe: 1 } }));
    await assert.rejects(() => prisma.khach_hang.delete({ where: { maKH: 1 } }));
    await assert.rejects(() => prisma.xe.create({ data: { maLoaiXe: 1, bienSoXe: "T-1", soCho: 4 } }));
    await assert.rejects(() => prisma.khach_hang.create({ data: { hoTen: "Trùng", CCCD: "T001" } }));
  });
});

// =====================================================
// Dữ liệu mẫu (prisma/seed.js) phải tự nhất quán
// =====================================================
describe("Tích hợp MySQL - Dữ liệu mẫu", { skip }, () => {
  const projectRoot = fileURLToPath(new URL("../../../", import.meta.url));
  let xe, baoTri;

  before(async () => {
    await wipe();
    execFileSync(process.execPath, ["prisma/seed.js"], {
      cwd: projectRoot,
      env: {
        ...process.env,
        DATABASE_URL: APPLICATION_URL,
        TEST_DATABASE_URL: TEST_URL,
      },
      stdio: "pipe",
    });
    [xe, baoTri] = await Promise.all([
      prisma.xe.findMany(), prisma.bao_tri.findMany(),
    ]);
  });
  after(async () => { await wipe(); });

  test("IT21 - Xe DANG_BAO_TRI <=> có phiếu bảo trì chưa hoàn thành", () => {
    for (const x of xe) {
      const moPhieu = baoTri.some((b) => b.maXe === x.maXe && b.trangThai !== "DA_HOAN_THANH");
      assert.equal(x.trangThai === "DANG_BAO_TRI", moPhieu, `xe ${x.maXe}`);
    }
  });
});

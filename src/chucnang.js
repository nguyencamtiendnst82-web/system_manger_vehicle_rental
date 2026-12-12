// chucnang.js - Nghiệp vụ và thống kê thuộc phạm vi Quản lý (xe, bảo trì, thống kê xe)
//
// Phần 1: Nghiệp vụ
//   1.1 Xe      : findAvailableVehicles
//   1.2 Bảo trì : startMaintenance, completeMaintenance
// Phần 2: Thống kê
//   countVehiclesByStatus, getMaintenanceCostByVehicle, getMostRentedVehicles
//
// Lưu ý:
// - Các thao tác ghi đều chạy trong transaction và khóa dòng (SELECT ... FOR UPDATE)
//   trên xe liên quan để tránh xung đột khi nhiều người thao tác cùng lúc.
// - CRUD thô của từng bảng nằm trong thư mục crud/ (xem crud/index.js).
import { prisma } from "./prismaClient.js";

// =====================================================
// HẰNG SỐ
// =====================================================

// Các trạng thái hợp đồng đang "giữ" xe (xe không được cho thuê trùng)
const ACTIVE_CONTRACT_STATUSES = ["CHO_XAC_NHAN", "DA_XAC_NHAN", "DANG_THUE"];

const HOUR_MS = 60 * 60 * 1000;

// ----- Thời gian đệm giữa hai hợp đồng liên tiếp của cùng một xe -----
// Dành cho vệ sinh/kiểm tra xe và chống rủi ro trả trễ nhẹ: hợp đồng sau chỉ được
// bắt đầu sau khi hợp đồng trước kết thúc ít nhất TURNAROUND_BUFFER_HOURS giờ.
const TURNAROUND_BUFFER_HOURS = 4;
const BUFFER_MS = TURNAROUND_BUFFER_HOURS * HOUR_MS;

// =====================================================
// HÀM TIỆN ÍCH (dùng nội bộ)
// =====================================================

// Lấy xe theo mã, ném lỗi nếu không tồn tại
async function getVehicleOrThrow(db, maXe, options = {}) {
  const vehicle = await db.xe.findUnique({ where: { maXe }, ...options });
  if (!vehicle) throw new Error("Không tìm thấy xe");
  return vehicle;
}

// Lấy phiếu bảo trì theo mã, ném lỗi nếu không tồn tại
async function getMaintenanceOrThrow(db, maBT) {
  const maintenance = await db.bao_tri.findUnique({ where: { maBT } });
  if (!maintenance) throw new Error("Không tìm thấy phiếu bảo trì");
  return maintenance;
}

// Khóa dòng xe đến hết transaction: các thao tác trên cùng một xe sẽ chạy lần lượt.
// Chỉ có tác dụng khi db là tx (trong $transaction).
async function lockVehicle(db, maXe) {
  await db.$queryRaw`SELECT maXe FROM xe WHERE maXe = ${maXe} FOR UPDATE`;
}

// Chuyển chuỗi/Date thành Date, ném lỗi nếu không hợp lệ
function parseDate(value, label) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`${label} không hợp lệ`);
  return date;
}

// Kiểm tra khoảng thời gian thuê hợp lệ, trả về { from, to }
function parseRange(rentDate, returnDate) {
  const from = parseDate(rentDate, "Ngày thuê");
  const to = parseDate(returnDate, "Ngày trả");
  if (!(to > from)) throw new Error("Ngày trả phải sau ngày thuê");
  return { from, to };
}

// Khoảng thời gian cần kiểm tra trùng lịch: [from, to) mở rộng thêm thời gian đệm hai đầu
function bufferedRange(from, to) {
  return {
    ngayThue: { lt: new Date(to.getTime() + BUFFER_MS) },
    ngayTra: { gt: new Date(from.getTime() - BUFFER_MS) },
  };
}

// =====================================================
// PHẦN 1: NGHIỆP VỤ
// =====================================================
const VEHICLE_STATUSES = ["SAN_SANG", "DANG_THUE", "DANG_BAO_TRI", "NGUNG_HOAT_DONG"];

// ----- 1.1 Xe -----

// Nhập xe mới: trạng thái luôn là SAN_SANG
// Chức năng: nhập xe | Dùng khi: công ty mua thêm xe.
export async function addVehicle({ maLoaiXe, bienSoXe, mauXe, soKmDaChay = 0, soCho }) {
  const plate = String(bienSoXe ?? "").trim().toUpperCase();
  if (!plate) throw new Error("Biển số xe không được để trống");
  if (!Number.isInteger(soCho) || soCho <= 0) throw new Error("Số chỗ phải là số nguyên dương");
  if (!Number.isInteger(soKmDaChay) || soKmDaChay < 0) throw new Error("Số km đã chạy không hợp lệ");

  const loaiXe = await prisma.loai_xe.findUnique({ where: { maLoaiXe } });
  if (!loaiXe) throw new Error("Loại xe không tồn tại");

  try {
    return await prisma.xe.create({
      data: { maLoaiXe, bienSoXe: plate, mauXe, soKmDaChay, soCho, trangThai: "SAN_SANG" },
      include: { loai_xe: true },
    });
  } catch (err) {
    if (err.code === "P2002") throw new Error("Biển số xe đã tồn tại");
    throw err;
  }
}

// Đổi trạng thái xe thủ công: chỉ SAN_SANG <-> NGUNG_HOAT_DONG
// DANG_THUE do module Đặt hàng/Giao hàng cập nhật; DANG_BAO_TRI đi qua startMaintenance.
// Chức năng: cập nhật trạng thái xe | Dùng khi: ngừng khai thác hoặc đưa xe hoạt động lại.
export async function changeVehicleStatus(maXe, trangThai) {
  if (!VEHICLE_STATUSES.includes(trangThai)) throw new Error("Trạng thái xe không hợp lệ");
  return prisma.$transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "DANG_THUE") {
      throw new Error("Xe đang được thuê, không thể đổi trạng thái");
    }
    if (vehicle.trangThai === "DANG_BAO_TRI") {
      throw new Error("Xe đang bảo trì, hãy hoàn thành phiếu bảo trì trước");
    }
    if (trangThai === "DANG_THUE") {
      throw new Error("Trạng thái DANG_THUE do module Đặt hàng/Giao hàng cập nhật");
    }
    if (trangThai === "DANG_BAO_TRI") {
      throw new Error("Hãy dùng startMaintenance để đưa xe vào bảo trì");
    }
    if (vehicle.trangThai === trangThai) throw new Error("Xe đã ở trạng thái này");
    return tx.xe.update({ where: { maXe }, data: { trangThai } });
  });
}

// ----- 1.2 Bảo trì -----

// Bắt đầu bảo trì xe: xe -> DANG_BAO_TRI
// Chức năng: mở phiếu bảo trì | Dùng khi: xe cần sửa hoặc kiểm tra.
export async function startMaintenance(maXe, noiDung, chiPhi = 0) {
  if (!(Number.isFinite(Number(chiPhi)) && Number(chiPhi) >= 0)) {
    throw new Error("Chi phí bảo trì không hợp lệ");
  }
  return prisma.$transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "DANG_THUE") {
      throw new Error("Xe đang được thuê, không thể bảo trì lúc này");
    }
    if (vehicle.trangThai === "DANG_BAO_TRI") {
      throw new Error("Xe đang trong quá trình bảo trì");
    }
    if (vehicle.trangThai === "NGUNG_HOAT_DONG") {
      throw new Error("Xe đã ngừng hoạt động, không thể bảo trì");
    }
    const upcoming = await tx.hop_dong.findFirst({
      where: {
        maXe,
        trangThai: { in: ACTIVE_CONTRACT_STATUSES },
        ngayTra: { gt: new Date() },
      },
    });
    if (upcoming) {
      throw new Error("Xe đã có hợp đồng sắp tới, không thể bảo trì lúc này");
    }
    await tx.xe.update({ where: { maXe }, data: { trangThai: "DANG_BAO_TRI" } });
    return tx.bao_tri.create({
      data: {
        maXe,
        noiDung,
        chiPhi,
        ngayBatDau: new Date(),
        trangThai: "DANG_BAO_TRI",
      },
    });
  });
}

// Hoàn thành bảo trì: xe -> SAN_SANG (chỉ khi xe đang bảo trì và không còn phiếu mở khác)
// Chức năng: đóng phiếu bảo trì | Dùng khi: xe đã sửa xong.
export async function completeMaintenance(maBT, chiPhi) {
  if (chiPhi != null && !(Number.isFinite(Number(chiPhi)) && Number(chiPhi) >= 0)) {
    throw new Error("Chi phí bảo trì không hợp lệ");
  }
  return prisma.$transaction(async (tx) => {
    const maintenance = await getMaintenanceOrThrow(tx, maBT);
    if (maintenance.trangThai === "DA_HOAN_THANH") {
      throw new Error("Phiếu này đã hoàn thành");
    }
    await lockVehicle(tx, maintenance.maXe);
    const { count } = await tx.bao_tri.updateMany({
      where: { maBT, trangThai: { not: "DA_HOAN_THANH" } },
      data: {
        trangThai: "DA_HOAN_THANH",
        ngayKetThuc: new Date(),
        ...(chiPhi != null ? { chiPhi } : {}),
      },
    });
    if (count === 0) throw new Error("Phiếu này đã hoàn thành");

    const stillOpen = await tx.bao_tri.count({
      where: { maXe: maintenance.maXe, trangThai: { not: "DA_HOAN_THANH" } },
    });
    if (stillOpen === 0) {
      const vehicle = await getVehicleOrThrow(tx, maintenance.maXe);
      if (vehicle.trangThai === "DANG_BAO_TRI") {
        await tx.xe.update({ where: { maXe: maintenance.maXe }, data: { trangThai: "SAN_SANG" } });
      }
    }
    return getMaintenanceOrThrow(tx, maBT);
  });
}

// =====================================================
// PHẦN 2: THỐNG KÊ
// =====================================================

// Số xe theo từng trạng thái
// Chức năng: đếm xe theo trạng thái | Dùng khi: hiển thị thống kê đội xe.
export async function countVehiclesByStatus() {
  const result = await prisma.xe.groupBy({
    by: ["trangThai"],
    _count: { _all: true },
  });
  return result.map((r) => ({ trangThai: r.trangThai, soLuong: r._count._all }));
}

// Chi phí bảo trì theo từng xe
// Chức năng: cộng chi phí bảo trì theo xe | Dùng khi: xem xe nào tốn chi phí sửa chữa.
export async function getMaintenanceCostByVehicle() {
  const result = await prisma.bao_tri.groupBy({
    by: ["maXe"],
    _sum: { chiPhi: true },
    _count: { _all: true },
  });
  return result.map((r) => ({
    maXe: r.maXe,
    soLanBaoTri: r._count._all,
    tongChiPhi: Number(r._sum.chiPhi ?? 0),
  }));
}

// Các xe được thuê nhiều nhất
// Chức năng: xếp hạng xe được thuê nhiều | Dùng khi: xem thống kê xe phổ biến.
export async function getMostRentedVehicles(top = 5) {
  const result = await prisma.hop_dong.groupBy({
    by: ["maXe"],
    where: { trangThai: { not: "DA_HUY" } },
    _count: { _all: true },
    orderBy: { _count: { maXe: "desc" } },
    take: top,
  });
  return result.map((r) => ({ maXe: r.maXe, soLanThue: r._count._all }));
}

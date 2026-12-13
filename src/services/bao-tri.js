// services/bao-tri.js - Quản lý bảo trì xe
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chức năng: scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance
// Lưu ý: các thao tác ghi chạy trong transaction và khóa dòng xe (SELECT ... FOR UPDATE).
import { prisma } from "../prismaClient.js";
import { getVehicleOrThrow, lockVehicle } from "./shared.js";

// Các trạng thái hợp đồng đang "giữ" xe (xe không được đưa đi bảo trì)
const ACTIVE_CONTRACT_STATUSES = ["CHO_XAC_NHAN", "DA_XAC_NHAN", "DANG_THUE"];

// Lấy phiếu bảo trì theo mã, ném lỗi nếu không tồn tại
async function getMaintenanceOrThrow(db, maBT) {
  const maintenance = await db.bao_tri.findUnique({ where: { maBT } });
  if (!maintenance) throw new Error("Không tìm thấy phiếu bảo trì");
  return maintenance;
}

// Kiểm tra chi phí bảo trì: số hữu hạn, không âm
function assertValidCost(chiPhi) {
  if (!(Number.isFinite(Number(chiPhi)) && Number(chiPhi) >= 0)) {
    throw new Error("Chi phí bảo trì không hợp lệ");
  }
}

// Điều kiện để đưa xe vào bảo trì (dùng chung cho startMaintenance và startMaintenanceFromPlan)
async function assertVehicleCanStartMaintenance(tx, vehicle) {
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
      maXe: vehicle.maXe,
      trangThai: { in: ACTIVE_CONTRACT_STATUSES },
      ngayTra: { gt: new Date() },
    },
  });
  if (upcoming) {
    throw new Error("Xe đã có hợp đồng sắp tới, không thể bảo trì lúc này");
  }
}

// Lập lịch bảo trì: tạo phiếu CHO_BAO_TRI, chưa đổi trạng thái xe
// Chức năng: đặt lịch bảo trì | Dùng khi: biết trước ngày xe cần bảo dưỡng.
export async function scheduleMaintenance(maXe, noiDung, ngayBatDau, chiPhi = 0) {
  assertValidCost(chiPhi);
  const start = new Date(ngayBatDau);
  if (ngayBatDau == null || Number.isNaN(start.getTime())) {
    throw new Error("Ngày bắt đầu bảo trì không hợp lệ");
  }
  return prisma.$transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "NGUNG_HOAT_DONG") {
      throw new Error("Xe đã ngừng hoạt động, không thể lập lịch bảo trì");
    }
    return tx.bao_tri.create({
      data: { maXe, noiDung, chiPhi, ngayBatDau: start, trangThai: "CHO_BAO_TRI" },
    });
  });
}

// Bắt đầu bảo trì xe ngay: tạo phiếu DANG_BAO_TRI, xe -> DANG_BAO_TRI
// Chức năng: mở phiếu bảo trì | Dùng khi: xe cần sửa hoặc kiểm tra.
export async function startMaintenance(maXe, noiDung, chiPhi = 0) {
  assertValidCost(chiPhi);
  return prisma.$transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    await assertVehicleCanStartMaintenance(tx, vehicle);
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

// Bắt đầu bảo trì theo phiếu đã lập lịch: phiếu CHO_BAO_TRI -> DANG_BAO_TRI, xe -> DANG_BAO_TRI
// Chức năng: thực hiện lịch bảo trì | Dùng khi: đến ngày bảo trì đã hẹn.
export async function startMaintenanceFromPlan(maBT) {
  return prisma.$transaction(async (tx) => {
    const plan = await getMaintenanceOrThrow(tx, maBT);
    await lockVehicle(tx, plan.maXe);
    const current = await getMaintenanceOrThrow(tx, maBT);
    if (current.trangThai !== "CHO_BAO_TRI") {
      throw new Error("Phiếu bảo trì không ở trạng thái chờ bảo trì");
    }
    const vehicle = await getVehicleOrThrow(tx, current.maXe);
    await assertVehicleCanStartMaintenance(tx, vehicle);
    await tx.xe.update({ where: { maXe: current.maXe }, data: { trangThai: "DANG_BAO_TRI" } });
    await tx.bao_tri.update({
      where: { maBT },
      data: { trangThai: "DANG_BAO_TRI", ngayBatDau: new Date() },
    });
    return getMaintenanceOrThrow(tx, maBT);
  });
}

// Hoàn thành bảo trì: xe -> SAN_SANG (chỉ khi xe đang bảo trì và không còn phiếu đang bảo trì khác)
// Chức năng: đóng phiếu bảo trì | Dùng khi: xe đã sửa xong.
export async function completeMaintenance(maBT, chiPhi) {
  if (chiPhi != null) assertValidCost(chiPhi);
  return prisma.$transaction(async (tx) => {
    const maintenance = await getMaintenanceOrThrow(tx, maBT);
    if (maintenance.trangThai === "DA_HOAN_THANH") {
      throw new Error("Phiếu này đã hoàn thành");
    }
    if (maintenance.trangThai === "CHO_BAO_TRI") {
      throw new Error("Phiếu bảo trì chưa bắt đầu, hãy bắt đầu bảo trì trước");
    }
    await lockVehicle(tx, maintenance.maXe);
    const { count } = await tx.bao_tri.updateMany({
      where: { maBT, trangThai: "DANG_BAO_TRI" },
      data: {
        trangThai: "DA_HOAN_THANH",
        ngayKetThuc: new Date(),
        ...(chiPhi != null ? { chiPhi } : {}),
      },
    });
    if (count === 0) throw new Error("Phiếu này đã hoàn thành");

    // Phiếu CHO_BAO_TRI (mới lập lịch) không giữ xe, chỉ tính phiếu đang bảo trì
    const stillOpen = await tx.bao_tri.count({
      where: { maXe: maintenance.maXe, trangThai: "DANG_BAO_TRI" },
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

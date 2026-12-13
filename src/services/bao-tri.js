// services/bao-tri.js - Quản lý bảo trì xe
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chức năng: scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance
// Lưu ý: các thao tác ghi chạy trong transaction và khóa dòng xe (SELECT ... FOR UPDATE).
import { transaction } from "../db.js";
import { getVehicleOrThrow, lockVehicle } from "./shared.js";

// Các trạng thái hợp đồng đang "giữ" xe (xe không được đưa đi bảo trì)
const ACTIVE_CONTRACT_STATUSES = ["CHO_XAC_NHAN", "DA_XAC_NHAN", "DANG_THUE"];

// Lấy phiếu bảo trì theo mã, ném lỗi nếu không tồn tại
async function getMaintenanceOrThrow(db, maBT) {
  const rows = await db.query(
    "SELECT maBT, maXe, noiDung, ngayBatDau, ngayKetThuc, chiPhi, trangThai FROM bao_tri WHERE maBT = ?",
    [maBT]
  );
  const maintenance = rows[0];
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
  const upcoming = await tx.query(
    `SELECT maHD FROM hop_dong
     WHERE maXe = ? AND trangThai IN (?, ?, ?) AND ngayTra > ?
     LIMIT 1`,
    [vehicle.maXe, ...ACTIVE_CONTRACT_STATUSES, new Date()]
  );
  if (upcoming.length > 0) {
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
  const startDateStr = start.toISOString().slice(0, 10);
  return transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "NGUNG_HOAT_DONG") {
      throw new Error("Xe đã ngừng hoạt động, không thể lập lịch bảo trì");
    }
    const res = await tx.execute(
      `INSERT INTO bao_tri (maXe, noiDung, chiPhi, ngayBatDau, trangThai)
       VALUES (?, ?, ?, ?, 'CHO_BAO_TRI')`,
      [maXe, noiDung ?? null, chiPhi, startDateStr]
    );
    return getMaintenanceOrThrow(tx, res.insertId);
  });
}

// Bắt đầu bảo trì xe ngay: tạo phiếu DANG_BAO_TRI, xe -> DANG_BAO_TRI
// Chức năng: mở phiếu bảo trì | Dùng khi: xe cần sửa hoặc kiểm tra.
export async function startMaintenance(maXe, noiDung, chiPhi = 0) {
  assertValidCost(chiPhi);
  return transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    await assertVehicleCanStartMaintenance(tx, vehicle);
    await tx.execute("UPDATE xe SET trangThai = 'DANG_BAO_TRI' WHERE maXe = ?", [maXe]);
    const res = await tx.execute(
      `INSERT INTO bao_tri (maXe, noiDung, chiPhi, ngayBatDau, trangThai)
       VALUES (?, ?, ?, ?, 'DANG_BAO_TRI')`,
      [maXe, noiDung ?? null, chiPhi, new Date()]
    );
    return getMaintenanceOrThrow(tx, res.insertId);
  });
}

// Bắt đầu bảo trì theo phiếu đã lập lịch: phiếu CHO_BAO_TRI -> DANG_BAO_TRI, xe -> DANG_BAO_TRI
// Chức năng: thực hiện lịch bảo trì | Dùng khi: đến ngày bảo trì đã hẹn.
export async function startMaintenanceFromPlan(maBT) {
  return transaction(async (tx) => {
    const plan = await getMaintenanceOrThrow(tx, maBT);
    await lockVehicle(tx, plan.maXe);
    const current = await getMaintenanceOrThrow(tx, maBT);
    if (current.trangThai !== "CHO_BAO_TRI") {
      throw new Error("Phiếu bảo trì không ở trạng thái chờ bảo trì");
    }
    const vehicle = await getVehicleOrThrow(tx, current.maXe);
    await assertVehicleCanStartMaintenance(tx, vehicle);
    await tx.execute("UPDATE xe SET trangThai = 'DANG_BAO_TRI' WHERE maXe = ?", [current.maXe]);
    await tx.execute(
      "UPDATE bao_tri SET trangThai = 'DANG_BAO_TRI', ngayBatDau = ? WHERE maBT = ?",
      [new Date(), maBT]
    );
    return getMaintenanceOrThrow(tx, maBT);
  });
}

// Hoàn thành bảo trì: xe -> SAN_SANG (chỉ khi xe đang bảo trì và không còn phiếu đang bảo trì khác)
// Chức năng: đóng phiếu bảo trì | Dùng khi: xe đã sửa xong.
export async function completeMaintenance(maBT, chiPhi) {
  if (chiPhi != null) assertValidCost(chiPhi);
  return transaction(async (tx) => {
    const maintenance = await getMaintenanceOrThrow(tx, maBT);
    if (maintenance.trangThai === "DA_HOAN_THANH") {
      throw new Error("Phiếu này đã hoàn thành");
    }
    if (maintenance.trangThai === "CHO_BAO_TRI") {
      throw new Error("Phiếu bảo trì chưa bắt đầu, hãy bắt đầu bảo trì trước");
    }
    await lockVehicle(tx, maintenance.maXe);
    const res = await tx.execute(
      `UPDATE bao_tri
       SET trangThai = 'DA_HOAN_THANH',
           ngayKetThuc = ?,
           chiPhi = COALESCE(?, chiPhi)
       WHERE maBT = ? AND trangThai = 'DANG_BAO_TRI'`,
      [new Date(), chiPhi ?? null, maBT]
    );
    if (res.affectedRows === 0) throw new Error("Phiếu này đã hoàn thành");

    // Phiếu CHO_BAO_TRI (mới lập lịch) không giữ xe, chỉ tính phiếu đang bảo trì
    const openRows = await tx.query(
      "SELECT COUNT(*) AS n FROM bao_tri WHERE maXe = ? AND trangThai = 'DANG_BAO_TRI'",
      [maintenance.maXe]
    );
    if (Number(openRows[0].n) === 0) {
      const vehicle = await getVehicleOrThrow(tx, maintenance.maXe);
      if (vehicle.trangThai === "DANG_BAO_TRI") {
        await tx.execute("UPDATE xe SET trangThai = 'SAN_SANG' WHERE maXe = ?", [maintenance.maXe]);
      }
    }
    return getMaintenanceOrThrow(tx, maBT);
  });
}

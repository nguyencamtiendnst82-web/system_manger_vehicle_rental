// services/thong-ke.js - Thống kê xe
// Người phụ trách: Phạm Thị Phương Linh
// Chức năng: countVehiclesByStatus, getMaintenanceCostByVehicle, getMaintenanceCostByMonth, getMostRentedVehicles
import { query } from "../db.js";
import { VEHICLE_STATUSES } from "./shared.js";

// Số xe theo từng trạng thái (đủ 4 trạng thái, trạng thái không có xe trả về 0)
// Chức năng: đếm xe theo trạng thái | Dùng khi: hiển thị thống kê đội xe.
export async function countVehiclesByStatus() {
  const rows = await query("SELECT trangThai, COUNT(*) AS soLuong FROM xe GROUP BY trangThai");
  const counts = Object.fromEntries(rows.map((r) => [r.trangThai, Number(r.soLuong)]));
  return VEHICLE_STATUSES.map((trangThai) => ({ trangThai, soLuong: counts[trangThai] ?? 0 }));
}

// Chi phí bảo trì theo từng xe
// Chức năng: cộng chi phí bảo trì theo xe | Dùng khi: xem xe nào tốn chi phí sửa chữa.
export async function getMaintenanceCostByVehicle() {
  const rows = await query(
    `SELECT maXe,
            COUNT(*) AS soLanBaoTri,
            COALESCE(SUM(chiPhi), 0) AS tongChiPhi
     FROM bao_tri
     GROUP BY maXe`
  );
  return rows.map((r) => ({
    maXe: Number(r.maXe),
    soLanBaoTri: Number(r.soLanBaoTri),
    tongChiPhi: Number(r.tongChiPhi),
  }));
}

// Chi phí bảo trì theo từng tháng của một năm (tính theo ngày bắt đầu bảo trì)
// Chức năng: thống kê chi phí bảo trì theo tháng | Dùng khi: lập báo cáo chi phí đội xe.
export async function getMaintenanceCostByMonth(year) {
  if (!Number.isInteger(year) || year < 1900 || year > 9999) throw new Error("Năm không hợp lệ");
  const rows = await query(
    `SELECT MONTH(ngayBatDau) AS thang,
            COUNT(*) AS soLan,
            COALESCE(SUM(chiPhi), 0) AS tongChiPhi
     FROM bao_tri
     WHERE ngayBatDau IS NOT NULL AND YEAR(ngayBatDau) = ?
     GROUP BY MONTH(ngayBatDau)
     ORDER BY thang`,
    [year]
  );
  return rows.map((r) => ({
    thang: Number(r.thang),
    soLanBaoTri: Number(r.soLan),
    tongChiPhi: Number(r.tongChiPhi),
  }));
}

// Các xe được thuê nhiều nhất (chỉ đọc dữ liệu hợp đồng, không tính hợp đồng đã hủy)
// Chức năng: xếp hạng xe được thuê nhiều | Dùng khi: xem thống kê xe phổ biến.
export async function getMostRentedVehicles(top = 5) {
  const rows = await query(
    `SELECT maXe, COUNT(*) AS soLanThue
     FROM hop_dong
     WHERE trangThai <> 'DA_HUY'
     GROUP BY maXe
     ORDER BY soLanThue DESC
     LIMIT ?`,
    [Number(top)]
  );
  return rows.map((r) => ({
    maXe: Number(r.maXe),
    soLanThue: Number(r.soLanThue),
  }));
}

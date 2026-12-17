// services/tim-kiem-xe.js - Tìm kiếm xe (dành cho nhân viên quản lý, chỉ đọc)
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chức năng: searchVehicles
// Lưu ý: không kiểm tra xe trống theo ngày thuê (thuộc module Tìm kiếm / Đặt hàng của nhóm khác).
import { query } from "../db.js";
import { VEHICLE_STATUSES } from "./shared.js";

// Tìm xe theo từ khóa (biển số hoặc màu xe), loại xe và trạng thái; mọi điều kiện đều tùy chọn.
// Chức năng: lọc danh sách xe | Dùng khi: nhân viên cần tra cứu xe trong đội xe.
export async function searchVehicles({ keyword, maLoaiXe, trangThai } = {}) {
  const where = [];
  const params = [];

  if (keyword !== undefined && keyword !== null && String(keyword).trim() !== "") {
    // Escape % _ \ để người dùng gõ ký tự đặc biệt vẫn được hiểu là chữ thường
    const kw = String(keyword).trim().replace(/[\\%_]/g, (c) => `\\${c}`);
    where.push("(x.bienSoXe LIKE ? OR x.mauXe LIKE ?)");
    params.push(`%${kw}%`, `%${kw}%`);
  }
  if (maLoaiXe !== undefined && maLoaiXe !== null) {
    if (!Number.isInteger(maLoaiXe) || maLoaiXe <= 0) throw new Error("Mã loại xe không hợp lệ");
    where.push("x.maLoaiXe = ?");
    params.push(maLoaiXe);
  }
  if (trangThai !== undefined && trangThai !== null) {
    if (!VEHICLE_STATUSES.includes(trangThai)) throw new Error("Trạng thái xe không hợp lệ");
    where.push("x.trangThai = ?");
    params.push(trangThai);
  }

  const sql =
    `SELECT x.maXe, x.maLoaiXe, l.tenLoaiXe, l.hangXe, x.bienSoXe, x.mauXe, x.soKmDaChay, x.trangThai, x.soCho
     FROM xe x JOIN loai_xe l ON l.maLoaiXe = x.maLoaiXe` +
    (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
    " ORDER BY x.maXe";
  return query(sql, params);
}

// services/loai-xe.js - Quản lý loại xe
// Người phụ trách: Phạm Thị Phương Linh
// Chức năng: addVehicleType, updateVehicleType, deleteVehicleType
import { query, execute, transaction } from "../db.js";

function normalizeTypeFields(data) {
  const result = {};
  if (data.tenLoaiXe !== undefined) {
    const ten = String(data.tenLoaiXe ?? "").trim();
    if (!ten) throw new Error("Tên loại xe không được để trống");
    result.tenLoaiXe = ten;
  }
  if (data.hangXe !== undefined) {
    const hang = String(data.hangXe ?? "").trim();
    if (!hang) throw new Error("Hãng xe không được để trống");
    result.hangXe = hang;
  }
  return result;
}

// Thêm loại xe (không trùng cả tên loại và hãng)
// Chức năng: thêm loại xe | Dùng khi: công ty mở rộng dòng xe.
export async function addVehicleType({ tenLoaiXe, hangXe }) {
  if (tenLoaiXe === undefined) throw new Error("Tên loại xe không được để trống");
  if (hangXe === undefined) throw new Error("Hãng xe không được để trống");
  const data = normalizeTypeFields({ tenLoaiXe, hangXe });
  const existed = await query(
    "SELECT maLoaiXe FROM loai_xe WHERE tenLoaiXe = ? AND hangXe = ? LIMIT 1",
    [data.tenLoaiXe, data.hangXe]
  );
  if (existed.length > 0) throw new Error("Loại xe đã tồn tại");
  const res = await execute(
    "INSERT INTO loai_xe (tenLoaiXe, hangXe) VALUES (?, ?)",
    [data.tenLoaiXe, data.hangXe]
  );
  const rows = await query(
    "SELECT maLoaiXe, tenLoaiXe, hangXe FROM loai_xe WHERE maLoaiXe = ?",
    [res.insertId]
  );
  return rows[0];
}

// Sửa loại xe (tên loại, hãng)
// Chức năng: sửa loại xe | Dùng khi: nhập sai tên hoặc hãng.
export async function updateVehicleType(maLoaiXe, data = {}) {
  const changes = normalizeTypeFields({ tenLoaiXe: data.tenLoaiXe, hangXe: data.hangXe });
  if (Object.keys(changes).length === 0) throw new Error("Không có thông tin cần sửa");
  return transaction(async (tx) => {
    const currentRows = await tx.query(
      "SELECT maLoaiXe, tenLoaiXe, hangXe FROM loai_xe WHERE maLoaiXe = ?",
      [maLoaiXe]
    );
    const current = currentRows[0];
    if (!current) throw new Error("Không tìm thấy loại xe");

    const nextTen = changes.tenLoaiXe ?? current.tenLoaiXe;
    const nextHang = changes.hangXe ?? current.hangXe;
    const dupRows = await tx.query(
      "SELECT maLoaiXe FROM loai_xe WHERE tenLoaiXe = ? AND hangXe = ? AND maLoaiXe <> ? LIMIT 1",
      [nextTen, nextHang, maLoaiXe]
    );
    if (dupRows.length > 0) throw new Error("Loại xe đã tồn tại");

    await tx.execute(
      "UPDATE loai_xe SET tenLoaiXe = ?, hangXe = ? WHERE maLoaiXe = ?",
      [nextTen, nextHang, maLoaiXe]
    );
    const updatedRows = await tx.query(
      "SELECT maLoaiXe, tenLoaiXe, hangXe FROM loai_xe WHERE maLoaiXe = ?",
      [maLoaiXe]
    );
    return updatedRows[0];
  });
}

// Xóa loại xe: không xóa nếu còn xe thuộc loại này
// Chức năng: xóa loại xe | Dùng khi: loại xe không còn sử dụng.
export async function deleteVehicleType(maLoaiXe) {
  return transaction(async (tx) => {
    const currentRows = await tx.query(
      "SELECT maLoaiXe, tenLoaiXe, hangXe FROM loai_xe WHERE maLoaiXe = ?",
      [maLoaiXe]
    );
    const current = currentRows[0];
    if (!current) throw new Error("Không tìm thấy loại xe");
    const countRows = await tx.query("SELECT COUNT(*) AS n FROM xe WHERE maLoaiXe = ?", [maLoaiXe]);
    if (Number(countRows[0].n) > 0) throw new Error("Loại xe còn xe, không thể xóa");
    await tx.execute("DELETE FROM loai_xe WHERE maLoaiXe = ?", [maLoaiXe]);
    return current;
  });
}

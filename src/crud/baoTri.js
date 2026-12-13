// crud/baoTri.js - CRUD cho bảng bao_tri
// Khóa chính: maBT
// Trường: maXe, noiDung, ngayBatDau, ngayKetThuc, chiPhi, trangThai
//
// Lưu ý: nên dùng startMaintenance() / completeMaintenance() trong chucnang.js
// để trạng thái của xe được cập nhật theo. File này là CRUD thô.
import { query, execute } from "../db.js";

const FIELDS = ["maXe", "noiDung", "ngayBatDau", "ngayKetThuc", "chiPhi", "trangThai"];

function pickFields(data) {
  return Object.entries(data ?? {}).filter(([k, v]) => FIELDS.includes(k) && v !== undefined);
}

// ===== Create =====

// Thêm phiếu bảo trì.
// data = { maXe, noiDung, ngayBatDau, ngayKetThuc, chiPhi, trangThai }
export async function create(data) {
  const entries = pickFields(data);
  const cols = entries.map(([k]) => `\`${k}\``).join(", ");
  const placeholders = entries.map(() => "?").join(", ");
  const values = entries.map(([, v]) => v);
  const res = await execute(`INSERT INTO bao_tri (${cols}) VALUES (${placeholders})`, values);
  return getById(res.insertId);
}

// ===== Read =====

// Lấy tất cả phiếu bảo trì
export async function getAll(options = {}) {
  const dir = options?.orderBy?.maBT === "desc" ? "DESC" : "ASC";
  const limitClause = Number.isInteger(options?.take) ? ` LIMIT ${options.take}` : "";
  return query(`SELECT * FROM bao_tri ORDER BY maBT ${dir}${limitClause}`);
}

// Lấy một phiếu bảo trì theo mã
export async function getById(maBT) {
  const rows = await query("SELECT * FROM bao_tri WHERE maBT = ?", [maBT]);
  return rows[0] ?? null;
}

// Lấy lịch sử bảo trì của một xe (mới nhất trước)
export async function getByVehicle(maXe) {
  return query("SELECT * FROM bao_tri WHERE maXe = ? ORDER BY maBT DESC", [maXe]);
}

// ===== Update =====

// Sửa phiếu bảo trì. data chỉ cần chứa các trường muốn đổi
export async function update(maBT, data) {
  const entries = pickFields(data);
  if (entries.length === 0) return getById(maBT);
  const sets = entries.map(([k]) => `\`${k}\` = ?`).join(", ");
  const values = entries.map(([, v]) => v);
  await execute(`UPDATE bao_tri SET ${sets} WHERE maBT = ?`, [...values, maBT]);
  return getById(maBT);
}

// ===== Delete =====

// Xóa phiếu bảo trì
export async function remove(maBT) {
  const existing = await getById(maBT);
  await execute("DELETE FROM bao_tri WHERE maBT = ?", [maBT]);
  return existing;
}

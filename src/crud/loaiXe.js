// crud/loaiXe.js - CRUD cho bảng loai_xe
// Khóa chính: maLoaiXe
// Trường: tenLoaiXe, hangXe
import { query, execute } from "../db.js";

const FIELDS = ["tenLoaiXe", "hangXe"];

function pickFields(data) {
  return Object.entries(data ?? {}).filter(([k, v]) => FIELDS.includes(k) && v !== undefined);
}

// ===== Create =====

// Thêm loại xe. data = { tenLoaiXe, hangXe }
export async function create(data) {
  const entries = pickFields(data);
  const cols = entries.map(([k]) => `\`${k}\``).join(", ");
  const placeholders = entries.map(() => "?").join(", ");
  const values = entries.map(([, v]) => v);
  const res = await execute(`INSERT INTO loai_xe (${cols}) VALUES (${placeholders})`, values);
  return getById(res.insertId);
}

// ===== Read =====

// Lấy tất cả loại xe
export async function getAll(options = {}) {
  const dir = options?.orderBy?.maLoaiXe === "desc" ? "DESC" : "ASC";
  const limitClause = Number.isInteger(options?.take) ? ` LIMIT ${options.take}` : "";
  return query(`SELECT * FROM loai_xe ORDER BY maLoaiXe ${dir}${limitClause}`);
}

// Lấy một loại xe theo mã
export async function getById(maLoaiXe) {
  const rows = await query("SELECT * FROM loai_xe WHERE maLoaiXe = ?", [maLoaiXe]);
  return rows[0] ?? null;
}

// ===== Update =====

// Sửa loại xe. data chỉ cần chứa các trường muốn đổi
export async function update(maLoaiXe, data) {
  const entries = pickFields(data);
  if (entries.length === 0) return getById(maLoaiXe);
  const sets = entries.map(([k]) => `\`${k}\` = ?`).join(", ");
  const values = entries.map(([, v]) => v);
  await execute(`UPDATE loai_xe SET ${sets} WHERE maLoaiXe = ?`, [...values, maLoaiXe]);
  return getById(maLoaiXe);
}

// ===== Delete =====

// Xóa loại xe (bị chặn nếu đã có xe thuộc loại này)
export async function remove(maLoaiXe) {
  const existing = await getById(maLoaiXe);
  await execute("DELETE FROM loai_xe WHERE maLoaiXe = ?", [maLoaiXe]);
  return existing;
}

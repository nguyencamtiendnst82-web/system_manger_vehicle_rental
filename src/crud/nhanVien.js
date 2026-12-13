// crud/nhanVien.js - CRUD cho bảng nhan_vien
// Khóa chính: maNV
// Trường: hoTen, SDT, email
import { query, execute } from "../db.js";

const FIELDS = ["hoTen", "SDT", "email"];

function pickFields(data) {
  return Object.entries(data ?? {}).filter(([k, v]) => FIELDS.includes(k) && v !== undefined);
}

// ===== Create =====

// Thêm nhân viên. data = { hoTen, SDT, email }
export async function create(data) {
  const entries = pickFields(data);
  const cols = entries.map(([k]) => `\`${k}\``).join(", ");
  const placeholders = entries.map(() => "?").join(", ");
  const values = entries.map(([, v]) => v);
  const res = await execute(`INSERT INTO nhan_vien (${cols}) VALUES (${placeholders})`, values);
  return getById(res.insertId);
}

// ===== Read =====

// Lấy tất cả nhân viên
export async function getAll(options = {}) {
  const dir = options?.orderBy?.maNV === "desc" ? "DESC" : "ASC";
  const limitClause = Number.isInteger(options?.take) ? ` LIMIT ${options.take}` : "";
  return query(`SELECT * FROM nhan_vien ORDER BY maNV ${dir}${limitClause}`);
}

// Lấy một nhân viên theo mã
export async function getById(maNV) {
  const rows = await query("SELECT * FROM nhan_vien WHERE maNV = ?", [maNV]);
  return rows[0] ?? null;
}

// ===== Update =====

// Sửa thông tin nhân viên. data chỉ cần chứa các trường muốn đổi
export async function update(maNV, data) {
  const entries = pickFields(data);
  if (entries.length === 0) return getById(maNV);
  const sets = entries.map(([k]) => `\`${k}\` = ?`).join(", ");
  const values = entries.map(([, v]) => v);
  await execute(`UPDATE nhan_vien SET ${sets} WHERE maNV = ?`, [...values, maNV]);
  return getById(maNV);
}

// ===== Delete =====

// Xóa nhân viên (bị chặn nếu nhân viên đã lập hợp đồng)
export async function remove(maNV) {
  const existing = await getById(maNV);
  await execute("DELETE FROM nhan_vien WHERE maNV = ?", [maNV]);
  return existing;
}

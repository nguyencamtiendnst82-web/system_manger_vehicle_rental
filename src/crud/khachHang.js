// crud/khachHang.js - CRUD cho bảng khach_hang
// Khóa chính: maKH
// Trường: hoTen, SDT, email, CCCD, bangLai, diaChi
import { query, execute } from "../db.js";

const FIELDS = ["hoTen", "SDT", "email", "CCCD", "bangLai", "diaChi"];

function pickFields(data) {
  return Object.entries(data ?? {}).filter(([k, v]) => FIELDS.includes(k) && v !== undefined);
}

// ===== Create =====

// Thêm khách hàng.
// data = { hoTen, SDT, email, CCCD, bangLai, diaChi }
export async function create(data) {
  const entries = pickFields(data);
  const cols = entries.map(([k]) => `\`${k}\``).join(", ");
  const placeholders = entries.map(() => "?").join(", ");
  const values = entries.map(([, v]) => v);
  const res = await execute(`INSERT INTO khach_hang (${cols}) VALUES (${placeholders})`, values);
  return getById(res.insertId);
}

// ===== Read =====

// Lấy tất cả khách hàng
export async function getAll(options = {}) {
  const dir = options?.orderBy?.maKH === "desc" ? "DESC" : "ASC";
  const limitClause = Number.isInteger(options?.take) ? ` LIMIT ${options.take}` : "";
  return query(`SELECT * FROM khach_hang ORDER BY maKH ${dir}${limitClause}`);
}

// Lấy một khách hàng theo mã
export async function getById(maKH) {
  const rows = await query("SELECT * FROM khach_hang WHERE maKH = ?", [maKH]);
  return rows[0] ?? null;
}

// Lấy một khách hàng theo số CCCD
export async function getByCCCD(CCCD) {
  const rows = await query("SELECT * FROM khach_hang WHERE CCCD = ?", [CCCD]);
  return rows[0] ?? null;
}

// Tìm khách hàng theo một phần họ tên
export async function searchByName(keyword) {
  return query("SELECT * FROM khach_hang WHERE hoTen LIKE ? ORDER BY maKH ASC", [`%${keyword}%`]);
}

// ===== Update =====

// Sửa thông tin khách hàng. data chỉ cần chứa các trường muốn đổi
export async function update(maKH, data) {
  const entries = pickFields(data);
  if (entries.length === 0) return getById(maKH);
  const sets = entries.map(([k]) => `\`${k}\` = ?`).join(", ");
  const values = entries.map(([, v]) => v);
  await execute(`UPDATE khach_hang SET ${sets} WHERE maKH = ?`, [...values, maKH]);
  return getById(maKH);
}

// ===== Delete =====

// Xóa khách hàng (bị chặn nếu khách đã có hợp đồng)
export async function remove(maKH) {
  const existing = await getById(maKH);
  await execute("DELETE FROM khach_hang WHERE maKH = ?", [maKH]);
  return existing;
}

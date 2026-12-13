// crud/xe.js - CRUD cho bảng xe
// Khóa chính: maXe
// Trường: maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho
// trangThai: SAN_SANG | DANG_THUE | DANG_BAO_TRI | NGUNG_HOAT_DONG
import { query, execute } from "../db.js";

const FIELDS = ["maLoaiXe", "bienSoXe", "mauXe", "soKmDaChay", "trangThai", "soCho"];

function pickFields(data) {
  return Object.entries(data ?? {}).filter(([k, v]) => FIELDS.includes(k) && v !== undefined);
}

function mapVehicleWithType(row) {
  if (!row) return null;
  const { tenLoaiXe, hangXe, ...vehicle } = row;
  return {
    ...vehicle,
    loai_xe: tenLoaiXe !== undefined ? { maLoaiXe: vehicle.maLoaiXe, tenLoaiXe, hangXe } : undefined,
  };
}

// ===== Create =====

// Thêm xe.
// data = { maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho }
export async function create(data) {
  const entries = pickFields(data);
  const cols = entries.map(([k]) => `\`${k}\``).join(", ");
  const placeholders = entries.map(() => "?").join(", ");
  const values = entries.map(([, v]) => v);
  const res = await execute(`INSERT INTO xe (${cols}) VALUES (${placeholders})`, values);
  return getById(res.insertId);
}

// ===== Read =====

// Lấy tất cả xe
export async function getAll(options = {}) {
  const dir = options?.orderBy?.maXe === "desc" ? "DESC" : "ASC";
  const limitClause = Number.isInteger(options?.take) ? ` LIMIT ${options.take}` : "";
  return query(`SELECT * FROM xe ORDER BY maXe ${dir}${limitClause}`);
}

// Lấy một xe theo mã
export async function getById(maXe) {
  const rows = await query("SELECT * FROM xe WHERE maXe = ?", [maXe]);
  return rows[0] ?? null;
}

// Lấy một xe theo biển số (kèm loại xe)
export async function getByLicensePlate(bienSoXe) {
  const rows = await query(
    `SELECT x.*, lx.tenLoaiXe, lx.hangXe
     FROM xe x
     LEFT JOIN loai_xe lx ON lx.maLoaiXe = x.maLoaiXe
     WHERE x.bienSoXe = ?`,
    [bienSoXe]
  );
  return mapVehicleWithType(rows[0]);
}

// Lấy các xe theo trạng thái (kèm loại xe)
export async function getByStatus(trangThai) {
  const rows = await query(
    `SELECT x.*, lx.tenLoaiXe, lx.hangXe
     FROM xe x
     LEFT JOIN loai_xe lx ON lx.maLoaiXe = x.maLoaiXe
     WHERE x.trangThai = ?
     ORDER BY x.maXe ASC`,
    [trangThai]
  );
  return rows.map(mapVehicleWithType);
}

// ===== Update =====

// Sửa thông tin xe. data chỉ cần chứa các trường muốn đổi
export async function update(maXe, data) {
  const entries = pickFields(data);
  if (entries.length === 0) return getById(maXe);
  const sets = entries.map(([k]) => `\`${k}\` = ?`).join(", ");
  const values = entries.map(([, v]) => v);
  await execute(`UPDATE xe SET ${sets} WHERE maXe = ?`, [...values, maXe]);
  return getById(maXe);
}

// Đổi riêng trạng thái xe
export async function updateStatus(maXe, trangThai) {
  await execute("UPDATE xe SET trangThai = ? WHERE maXe = ?", [trangThai, maXe]);
  return getById(maXe);
}

// ===== Delete =====

// Xóa xe (bị chặn nếu xe đã có hợp đồng hoặc phiếu bảo trì)
export async function remove(maXe) {
  const existing = await getById(maXe);
  await execute("DELETE FROM xe WHERE maXe = ?", [maXe]);
  return existing;
}

// services/xe-them-sua.js - Nhập xe, sửa thông tin xe
// Người phụ trách: Siu Yang Ly
// Chức năng: addVehicle, updateVehicle
import { query, execute, transaction } from "../db.js";
import { getVehicleOrThrow, lockVehicle } from "./shared.js";

// Chuẩn hóa biển số: bỏ khoảng trắng đầu cuối, viết hoa. Ném lỗi nếu rỗng
function normalizePlate(bienSoXe) {
  const plate = String(bienSoXe ?? "").trim().toUpperCase();
  if (!plate) throw new Error("Biển số xe không được để trống");
  return plate;
}

function assertValidSeats(soCho) {
  if (!Number.isInteger(soCho) || soCho <= 0) throw new Error("Số chỗ phải là số nguyên dương");
}

function assertValidKm(soKmDaChay) {
  if (!Number.isInteger(soKmDaChay) || soKmDaChay < 0) throw new Error("Số km đã chạy không hợp lệ");
}

// Nhập xe mới: trạng thái luôn là SAN_SANG
// Chức năng: nhập xe | Dùng khi: công ty mua thêm xe.
export async function addVehicle({ maLoaiXe, bienSoXe, mauXe, soKmDaChay = 0, soCho } = {}) {
  const plate = normalizePlate(bienSoXe);
  assertValidSeats(soCho);
  assertValidKm(soKmDaChay);

  const loaiXe = await query("SELECT maLoaiXe FROM loai_xe WHERE maLoaiXe = ?", [maLoaiXe]);
  if (loaiXe.length === 0) throw new Error("Loại xe không tồn tại");

  let res;
  try {
    res = await execute(
      `INSERT INTO xe (maLoaiXe, bienSoXe, mauXe, soKmDaChay, soCho, trangThai)
       VALUES (?, ?, ?, ?, ?, 'SAN_SANG')`,
      [maLoaiXe, plate, mauXe ?? null, soKmDaChay, soCho]
    );
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") throw new Error("Biển số xe đã tồn tại");
    throw err;
  }
  return getVehicleOrThrow({ query }, res.insertId);
}

// Sửa thông tin xe (loại xe, biển số, màu, số km, số chỗ). Không đổi trạng thái ở đây.
// Chức năng: sửa thông tin xe | Dùng khi: nhập sai thông tin hoặc cập nhật số km.
export async function updateVehicle(maXe, data = {}) {
  if ("trangThai" in data) {
    throw new Error("Không đổi trạng thái ở đây, hãy dùng changeVehicleStatus");
  }
  const changes = {};
  for (const key of ["maLoaiXe", "bienSoXe", "mauXe", "soKmDaChay", "soCho"]) {
    if (data[key] !== undefined) changes[key] = data[key];
  }
  if (Object.keys(changes).length === 0) throw new Error("Không có thông tin cần sửa");
  if ("bienSoXe" in changes) changes.bienSoXe = normalizePlate(changes.bienSoXe);
  if ("soCho" in changes) assertValidSeats(changes.soCho);
  if ("soKmDaChay" in changes) assertValidKm(changes.soKmDaChay);

  return transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if ("soKmDaChay" in changes && changes.soKmDaChay < (vehicle.soKmDaChay ?? 0)) {
      throw new Error("Số km không được nhỏ hơn số km hiện tại");
    }
    if ("maLoaiXe" in changes) {
      const loaiXe = await tx.query("SELECT maLoaiXe FROM loai_xe WHERE maLoaiXe = ?", [changes.maLoaiXe]);
      if (loaiXe.length === 0) throw new Error("Loại xe không tồn tại");
    }
    if ("bienSoXe" in changes) {
      const duplicate = await tx.query(
        "SELECT maXe FROM xe WHERE bienSoXe = ? AND maXe <> ? LIMIT 1",
        [changes.bienSoXe, maXe]
      );
      if (duplicate.length > 0) throw new Error("Biển số xe đã tồn tại");
    }
    // Tên cột lấy từ danh sách cố định ở trên, giá trị truyền qua placeholder
    const columns = Object.keys(changes);
    await tx.execute(
      `UPDATE xe SET ${columns.map((c) => `${c} = ?`).join(", ")} WHERE maXe = ?`,
      [...columns.map((c) => changes[c]), maXe]
    );
    return getVehicleOrThrow(tx, maXe);
  });
}

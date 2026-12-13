// services/nhan-vien.js - Quản lý nhân viên
// Người phụ trách: Phommaket Hatsady
// Chức năng: addEmployee, updateEmployee, deleteEmployee
import { query, execute, transaction } from "../db.js";

const PHONE_REGEX = /^0\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Kiểm tra và chuẩn hóa thông tin nhân viên; chỉ kiểm tra các trường được truyền vào
function validateEmployeeFields(data) {
  const result = {};
  if (data.hoTen !== undefined) {
    const hoTen = String(data.hoTen ?? "").trim();
    if (!hoTen) throw new Error("Họ tên không được để trống");
    result.hoTen = hoTen;
  }
  if (data.SDT !== undefined) {
    const sdt = data.SDT == null ? "" : String(data.SDT).trim();
    if (sdt && !PHONE_REGEX.test(sdt)) throw new Error("Số điện thoại không hợp lệ");
    result.SDT = sdt || null;
  }
  if (data.email !== undefined) {
    const email = data.email == null ? "" : String(data.email).trim();
    if (email && !EMAIL_REGEX.test(email)) throw new Error("Email không hợp lệ");
    result.email = email || null;
  }
  return result;
}

// Thêm nhân viên
// Chức năng: thêm nhân viên | Dùng khi: tuyển nhân viên mới.
export async function addEmployee({ hoTen, SDT, email }) {
  if (hoTen === undefined) throw new Error("Họ tên không được để trống");
  const data = validateEmployeeFields({ hoTen, SDT, email });
  const res = await execute(
    "INSERT INTO nhan_vien (hoTen, SDT, email) VALUES (?, ?, ?)",
    [data.hoTen, data.SDT ?? null, data.email ?? null]
  );
  const rows = await query("SELECT maNV, hoTen, SDT, email FROM nhan_vien WHERE maNV = ?", [res.insertId]);
  return rows[0];
}

// Sửa thông tin nhân viên (họ tên, SĐT, email)
// Chức năng: sửa nhân viên | Dùng khi: đổi số điện thoại, email, họ tên.
export async function updateEmployee(maNV, data = {}) {
  const changes = validateEmployeeFields({ hoTen: data.hoTen, SDT: data.SDT, email: data.email });
  if (Object.keys(changes).length === 0) throw new Error("Không có thông tin cần sửa");
  const rows = await query("SELECT maNV, hoTen, SDT, email FROM nhan_vien WHERE maNV = ?", [maNV]);
  const employee = rows[0];
  if (!employee) throw new Error("Không tìm thấy nhân viên");

  const nextHoTen = changes.hoTen !== undefined ? changes.hoTen : employee.hoTen;
  const nextSDT = changes.SDT !== undefined ? changes.SDT : employee.SDT;
  const nextEmail = changes.email !== undefined ? changes.email : employee.email;

  await execute(
    "UPDATE nhan_vien SET hoTen = ?, SDT = ?, email = ? WHERE maNV = ?",
    [nextHoTen, nextSDT, nextEmail, maNV]
  );
  const updated = await query("SELECT maNV, hoTen, SDT, email FROM nhan_vien WHERE maNV = ?", [maNV]);
  return updated[0];
}

// Xóa nhân viên: không xóa nếu đã có hợp đồng
// Chức năng: xóa nhân viên | Dùng khi: nhân viên nhập nhầm hoặc chưa phát sinh hợp đồng.
export async function deleteEmployee(maNV) {
  return transaction(async (tx) => {
    const rows = await tx.query("SELECT maNV, hoTen, SDT, email FROM nhan_vien WHERE maNV = ?", [maNV]);
    const employee = rows[0];
    if (!employee) throw new Error("Không tìm thấy nhân viên");
    const contractRows = await tx.query("SELECT COUNT(*) AS n FROM hop_dong WHERE maNV = ?", [maNV]);
    if (Number(contractRows[0].n) > 0) throw new Error("Nhân viên đã có hợp đồng, không thể xóa");
    await tx.execute("DELETE FROM nhan_vien WHERE maNV = ?", [maNV]);
    return employee;
  });
}

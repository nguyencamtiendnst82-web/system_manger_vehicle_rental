// services/nhan-vien.js - Quản lý nhân viên
// Người phụ trách: Phommaket Hatsady
// Chức năng: addEmployee, deleteEmployee, searchEmployees
// (Nhân viên tự cập nhật thông tin cá nhân thuộc module Phân quyền, nên module Quản lý không có chức năng sửa.)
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

// Tìm nhân viên theo từ khóa trong họ tên, số điện thoại hoặc email; không có từ khóa thì trả về tất cả
// Chức năng: tra cứu nhân viên | Dùng khi: tìm nhanh một nhân viên trong danh sách.
export async function searchEmployees({ keyword } = {}) {
  let sql = "SELECT maNV, hoTen, SDT, email FROM nhan_vien";
  const params = [];
  if (keyword !== undefined && keyword !== null && String(keyword).trim() !== "") {
    // Escape % _ \ để người dùng gõ ký tự đặc biệt vẫn được hiểu là chữ thường
    const kw = String(keyword).trim().replace(/[\\%_]/g, (c) => `\\${c}`);
    sql += " WHERE (hoTen LIKE ? OR SDT LIKE ? OR email LIKE ?)";
    params.push(`%${kw}%`, `%${kw}%`, `%${kw}%`);
  }
  return query(`${sql} ORDER BY maNV`, params);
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

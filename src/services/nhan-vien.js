// services/nhan-vien.js - Quản lý nhân viên
// Người phụ trách: Phommaket Hatsady
// Chức năng: addEmployee, updateEmployee, deleteEmployee
import { prisma } from "../prismaClient.js";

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
  return prisma.nhan_vien.create({ data });
}

// Sửa thông tin nhân viên (họ tên, SĐT, email)
// Chức năng: sửa nhân viên | Dùng khi: đổi số điện thoại, email, họ tên.
export async function updateEmployee(maNV, data = {}) {
  const changes = validateEmployeeFields({ hoTen: data.hoTen, SDT: data.SDT, email: data.email });
  if (Object.keys(changes).length === 0) throw new Error("Không có thông tin cần sửa");
  const employee = await prisma.nhan_vien.findUnique({ where: { maNV } });
  if (!employee) throw new Error("Không tìm thấy nhân viên");
  return prisma.nhan_vien.update({ where: { maNV }, data: changes });
}

// Xóa nhân viên: không xóa nếu đã có hợp đồng
// Chức năng: xóa nhân viên | Dùng khi: nhân viên nhập nhầm hoặc chưa phát sinh hợp đồng.
export async function deleteEmployee(maNV) {
  return prisma.$transaction(async (tx) => {
    const employee = await tx.nhan_vien.findUnique({ where: { maNV } });
    if (!employee) throw new Error("Không tìm thấy nhân viên");
    const contracts = await tx.hop_dong.count({ where: { maNV } });
    if (contracts > 0) throw new Error("Nhân viên đã có hợp đồng, không thể xóa");
    return tx.nhan_vien.delete({ where: { maNV } });
  });
}

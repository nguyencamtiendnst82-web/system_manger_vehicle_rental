// services/loai-xe.js - Quản lý loại xe
// Người phụ trách: Phạm Thị Phương Linh
// Chức năng: addVehicleType, updateVehicleType, deleteVehicleType
import { prisma } from "../prismaClient.js";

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
  const existed = await prisma.loai_xe.findFirst({ where: data });
  if (existed) throw new Error("Loại xe đã tồn tại");
  return prisma.loai_xe.create({ data });
}

// Sửa loại xe (tên loại, hãng)
// Chức năng: sửa loại xe | Dùng khi: nhập sai tên hoặc hãng.
export async function updateVehicleType(maLoaiXe, data = {}) {
  const changes = normalizeTypeFields({ tenLoaiXe: data.tenLoaiXe, hangXe: data.hangXe });
  if (Object.keys(changes).length === 0) throw new Error("Không có thông tin cần sửa");
  return prisma.$transaction(async (tx) => {
    const current = await tx.loai_xe.findUnique({ where: { maLoaiXe } });
    if (!current) throw new Error("Không tìm thấy loại xe");
    const duplicate = await tx.loai_xe.findFirst({
      where: {
        tenLoaiXe: changes.tenLoaiXe ?? current.tenLoaiXe,
        hangXe: changes.hangXe ?? current.hangXe,
        NOT: { maLoaiXe },
      },
    });
    if (duplicate) throw new Error("Loại xe đã tồn tại");
    return tx.loai_xe.update({ where: { maLoaiXe }, data: changes });
  });
}

// Xóa loại xe: không xóa nếu còn xe thuộc loại này
// Chức năng: xóa loại xe | Dùng khi: loại xe không còn sử dụng.
export async function deleteVehicleType(maLoaiXe) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.loai_xe.findUnique({ where: { maLoaiXe } });
    if (!current) throw new Error("Không tìm thấy loại xe");
    const vehicles = await tx.xe.count({ where: { maLoaiXe } });
    if (vehicles > 0) throw new Error("Loại xe còn xe, không thể xóa");
    return tx.loai_xe.delete({ where: { maLoaiXe } });
  });
}

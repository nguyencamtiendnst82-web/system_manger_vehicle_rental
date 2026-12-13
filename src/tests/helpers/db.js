// helpers/db.js - Hàm dùng chung cho các test tích hợp (query thuần / raw SQL)
//
// Quy ước: mọi dữ liệu do test tạo ra đều có tiền tố "TST-"
//   - xe: biển số bắt đầu bằng "TST-"
//   - loại xe, nhân viên: tên bắt đầu bằng "TST-"
// cleanupTestData() chỉ xóa các dòng có tiền tố này, không đụng dữ liệu seed.
import assert from "node:assert/strict";
import { prisma } from "../../prismaClient.js";

export { prisma };

export const PREFIX = "TST-";
const LIKE = `${PREFIX}%`;

// Xóa dữ liệu test: bảng con trước, bảng cha sau
export async function cleanupTestData() {
  await prisma.$executeRaw`DELETE FROM hop_dong WHERE maXe IN (SELECT maXe FROM xe WHERE bienSoXe LIKE ${LIKE})`;
  await prisma.$executeRaw`DELETE FROM hop_dong WHERE maNV IN (SELECT maNV FROM nhan_vien WHERE hoTen LIKE ${LIKE})`;
  await prisma.$executeRaw`DELETE FROM bao_tri WHERE maXe IN (SELECT maXe FROM xe WHERE bienSoXe LIKE ${LIKE})`;
  await prisma.$executeRaw`DELETE FROM xe WHERE bienSoXe LIKE ${LIKE}`;
  await prisma.$executeRaw`DELETE FROM xe WHERE maLoaiXe IN (SELECT maLoaiXe FROM loai_xe WHERE tenLoaiXe LIKE ${LIKE})`;
  await prisma.$executeRaw`DELETE FROM loai_xe WHERE tenLoaiXe LIKE ${LIKE}`;
  await prisma.$executeRaw`DELETE FROM nhan_vien WHERE hoTen LIKE ${LIKE}`;
}

// Kỳ vọng promise bị từ chối với thông báo chứa đoạn text
export function rejectsWith(promise, text) {
  return assert.rejects(promise, (err) => {
    assert.ok(err.message.includes(text), `Thông báo lỗi thực tế: "${err.message}"`);
    return true;
  });
}

// ----- Xe -----

export async function selectVehicle(plate) {
  const rows = await prisma.$queryRaw`
    SELECT maXe, maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho
    FROM xe WHERE bienSoXe = ${plate}`;
  return rows[0];
}

export async function countVehicleByPlate(plate) {
  const rows = await prisma.$queryRaw`SELECT COUNT(*) AS n FROM xe WHERE bienSoXe = ${plate}`;
  return Number(rows[0].n);
}

// Thêm xe bằng raw SQL (loại xe 1 lấy từ dữ liệu seed), trả về dòng vừa thêm
export async function insertVehicle(plate, trangThai = "SAN_SANG", soKmDaChay = 0) {
  await prisma.$executeRaw`
    INSERT INTO xe (maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho)
    VALUES (1, ${plate}, 'Trang', ${soKmDaChay}, ${trangThai}, 4)`;
  return selectVehicle(plate);
}

// ----- Bảo trì -----

// Thêm phiếu bảo trì bằng raw SQL, trả về dòng vừa thêm
// ngayBatDau dạng "YYYY-MM-DD" hoặc null
export async function insertMaintenance(maXe, trangThai, chiPhi = 0, ngayBatDau = null, noiDung = "TST-bao tri") {
  await prisma.$executeRaw`
    INSERT INTO bao_tri (maXe, noiDung, ngayBatDau, chiPhi, trangThai)
    VALUES (${maXe}, ${noiDung}, ${ngayBatDau}, ${chiPhi}, ${trangThai})`;
  const rows = await prisma.$queryRaw`
    SELECT maBT, maXe, noiDung, chiPhi, trangThai,
           DATE_FORMAT(ngayBatDau, '%Y-%m-%d') AS ngayBatDau,
           DATE_FORMAT(ngayKetThuc, '%Y-%m-%d') AS ngayKetThuc
    FROM bao_tri WHERE maXe = ${maXe} ORDER BY maBT DESC LIMIT 1`;
  return rows[0];
}

export async function selectMaintenance(maBT) {
  const rows = await prisma.$queryRaw`
    SELECT maBT, maXe, noiDung, chiPhi, trangThai,
           DATE_FORMAT(ngayBatDau, '%Y-%m-%d') AS ngayBatDau,
           DATE_FORMAT(ngayKetThuc, '%Y-%m-%d') AS ngayKetThuc
    FROM bao_tri WHERE maBT = ${maBT}`;
  return rows[0];
}

export async function selectMaintenancesByVehicle(maXe) {
  return prisma.$queryRaw`
    SELECT maBT, maXe, noiDung, chiPhi, trangThai,
           DATE_FORMAT(ngayBatDau, '%Y-%m-%d') AS ngayBatDau
    FROM bao_tri WHERE maXe = ${maXe} ORDER BY maBT`;
}

export async function selectVehicleStatus(maXe) {
  const rows = await prisma.$queryRaw`SELECT trangThai FROM xe WHERE maXe = ${maXe}`;
  return rows[0]?.trangThai;
}

// ----- Hợp đồng (chỉ để dựng dữ liệu kiểm tra; module Quản lý không ghi bảng này) -----

// Thêm hợp đồng dùng khách hàng 1 và nhân viên 1 của dữ liệu seed (có thể đổi maNV)
export async function insertContract(maXe, trangThai, ngayThue, ngayTra, maNV = 1) {
  await prisma.$executeRaw`
    INSERT INTO hop_dong (maKH, maXe, maNV, ngayThue, ngayTra, tienThue, trangThai)
    VALUES (1, ${maXe}, ${maNV}, ${ngayThue}, ${ngayTra}, 0, ${trangThai})`;
}

// ----- Nhân viên -----

export async function selectEmployeeByName(hoTen) {
  const rows = await prisma.$queryRaw`
    SELECT maNV, hoTen, SDT, email FROM nhan_vien WHERE hoTen = ${hoTen}`;
  return rows[0];
}

export async function insertEmployee(hoTen, SDT = null, email = null) {
  await prisma.$executeRaw`INSERT INTO nhan_vien (hoTen, SDT, email) VALUES (${hoTen}, ${SDT}, ${email})`;
  return selectEmployeeByName(hoTen);
}

// ----- Loại xe -----

export async function selectVehicleTypeByName(tenLoaiXe) {
  const rows = await prisma.$queryRaw`
    SELECT maLoaiXe, tenLoaiXe, hangXe FROM loai_xe WHERE tenLoaiXe = ${tenLoaiXe}`;
  return rows[0];
}

export async function insertVehicleType(tenLoaiXe, hangXe) {
  await prisma.$executeRaw`INSERT INTO loai_xe (tenLoaiXe, hangXe) VALUES (${tenLoaiXe}, ${hangXe})`;
  return selectVehicleTypeByName(tenLoaiXe);
}

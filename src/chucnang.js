// chucnang.js - Nghiệp vụ và thống kê thuộc phạm vi Quản lý (xe, bảo trì, thống kê xe)
//
// Phần 1: Nghiệp vụ
//   1.1 Xe      : findAvailableVehicles
//   1.2 Bảo trì : startMaintenance, completeMaintenance
// Phần 2: Thống kê
//   countVehiclesByStatus, getMaintenanceCostByVehicle, getMostRentedVehicles
//
// Lưu ý:
// - Các thao tác ghi đều chạy trong transaction và khóa dòng (SELECT ... FOR UPDATE)
//   trên xe liên quan để tránh xung đột khi nhiều người thao tác cùng lúc.
// - CRUD thô của từng bảng nằm trong thư mục crud/ (xem crud/index.js).
import { query, transaction } from "./db.js";

// =====================================================
// HẰNG SỐ
// =====================================================

// Các trạng thái hợp đồng đang "giữ" xe (xe không được cho thuê trùng)
const ACTIVE_CONTRACT_STATUSES = ["CHO_XAC_NHAN", "DA_XAC_NHAN", "DANG_THUE"];

const HOUR_MS = 60 * 60 * 1000;

// ----- Thời gian đệm giữa hai hợp đồng liên tiếp của cùng một xe -----
// Dành cho vệ sinh/kiểm tra xe và chống rủi ro trả trễ nhẹ: hợp đồng sau chỉ được
// bắt đầu sau khi hợp đồng trước kết thúc ít nhất TURNAROUND_BUFFER_HOURS giờ.
const TURNAROUND_BUFFER_HOURS = 4;
const BUFFER_MS = TURNAROUND_BUFFER_HOURS * HOUR_MS;

// =====================================================
// HÀM TIỆN ÍCH (dùng nội bộ)
// =====================================================

// Lấy xe theo mã, ném lỗi nếu không tồn tại
async function getVehicleOrThrow(db, maXe) {
  const rows = await db.query(
    "SELECT maXe, maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho FROM xe WHERE maXe = ?",
    [maXe]
  );
  const vehicle = rows[0];
  if (!vehicle) throw new Error("Không tìm thấy xe");
  return vehicle;
}

// Lấy phiếu bảo trì theo mã, ném lỗi nếu không tồn tại
async function getMaintenanceOrThrow(db, maBT) {
  const rows = await db.query(
    "SELECT maBT, maXe, noiDung, ngayBatDau, ngayKetThuc, chiPhi, trangThai FROM bao_tri WHERE maBT = ?",
    [maBT]
  );
  const maintenance = rows[0];
  if (!maintenance) throw new Error("Không tìm thấy phiếu bảo trì");
  return maintenance;
}

// Khóa dòng xe đến hết transaction: các thao tác trên cùng một xe sẽ chạy lần lượt.
// Chỉ có tác dụng khi db là tx (trong transaction).
async function lockVehicle(db, maXe) {
  await db.query("SELECT maXe FROM xe WHERE maXe = ? FOR UPDATE", [maXe]);
}

// Chuyển chuỗi/Date thành Date, ném lỗi nếu không hợp lệ
function parseDate(value, label) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`${label} không hợp lệ`);
  return date;
}

// Kiểm tra khoảng thời gian thuê hợp lệ, trả về { from, to }
function parseRange(rentDate, returnDate) {
  const from = parseDate(rentDate, "Ngày thuê");
  const to = parseDate(returnDate, "Ngày trả");
  if (!(to > from)) throw new Error("Ngày trả phải sau ngày thuê");
  return { from, to };
}

// =====================================================
// PHẦN 1: NGHIỆP VỤ
// =====================================================

// ----- 1.1 Xe -----

// Tìm các xe có thể thuê trong khoảng thời gian (không bảo trì/ngừng hoạt động
// và không trùng lịch, tính cả thời gian đệm). Có thể lọc thêm theo loại xe (maLoaiXe).
// Chức năng: tìm xe còn trống | Dùng khi: khách chọn ngày thuê và loại xe.
export async function findAvailableVehicles(rentDate, returnDate, maLoaiXe) {
  const { from, to } = parseRange(rentDate, returnDate);
  const bufferedEnd = new Date(to.getTime() + BUFFER_MS);
  const bufferedStart = new Date(from.getTime() - BUFFER_MS);

  const busyContracts = await query(
    `SELECT maXe FROM hop_dong
     WHERE trangThai IN (?, ?, ?)
       AND ngayThue < ?
       AND ngayTra > ?`,
    [...ACTIVE_CONTRACT_STATUSES, bufferedEnd, bufferedStart]
  );
  const busyVehicleIds = busyContracts.map((c) => c.maXe);

  const conditions = ["x.trangThai IN ('SAN_SANG', 'DANG_THUE')"];
  const params = [];

  if (busyVehicleIds.length > 0) {
    conditions.push(`x.maXe NOT IN (${busyVehicleIds.map(() => "?").join(", ")})`);
    params.push(...busyVehicleIds);
  }
  if (maLoaiXe != null) {
    conditions.push("x.maLoaiXe = ?");
    params.push(maLoaiXe);
  }

  const rows = await query(
    `SELECT x.*, lx.tenLoaiXe, lx.hangXe
     FROM xe x
     LEFT JOIN loai_xe lx ON lx.maLoaiXe = x.maLoaiXe
     WHERE ${conditions.join(" AND ")}`,
    params
  );

  return rows.map(({ tenLoaiXe, hangXe, ...vehicle }) => ({
    ...vehicle,
    loai_xe: tenLoaiXe !== undefined ? { maLoaiXe: vehicle.maLoaiXe, tenLoaiXe, hangXe } : undefined,
  }));
}

// ----- 1.2 Bảo trì -----

// Bắt đầu bảo trì xe: xe -> DANG_BAO_TRI
// Chức năng: mở phiếu bảo trì | Dùng khi: xe cần sửa hoặc kiểm tra.
export async function startMaintenance(maXe, noiDung, chiPhi = 0) {
  if (!(Number.isFinite(Number(chiPhi)) && Number(chiPhi) >= 0)) {
    throw new Error("Chi phí bảo trì không hợp lệ");
  }
  return transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "DANG_THUE") {
      throw new Error("Xe đang được thuê, không thể bảo trì lúc này");
    }
    if (vehicle.trangThai === "DANG_BAO_TRI") {
      throw new Error("Xe đang trong quá trình bảo trì");
    }
    if (vehicle.trangThai === "NGUNG_HOAT_DONG") {
      throw new Error("Xe đã ngừng hoạt động, không thể bảo trì");
    }
    const upcoming = await tx.query(
      `SELECT maHD FROM hop_dong
       WHERE maXe = ? AND trangThai IN (?, ?, ?) AND ngayTra > ?
       LIMIT 1`,
      [maXe, ...ACTIVE_CONTRACT_STATUSES, new Date()]
    );
    if (upcoming.length > 0) {
      throw new Error("Xe đã có hợp đồng sắp tới, không thể bảo trì lúc này");
    }
    await tx.execute("UPDATE xe SET trangThai = 'DANG_BAO_TRI' WHERE maXe = ?", [maXe]);
    const res = await tx.execute(
      `INSERT INTO bao_tri (maXe, noiDung, chiPhi, ngayBatDau, trangThai)
       VALUES (?, ?, ?, ?, 'DANG_BAO_TRI')`,
      [maXe, noiDung ?? null, chiPhi, new Date()]
    );
    return getMaintenanceOrThrow(tx, res.insertId);
  });
}

// Hoàn thành bảo trì: xe -> SAN_SANG (chỉ khi xe đang bảo trì và không còn phiếu mở khác)
// Chức năng: đóng phiếu bảo trì | Dùng khi: xe đã sửa xong.
export async function completeMaintenance(maBT, chiPhi) {
  if (chiPhi != null && !(Number.isFinite(Number(chiPhi)) && Number(chiPhi) >= 0)) {
    throw new Error("Chi phí bảo trì không hợp lệ");
  }
  return transaction(async (tx) => {
    const maintenance = await getMaintenanceOrThrow(tx, maBT);
    if (maintenance.trangThai === "DA_HOAN_THANH") {
      throw new Error("Phiếu này đã hoàn thành");
    }
    await lockVehicle(tx, maintenance.maXe);
    const res = await tx.execute(
      `UPDATE bao_tri
       SET trangThai = 'DA_HOAN_THANH',
           ngayKetThuc = ?,
           chiPhi = COALESCE(?, chiPhi)
       WHERE maBT = ? AND trangThai <> 'DA_HOAN_THANH'`,
      [new Date(), chiPhi ?? null, maBT]
    );
    if (res.affectedRows === 0) throw new Error("Phiếu này đã hoàn thành");

    const openRows = await tx.query(
      "SELECT COUNT(*) AS n FROM bao_tri WHERE maXe = ? AND trangThai <> 'DA_HOAN_THANH'",
      [maintenance.maXe]
    );
    if (Number(openRows[0].n) === 0) {
      const vehicle = await getVehicleOrThrow(tx, maintenance.maXe);
      if (vehicle.trangThai === "DANG_BAO_TRI") {
        await tx.execute("UPDATE xe SET trangThai = 'SAN_SANG' WHERE maXe = ?", [maintenance.maXe]);
      }
    }
    return getMaintenanceOrThrow(tx, maBT);
  });
}

// =====================================================
// PHẦN 2: THỐNG KÊ
// =====================================================

// Số xe theo từng trạng thái
// Chức năng: đếm xe theo trạng thái | Dùng khi: hiển thị thống kê đội xe.
export async function countVehiclesByStatus() {
  const rows = await query("SELECT trangThai, COUNT(*) AS soLuong FROM xe GROUP BY trangThai");
  return rows.map((r) => ({ trangThai: r.trangThai, soLuong: Number(r.soLuong) }));
}

// Chi phí bảo trì theo từng xe
// Chức năng: cộng chi phí bảo trì theo xe | Dùng khi: xem xe nào tốn chi phí sửa chữa.
export async function getMaintenanceCostByVehicle() {
  const rows = await query(
    `SELECT maXe,
            COUNT(*) AS soLanBaoTri,
            COALESCE(SUM(chiPhi), 0) AS tongChiPhi
     FROM bao_tri
     GROUP BY maXe`
  );
  return rows.map((r) => ({
    maXe: Number(r.maXe),
    soLanBaoTri: Number(r.soLanBaoTri),
    tongChiPhi: Number(r.tongChiPhi),
  }));
}

// Các xe được thuê nhiều nhất
// Chức năng: xếp hạng xe được thuê nhiều | Dùng khi: xem thống kê xe phổ biến.
export async function getMostRentedVehicles(top = 5) {
  const rows = await query(
    `SELECT maXe, COUNT(*) AS soLanThue
     FROM hop_dong
     WHERE trangThai <> 'DA_HUY'
     GROUP BY maXe
     ORDER BY soLanThue DESC
     LIMIT ?`,
    [Number(top)]
  );
  return rows.map((r) => ({
    maXe: Number(r.maXe),
    soLanThue: Number(r.soLanThue),
  }));
}

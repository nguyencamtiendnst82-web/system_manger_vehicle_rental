// services/shared.js - Hằng số và hàm dùng chung cho các service
// Người phụ trách: Phạm Thị Phương Linh (khung project)
// Các service khác chỉ import từ file này, không sửa.

export const VEHICLE_STATUSES = ["SAN_SANG", "DANG_THUE", "DANG_BAO_TRI", "NGUNG_HOAT_DONG"];

// Lấy xe theo mã, ném lỗi nếu không tồn tại
export async function getVehicleOrThrow(db, maXe) {
  const rows = await db.query(
    "SELECT maXe, maLoaiXe, bienSoXe, mauXe, soKmDaChay, trangThai, soCho FROM xe WHERE maXe = ?",
    [maXe]
  );
  const vehicle = rows[0];
  if (!vehicle) throw new Error("Không tìm thấy xe");
  return vehicle;
}

// Khóa dòng xe đến hết transaction: các thao tác trên cùng một xe sẽ chạy lần lượt.
// Chỉ có tác dụng khi db là tx (trong transaction).
export async function lockVehicle(db, maXe) {
  await db.query("SELECT maXe FROM xe WHERE maXe = ? FOR UPDATE", [maXe]);
}

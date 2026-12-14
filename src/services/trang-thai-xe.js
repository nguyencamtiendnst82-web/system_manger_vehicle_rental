// services/trang-thai-xe.js - Cập nhật trạng thái xe
// Người phụ trách: Ngô Nguyên Ngọc
// Chức năng: changeVehicleStatus
import { transaction } from "../db.js";
import { VEHICLE_STATUSES, getVehicleOrThrow, lockVehicle } from "./shared.js";

// Đổi trạng thái xe thủ công: chỉ SAN_SANG <-> NGUNG_HOAT_DONG
// DANG_THUE do module Đặt hàng/Giao hàng cập nhật; DANG_BAO_TRI đi qua startMaintenance.
// Chức năng: cập nhật trạng thái xe | Dùng khi: ngừng khai thác hoặc đưa xe hoạt động lại.
export async function changeVehicleStatus(maXe, trangThai) {
  if (!VEHICLE_STATUSES.includes(trangThai)) throw new Error("Trạng thái xe không hợp lệ");
  return transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "DANG_THUE") {
      throw new Error("Xe đang được thuê, không thể đổi trạng thái");
    }
    if (vehicle.trangThai === "DANG_BAO_TRI") {
      throw new Error("Xe đang bảo trì, hãy hoàn thành phiếu bảo trì trước");
    }
    if (trangThai === "DANG_THUE") {
      throw new Error("Trạng thái DANG_THUE do module Đặt hàng/Giao hàng cập nhật");
    }
    if (trangThai === "DANG_BAO_TRI") {
      throw new Error("Hãy dùng startMaintenance để đưa xe vào bảo trì");
    }
    if (vehicle.trangThai === trangThai) throw new Error("Xe đã ở trạng thái này");
    await tx.execute("UPDATE xe SET trangThai = ? WHERE maXe = ?", [trangThai, maXe]);
    return getVehicleOrThrow(tx, maXe);
  });
}

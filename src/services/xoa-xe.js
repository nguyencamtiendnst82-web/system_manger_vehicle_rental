// services/xoa-xe.js - Xóa xe an toàn
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chức năng: deleteVehicle
import { transaction } from "../db.js";
import { getVehicleOrThrow, lockVehicle } from "./shared.js";

// Xóa xe: chỉ khi xe chưa có hợp đồng và chưa có phiếu bảo trì
// Chức năng: xóa xe nhập nhầm | Dùng khi: xe chưa phát sinh dữ liệu nào (xe đã dùng thì chuyển NGUNG_HOAT_DONG).
export async function deleteVehicle(maXe) {
  return transaction(async (tx) => {
    await lockVehicle(tx, maXe);
    const vehicle = await getVehicleOrThrow(tx, maXe);
    if (vehicle.trangThai === "DANG_THUE") {
      throw new Error("Xe đang được thuê, không thể xóa");
    }
    const contractRows = await tx.query("SELECT COUNT(*) AS n FROM hop_dong WHERE maXe = ?", [maXe]);
    if (Number(contractRows[0].n) > 0) {
      throw new Error("Xe đã có hợp đồng, không thể xóa (hãy chuyển sang ngừng hoạt động)");
    }
    const maintenanceRows = await tx.query("SELECT COUNT(*) AS n FROM bao_tri WHERE maXe = ?", [maXe]);
    if (Number(maintenanceRows[0].n) > 0) {
      throw new Error("Xe đã có phiếu bảo trì, không thể xóa (hãy chuyển sang ngừng hoạt động)");
    }
    await tx.execute("DELETE FROM xe WHERE maXe = ?", [maXe]);
    return vehicle;
  });
}

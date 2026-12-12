// demo.js - Chạy thử CRUD (thư mục crud/) và nghiệp vụ Quản lý (chucnang.js)
// Chạy bằng: node src/demo.js
//
// Phần 1: Đọc dữ liệu từ CRUD (xe, loaiXe, baoTri, nhanVien)
// Phần 2: Nghiệp vụ và thống kê xe / bảo trì
// Phần 3: Ví dụ thao tác GHI (đang để trong chú thích, bỏ chú thích khi cần)
import { prisma } from "./prismaClient.js";
import { xe, loaiXe, baoTri, nhanVien } from "./crud/index.js";
import * as cn from "./chucnang.js";

// In tiêu đề cho từng mục
function section(title) {
  console.log(`\n== ${title} ==`);
}

// =====================================================
// PHẦN 1: ĐỌC DỮ LIỆU TỪ CRUD
// =====================================================

async function demoCrud() {
  section("Danh sách loại xe");
  console.table(await loaiXe.getAll());

  section("Xe sẵn sàng");
  const readyVehicles = await xe.getByStatus("SAN_SANG");
  console.table(
    readyVehicles.map((vehicle) => ({
      maXe: vehicle.maXe,
      bienSo: vehicle.bienSoXe,
      loai: vehicle.loai_xe?.tenLoaiXe,
      hang: vehicle.loai_xe?.hangXe,
    }))
  );

  section("Danh sách nhân viên");
  console.table(await nhanVien.getAll());

  section("Lịch sử bảo trì của xe số 1");
  console.log(JSON.stringify(await baoTri.getByVehicle(1), null, 2));
}

// =====================================================
// PHẦN 2: NGHIỆP VỤ VÀ THỐNG KÊ
// =====================================================

async function demoBusiness() {
  section("Thống kê xe theo trạng thái");
  console.table(await cn.countVehiclesByStatus());

  section("Chi phí bảo trì theo xe");
  console.table(await cn.getMaintenanceCostByVehicle());

  section("Top xe được thuê nhiều nhất");
  console.table(await cn.getMostRentedVehicles());
}

// =====================================================
// PHẦN 3: THAO TÁC GHI (bỏ chú thích khi cần chạy)
// =====================================================

// async function demoWrite() {
//   section("Bắt đầu bảo trì xe số 1");
//   const bt = await cn.startMaintenance(1, "Kiểm tra định kỳ", 300000);
//   await cn.completeMaintenance(bt.maBT, 350000);
// }

// =====================================================
// CHẠY
// =====================================================

async function main() {
  await demoCrud();
  await demoBusiness();
  // await demoWrite();
}

main()
  .catch((e) => {
    console.error("Lỗi:", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

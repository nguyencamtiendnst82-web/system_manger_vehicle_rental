// chucnang.js - Điểm vào chung: gom lại các service của module Quản lý
//
// Mã nguồn nghiệp vụ nằm trong src/services/, mỗi người một file:
//   xe-them-sua.js   (Ly)      addVehicle, updateVehicle
//   trang-thai-xe.js (Ngọc)    changeVehicleStatus
//   bao-tri.js       (Tiên)    scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance
//   xoa-xe.js        (Tiên)    deleteVehicle
//   nhan-vien.js     (Hatsady) addEmployee, updateEmployee, deleteEmployee
//   loai-xe.js       (Linh)    addVehicleType, updateVehicleType, deleteVehicleType
//   thong-ke.js      (Linh)    countVehiclesByStatus, getMaintenanceCostByVehicle,
//                              getMaintenanceCostByMonth, getMostRentedVehicles
//   shared.js        (Linh)    hằng số và hàm dùng chung
//
// File này chỉ re-export, KHÔNG viết code nghiệp vụ ở đây (tránh xung đột khi merge).
// CRUD thô của từng bảng nằm trong thư mục crud/ (xem crud/index.js).
export * from "./services/xe-them-sua.js";
export * from "./services/trang-thai-xe.js";
export * from "./services/bao-tri.js";
export * from "./services/xoa-xe.js";
export * from "./services/nhan-vien.js";
export * from "./services/loai-xe.js";
export * from "./services/thong-ke.js";

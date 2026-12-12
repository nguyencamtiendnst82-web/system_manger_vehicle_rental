// crud/index.js - Gom CRUD của module Quản lý
//   xe       : getByLicensePlate, getByStatus, updateStatus
//   baoTri   : getByVehicle
//   khachHang: getByCCCD, searchByName  (chờ xác nhận với nhóm CSKH)
import * as loaiXe from "./loaiXe.js";
import * as xe from "./xe.js";
import * as nhanVien from "./nhanVien.js";
import * as khachHang from "./khachHang.js";
import * as baoTri from "./baoTri.js";

export { loaiXe, xe, nhanVien, khachHang, baoTri };
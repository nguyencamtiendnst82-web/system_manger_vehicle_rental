// web/routes/xe.js - API quản lý xe: tìm kiếm, thêm, sửa, xóa, đổi trạng thái
// Người phụ trách: Siu Yang Ly
import { searchVehicles, addVehicle, updateVehicle, deleteVehicle, changeVehicleStatus } from "../../src/chucnang.js";
import { Router, wrap, num, str } from "./util.js";

const router = Router();

router.get("/", wrap((req) => {
  const { keyword, maLoaiXe, trangThai } = req.query;
  return searchVehicles({ keyword: str(keyword) ?? undefined, maLoaiXe: num(maLoaiXe), trangThai: str(trangThai) ?? undefined });
}));

router.post("/", wrap((req) => {
  const { maLoaiXe, bienSoXe, mauXe, soKmDaChay, soCho } = req.body;
  return addVehicle({ maLoaiXe: num(maLoaiXe), bienSoXe, mauXe: str(mauXe), soKmDaChay: num(soKmDaChay), soCho: num(soCho) });
}));

router.put("/:id/trang-thai", wrap((req) => changeVehicleStatus(Number(req.params.id), req.body.trangThai)));

router.put("/:id", wrap((req) => {
  const { maLoaiXe, bienSoXe, mauXe, soKmDaChay, soCho } = req.body;
  return updateVehicle(Number(req.params.id), {
    maLoaiXe: num(maLoaiXe), bienSoXe, mauXe: str(mauXe), soKmDaChay: num(soKmDaChay), soCho: num(soCho),
  });
}));

router.delete("/:id", wrap((req) => deleteVehicle(Number(req.params.id))));

export default router;

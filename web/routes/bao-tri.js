// web/routes/bao-tri.js - API bảo trì xe
// Người phụ trách: Nguyễn Thị Cẩm Tiên
import { scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance } from "../../src/chucnang.js";
import { baoTri } from "../../src/crud/index.js";
import { Router, wrap, num, str } from "./util.js";

const router = Router();

router.get("/", wrap(() => baoTri.getAll({ orderBy: { maBT: "desc" } })));

// Lập lịch bảo trì (phiếu CHO_BAO_TRI)
router.post("/lich", wrap((req) => {
  const { maXe, noiDung, ngayBatDau, chiPhi } = req.body;
  return scheduleMaintenance(num(maXe), str(noiDung), str(ngayBatDau), num(chiPhi) ?? 0);
}));

// Bắt đầu bảo trì ngay
router.post("/bat-dau", wrap((req) => {
  const { maXe, noiDung, chiPhi } = req.body;
  return startMaintenance(num(maXe), str(noiDung), num(chiPhi) ?? 0);
}));

// Bắt đầu bảo trì từ phiếu đã lập lịch
router.post("/:id/bat-dau", wrap((req) => startMaintenanceFromPlan(Number(req.params.id))));

// Hoàn thành bảo trì
router.post("/:id/hoan-thanh", wrap((req) => completeMaintenance(Number(req.params.id), num(req.body.chiPhi))));

export default router;

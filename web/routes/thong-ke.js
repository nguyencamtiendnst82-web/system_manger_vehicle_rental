// web/routes/thong-ke.js - API thống kê xe
// Người phụ trách: Phạm Thị Phương Linh
import { countVehiclesByStatus, getMaintenanceCostByVehicle, getMaintenanceCostByMonth, getMostRentedVehicles } from "../../src/chucnang.js";
import { Router, wrap, num } from "./util.js";

const router = Router();

router.get("/trang-thai", wrap(() => countVehiclesByStatus()));
router.get("/chi-phi-xe", wrap(() => getMaintenanceCostByVehicle()));
router.get("/chi-phi-thang", wrap((req) => getMaintenanceCostByMonth(num(req.query.year) ?? new Date().getFullYear())));
router.get("/xe-thue-nhieu", wrap((req) => getMostRentedVehicles(num(req.query.top) ?? 5)));

export default router;

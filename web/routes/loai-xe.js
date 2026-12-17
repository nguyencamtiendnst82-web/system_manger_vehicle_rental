// web/routes/loai-xe.js - API quản lý loại xe
// Người phụ trách: Ngô Nguyên Ngọc
import { addVehicleType, updateVehicleType, deleteVehicleType } from "../../src/chucnang.js";
import { loaiXe } from "../../src/crud/index.js";
import { Router, wrap } from "./util.js";

const router = Router();

router.get("/", wrap(() => loaiXe.getAll()));
router.post("/", wrap((req) => addVehicleType({ tenLoaiXe: req.body.tenLoaiXe, hangXe: req.body.hangXe })));
router.put("/:id", wrap((req) => updateVehicleType(Number(req.params.id), { tenLoaiXe: req.body.tenLoaiXe, hangXe: req.body.hangXe })));
router.delete("/:id", wrap((req) => deleteVehicleType(Number(req.params.id))));

export default router;

// web/routes/nhan-vien.js - API quản lý nhân viên: xem, thêm, xóa
// Người phụ trách: Hatsady
// (Nhân viên tự cập nhật thông tin cá nhân thuộc module Phân quyền, nên web Quản lý không có chức năng sửa.)
import { addEmployee, deleteEmployee } from "../../src/chucnang.js";
import { nhanVien } from "../../src/crud/index.js";
import { Router, wrap } from "./util.js";

const router = Router();

router.get("/", wrap(() => nhanVien.getAll()));
router.post("/", wrap((req) => addEmployee({ hoTen: req.body.hoTen, SDT: req.body.SDT, email: req.body.email })));
router.delete("/:id", wrap((req) => deleteEmployee(Number(req.params.id))));

export default router;

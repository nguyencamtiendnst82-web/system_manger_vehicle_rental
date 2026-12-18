// web/routes/nhan-vien.js - API quản lý nhân viên: xem/tìm kiếm, thêm, xóa
// Người phụ trách: Hatsady
// (Nhân viên tự cập nhật thông tin cá nhân thuộc module Phân quyền, nên web Quản lý không có chức năng sửa.)
import { addEmployee, deleteEmployee, searchEmployees } from "../../src/chucnang.js";
import { Router, wrap, str } from "./util.js";

const router = Router();

router.get("/", wrap((req) => searchEmployees({ keyword: str(req.query.keyword) ?? undefined })));
router.post("/", wrap((req) => addEmployee({ hoTen: req.body.hoTen, SDT: req.body.SDT, email: req.body.email })));
router.delete("/:id", wrap((req) => deleteEmployee(Number(req.params.id))));

export default router;

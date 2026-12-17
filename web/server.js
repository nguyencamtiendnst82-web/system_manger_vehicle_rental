// web/server.js - Máy chủ Express cho giao diện module Quản lý
// Người phụ trách: Nguyễn Thị Cẩm Tiên
// Chạy: npm run web  (mở http://localhost:3000)
// Mỗi route nằm trong web/routes/<tên>.js và chỉ gọi hàm trong src/chucnang.js hoặc src/crud.
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const app = express();
app.use(express.json());

// Nạp các route nếu file tồn tại (để từng thành viên thêm file của mình độc lập)
const ROUTES = ["xe", "loai-xe", "nhan-vien", "bao-tri", "thong-ke"];
for (const name of ROUTES) {
  const file = path.join(here, "routes", `${name}.js`);
  if (!fs.existsSync(file)) {
    console.warn(`Chưa có web/routes/${name}.js, bỏ qua /api/${name}`);
    continue;
  }
  const mod = await import(pathToFileURL(file).href);
  app.use(`/api/${name}`, mod.default);
}

app.use("/api", (req, res) => res.status(404).json({ error: "Không tìm thấy API" }));
app.use(express.static(path.join(here, "public")));

// Lỗi nghiệp vụ (Error thường) -> 400 kèm thông báo; lỗi MySQL -> 500 thông báo chung
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Dữ liệu gửi lên không hợp lệ" });
  if (err.code || err.errno || err.sqlState) {
    console.error(err);
    return res.status(500).json({ error: "Lỗi cơ sở dữ liệu" });
  }
  res.status(400).json({ error: err.message || "Yêu cầu không hợp lệ" });
});

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`Web quản lý xe chạy tại http://localhost:${port}`));
}

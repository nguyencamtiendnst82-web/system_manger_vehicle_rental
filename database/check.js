// database/check.js - Kiểm tra kết nối MySQL qua src/db.js và đọc thử bảng bao_tri
import { query, closePool } from "../src/db.js";

async function main() {
  const countRows = await query("SELECT COUNT(*) AS soPhieuBaoTri FROM bao_tri");
  const sampleRows = await query("SELECT maBT, maXe, trangThai FROM bao_tri ORDER BY maBT ASC LIMIT 5");
  console.log("Kết nối MySQL thành công.");
  console.log("Tổng số phiếu bảo trì:", Number(countRows[0].soPhieuBaoTri));
  console.table(sampleRows);
}

main()
  .catch((err) => {
    console.error("Lỗi kiểm tra kết nối DB:", err.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());

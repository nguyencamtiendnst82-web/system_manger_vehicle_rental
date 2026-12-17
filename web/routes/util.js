// web/routes/util.js - Hàm dùng chung cho các route
// Người phụ trách: Nguyễn Thị Cẩm Tiên
import { Router } from "express";

export { Router };

// Số nguyên/số từ chuỗi form: rỗng -> undefined, sai -> NaN (hàm nghiệp vụ sẽ báo lỗi)
export function num(v) {
  if (v === undefined || v === null || v === "") return undefined;
  return Number(v);
}

// Chuỗi đã cắt khoảng trắng: rỗng -> null
export function str(v) {
  if (v === undefined || v === null) return undefined;
  const s = String(v).trim();
  return s === "" ? null : s;
}

// Đổi Date thành chuỗi theo giờ máy chủ để ngày không bị lệch múi giờ khi gửi JSON
export function plain(v) {
  if (v instanceof Date) {
    const p = (n) => String(n).padStart(2, "0");
    const d = `${v.getFullYear()}-${p(v.getMonth() + 1)}-${p(v.getDate())}`;
    const t = `${p(v.getHours())}:${p(v.getMinutes())}`;
    return t === "00:00" ? d : `${d} ${t}`;
  }
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
}

// Bọc handler async: trả { data } hoặc chuyển lỗi cho middleware lỗi
export const wrap = (fn) => async (req, res, next) => {
  try {
    res.json({ data: plain(await fn(req)) });
  } catch (err) {
    next(err);
  }
};

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { prisma } from "../prismaClient.js";
import { dashboard, manage } from "./data.js";

const assets = {
  "/": ["index.html", "text/html"],
  "/app.js": ["app.js", "text/javascript"],
  "/style.css": ["style.css", "text/css"],
};
const port = Number(process.env.ADMIN_PORT || 3000);
const host = "127.0.0.1";

function reply(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value));
}

async function readBody(req) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
    throw Object.assign(new Error("Cần gửi dữ liệu JSON."), { status: 415 });
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 32768) {
      req.resume();
      throw Object.assign(new Error("Dữ liệu vượt quá giới hạn."), { status: 413 });
    }
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || Array.isArray(body) || typeof body !== "object") throw new Error();
    return body;
  } catch {
    throw Object.assign(new Error("Dữ liệu JSON không hợp lệ."), { status: 400 });
  }
}

const server = createServer(async (req, res) => {
  const expectedHost = `${host}:${server.address().port}`;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' https: http:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (req.headers.host !== expectedHost || (req.headers.origin && req.headers.origin !== `http://${expectedHost}`)) {
    return reply(res, 403, { error: "Chỉ truy cập được từ địa chỉ admin cục bộ." });
  }
  try {
    const url = new URL(req.url, `http://${expectedHost}`);
    const { pathname } = url;
    if (req.method === "GET" && Object.hasOwn(assets, pathname)) {
      const [file, type] = assets[pathname];
      const content = await readFile(new URL(`./public/${file}`, import.meta.url));
      res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
      return res.end(content);
    }
    if (pathname === "/api/dashboard" && req.method === "GET") {
      return reply(res, 200, await dashboard(prisma, url.searchParams.get("period"), url.searchParams.get("year")));
    }
    const route = /^\/api\/([a-z]+)(?:\/([1-9]\d{0,9}))?$/.exec(pathname);
    if (!route) return reply(res, 404, { error: "Không tìm thấy trang." });
    const [, resource, id] = route;
    const body = ["PUT", "POST"].includes(req.method) ? await readBody(req) : undefined;
    const result = await manage(prisma, resource, req.method, id ? Number(id) : null, body);
    return reply(res, req.method === "POST" ? 201 : 200, result);
  } catch (error) {
    const known = {
      P2002: [409, "Giá trị đã tồn tại, vui lòng kiểm tra tên, mã hoặc biển số."],
      P2003: [409, "Bản ghi liên quan không còn tồn tại hoặc đang được sử dụng."],
      P2025: [404, "Không tìm thấy bản ghi."],
      P2021: [503, "Thiếu bảng dữ liệu. Hãy áp dụng migration admin."],
      P2022: [503, "Thiếu cột dữ liệu. Hãy áp dụng migration admin."],
    };
    const [status, message] = error.status ? [error.status, error.message]
      : Object.hasOwn(known, error.code) ? known[error.code]
      : [500, "Không thể xử lý yêu cầu. Hãy kiểm tra kết nối cơ sở dữ liệu."];
    if (status >= 500) console.error("Admin request failed", error.code || error.name);
    return reply(res, status, { error: message });
  }
});

server.listen(port, host, () => console.log(`Admin: http://${host}:${server.address().port}`));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => prisma.$disconnect()));
}
